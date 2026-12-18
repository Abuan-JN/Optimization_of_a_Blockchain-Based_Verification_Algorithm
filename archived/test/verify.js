const assert = require("assert");
const fs = require("fs");
const path = require("path");

const {
  normalizeCredential,
  computeCredentialHash,
  generateIssuerKeyPair,
  generateDigitalSignature,
  verifyDigitalSignature,
  verifyCredentialOptimized,
  verifyCredentialUnoptimized,
  verifyCredentialTraditional
} = require("../src/algorithm");

const { BlockchainLedger } = require("../src/blockchain");
const { TraditionalDatabase } = require("../src/database");
const {
  runBenchmarkSuite,
  runComprehensiveAlgorithmEvaluation,
  createTamperedCredential
} = require("../src/benchmark");

console.log("================================================================================");
console.log("STARTING TEST SUITE: BLOCKCHAIN CREDENTIAL VERIFICATION PROTOTYPE");
console.log("================================================================================");

const TEST_DIR = path.join(__dirname, "temp_data");
if (!fs.existsSync(TEST_DIR)) {
  fs.mkdirSync(TEST_DIR, { recursive: true });
}

const testBcPath = path.join(TEST_DIR, "test_blockchain.json");
const testDbPath = path.join(TEST_DIR, "test_database.json");
if (fs.existsSync(testBcPath)) fs.unlinkSync(testBcPath);
if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);

const ledger = new BlockchainLedger(testBcPath);
const database = new TraditionalDatabase(testDbPath);
const keypair = generateIssuerKeyPair();

// TEST 1: Normalization and Hash Determinism
console.log("[TEST 1] Testing Canonical Normalization & Hash Determinism...");
const raw1 = {
  studentName: " Jaifi Niel D.   Abuan ",
  credentialId: "PLMUN-CS-001",
  degree: "BS Computer Science",
  institution: "Pamantasan ng Lungsod ng Muntinlupa",
  graduationYear: "2026",
  credentialType: "Diploma",
  honors: "Magna Cum Laude",
  gpa: "1.35",
  studentId: "2022-001"
};

const raw2 = {
  // Different key ordering and varying spaces
  degree: "BS Computer Science",
  studentId: "2022-001",
  graduationYear: 2026,
  honors: "Magna Cum Laude",
  credentialId: "PLMUN-CS-001",
  institution: "Pamantasan ng Lungsod ng Muntinlupa",
  credentialType: "Diploma",
  gpa: "1.35",
  studentName: "Jaifi Niel D. Abuan"
};

const norm1 = normalizeCredential(raw1);
const norm2 = normalizeCredential(raw2);
const hash1 = computeCredentialHash(norm1);
const hash2 = computeCredentialHash(norm2);

assert.strictEqual(hash1.hash, hash2.hash, "Hashes must be identical regardless of key order or whitespace.");
assert.ok(hash1.timeMs >= 0, "Hash computation time must be recorded.");
console.log(`✓ Passed: Deterministic SHA-256 hash = ${hash1.hash.substring(0, 16)}... (Time: ${hash1.timeMs.toFixed(4)} ms)`);

// TEST 2: Asymmetric ECDSA Signature Generation and Verification
console.log("\n[TEST 2] Testing ECDSA Signature Generation & Verification...");
const { signatureHex, timeMs: sigGenTime } = generateDigitalSignature(hash1.hash, keypair.privateKey);
const { isValid: sigValid, timeMs: sigVerTime } = verifyDigitalSignature(hash1.hash, signatureHex, keypair.publicKey);
assert.strictEqual(sigValid, true, "Valid signature must verify as true.");
console.log(`✓ Passed: ECDSA signature valid. Sign time: ${sigGenTime.toFixed(4)} ms, Verify time: ${sigVerTime.toFixed(4)} ms`);

// Corrupt signature test
const corruptedSignature = signatureHex.substring(0, signatureHex.length - 4) + "ffff";
const { isValid: sigCorruptValid } = verifyDigitalSignature(hash1.hash, corruptedSignature, keypair.publicKey);
assert.strictEqual(sigCorruptValid, false, "Corrupted signature must fail verification.");
console.log("✓ Passed: Corrupted signature properly rejected.");

// TEST 3: Pseudocode 4.3.3 Registration
console.log("\n[TEST 3] Testing Pseudocode 4.3.3: Registration...");
const regResult = ledger.registerCredential(norm1.credentialId, hash1.hash, signatureHex, "PLMun CA");
database.insert(norm1);
assert.strictEqual(regResult.blockIndex, 1, "First registered credential must be in Block 1.");
assert.ok(ledger.queryCredential("PLMUN-CS-001"), "Record must exist in ledger world state.");
assert.ok(database.findById("PLMUN-CS-001"), "Record must exist in traditional database.");
console.log(`✓ Passed: Registered in Block #${regResult.blockIndex} (Hash: ${regResult.blockHash.substring(0, 16)}...)`);

// Duplicate registration rejection
assert.throws(() => {
  ledger.registerCredential(norm1.credentialId, hash1.hash, signatureHex, "PLMun CA");
}, /already registered/);
console.log("✓ Passed: Duplicate credential registration prevented.");

// TEST 4: Pseudocode 4.3.4 Optimized Early-Exit Verification
console.log("\n[TEST 4] Testing Pseudocode 4.3.4: Optimized Verification...");

// A: Valid Credential
const validRes = verifyCredentialOptimized(raw1, ledger, keypair.publicKey);
assert.strictEqual(validRes.status, "Verified", "Unmodified credential must be Verified.");
assert.strictEqual(validRes.signatureSkipped, false, "Valid credential must verify signature.");
assert.ok(validRes.totalTimeMs > 0, "Total verification time must be recorded.");
console.log(`✓ Passed: Valid credential Verified in ${validRes.totalTimeMs.toFixed(4)} ms (T_h: ${validRes.hashTimeMs.toFixed(4)} ms, T_sig: ${validRes.signatureTimeMs.toFixed(4)} ms)`);

// B: Tampered Credential (Early-Exit Verification)
const tamperedRaw = createTamperedCredential(raw1, "gpa");
const tamperedRes = verifyCredentialOptimized(tamperedRaw, ledger, keypair.publicKey);
assert.strictEqual(tamperedRes.status, "Invalid/Tampered", "Tampered credential must be flagged Invalid/Tampered.");
assert.strictEqual(tamperedRes.earlyExitTriggered, true, "Early-exit must be triggered on hash mismatch.");
assert.strictEqual(tamperedRes.signatureSkipped, true, "Signature validation must be skipped.");
assert.strictEqual(tamperedRes.signatureTimeMs, 0, "Signature verification time must be 0 ms when skipped.");
console.log(`✓ Passed: Tampered credential caught by Early-Exit in ${tamperedRes.totalTimeMs.toFixed(4)} ms. Signature validation was bypassed.`);

// C: Unoptimized Comparison (Checking Signature Unconditionally)
const unoptTamperedRes = verifyCredentialUnoptimized(tamperedRaw, ledger, keypair.publicKey);
assert.strictEqual(unoptTamperedRes.status, "Invalid/Tampered");
assert.ok(unoptTamperedRes.signatureTimeMs > 0, "Unoptimized routine must incur signature verification time.");
const timeSaved = unoptTamperedRes.totalTimeMs - tamperedRes.totalTimeMs;
console.log(`✓ Passed: Unoptimized routine took ${unoptTamperedRes.totalTimeMs.toFixed(4)} ms. Early-exit optimization saved ${timeSaved.toFixed(4)} ms.`);

// D: Hash Matched, Signature Failed (Invalid Signature outcome)
const invalidSigCred = { ...raw1, _corruptSignature: true };
const invalidSigRes = verifyCredentialOptimized(invalidSigCred, ledger, keypair.publicKey);
assert.strictEqual(invalidSigRes.status, "Invalid Signature", "Must return Invalid Signature.");
assert.strictEqual(invalidSigRes.hashesMatch, true, "Hashes must match.");
assert.strictEqual(invalidSigRes.signatureValid, false, "Signature must be invalid.");
assert.strictEqual(invalidSigRes.earlyExitTriggered, false, "Early exit must not trigger when hashes match.");
assert.ok(invalidSigRes.signatureTimeMs > 0, "Signature verification time must be incurred.");
console.log(`✓ Passed: Hash matched but signature failed -> Returned "Invalid Signature" in ${invalidSigRes.totalTimeMs.toFixed(4)} ms (T_sig: ${invalidSigRes.signatureTimeMs.toFixed(4)} ms)`);

// TEST 5: Pseudocode 4.3.5 Traditional Baseline Verification
console.log("\n[TEST 5] Testing Pseudocode 4.3.5: Traditional Baseline Verification...");
const tradValid = verifyCredentialTraditional(raw1, database);
assert.strictEqual(tradValid.status, "Verified", "Valid record must match traditional baseline.");

const tradTampered = verifyCredentialTraditional(tamperedRaw, database);
assert.strictEqual(tradTampered.status, "Invalid", "Tampered record must fail traditional comparison.");
assert.strictEqual(tradTampered.mismatchedFields.length, 2, "Must detect GPA and honors mismatches.");
console.log(`✓ Passed: Traditional baseline detected discrepancies in: ${tradTampered.mismatchedFields.map(m => m.field).join(", ")}`);

// TEST 6: Automated Benchmark Suite
console.log("\n[TEST 6] Testing Automated Experimental Benchmark Suite (N = 10)...");
const benchmark = runBenchmarkSuite(10, ledger, database, keypair);
assert.strictEqual(benchmark.sampleSize, 10);
assert.strictEqual(benchmark.performance.optimized.verificationAccuracyPercent, 100);
assert.strictEqual(benchmark.performance.optimized.tamperDetectionRatePercent, 100);
assert.strictEqual(benchmark.performance.traditionalBaseline.verificationAccuracyPercent, 100);
assert.strictEqual(benchmark.performance.traditionalBaseline.tamperDetectionRatePercent, 100);
assert.ok(benchmark.performance.optimizationGains.tamperedLatencyReductionPercent >= 0);
console.log(`✓ Passed: Benchmark Accuracy = 100%, Tamper Detection Rate = 100%.`);
console.log(`  - Early-Exit Latency Reduction: ${benchmark.performance.optimizationGains.tamperedLatencyReductionPercent}%`);
console.log(`  - Welch's t-statistic: ${benchmark.performance.statisticalTests.optimizedVsTraditional.tStat}`);

// TEST 7: Ledger Cryptographic Audit
console.log("\n[TEST 7] Testing Cryptographic Ledger Audit...");
const audit = ledger.verifyChainIntegrity();
assert.strictEqual(audit.isValid, true, "Ledger integrity must be 100% valid.");
assert.strictEqual(audit.errors.length, 0, "There should be zero chain errors.");
console.log(`✓ Passed: All ${audit.totalBlocks} blocks in chain verified without integrity faults.`);

// TEST 8: Section 4.5 Evaluation Matrix (Tables 1 through 9)
console.log("\n[TEST 8] Testing Section 4.5 Evaluation Matrix (Tables 1 to 9)...");
const evalResult = runComprehensiveAlgorithmEvaluation(ledger, database, keypair);

// 4.5.1 Correctness (Table 1 & 2)
assert.strictEqual(evalResult.correctness.table1.length, 7, "Table 1 must have 7 test cases.");
assert.strictEqual(evalResult.correctness.table1.every(r => r.correct === "Yes"), true, "All test cases must be correct.");
assert.strictEqual(evalResult.correctness.table2[0].result, "100.00%", "Verification accuracy must be 100%.");

// 4.5.2 Tamper Detection (Table 3 & 4)
assert.strictEqual(evalResult.tamperDetection.table3.length, 4, "Table 3 must have 4 tamper test cases.");
assert.strictEqual(evalResult.tamperDetection.table3.every(r => r.detected === "Yes"), true, "All tampered cases must be detected.");
assert.strictEqual(evalResult.tamperDetection.table4[0].result, "100.00%", "Tamper-detection rate must be 100%.");

// 4.5.3 Time Efficiency (Table 5)
assert.strictEqual(evalResult.timeEfficiency.table5.length, 2, "Table 5 must compare 2 methods.");

// 4.5.4 Space Efficiency (Table 6)
assert.strictEqual(evalResult.spaceEfficiency.table6.length, 4, "Table 6 must have 4 storage metrics.");

// 4.5.5 Computational Overhead (Table 7)
assert.strictEqual(evalResult.computationalOverhead.table7.length, 7, "Table 7 must break down 7 components.");

// 4.5.6 Workloads (Table 8)
assert.strictEqual(evalResult.workloads.table8.length, 3, "Table 8 must evaluate Low, Medium, High workloads.");

// 4.5.7 Baseline Comparison (Table 9)
assert.strictEqual(evalResult.baselineComparison.table9.length, 7, "Table 9 must compare 7 criteria.");
console.log("✓ Passed: All 9 Section 4.5 evaluation tables computed and validated.");

// Clean up temp test data
try {
  fs.rmSync(TEST_DIR, { recursive: true, force: true });
} catch (e) {}

console.log("\n================================================================================");
console.log("ALL TESTS PASSED WITH ZERO FLAWS: PROTOTYPE CORE IS READY FOR EXECUTION");
console.log("================================================================================");
