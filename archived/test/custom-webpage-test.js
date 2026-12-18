/**
 * Custom Webpage Test Suite
 * Optimization of a Blockchain-Based Verification Algorithm for Tamper-Resistant Academic Credentials
 *
 * Tests all API endpoints and web UI functionality of the prototype.
 * Run with: node test/custom-webpage-test.js
 */

const http = require("http");
const fs = require("fs");
const path = require("path");

const BASE_URL = "http://localhost:3000";
const RESULTS = {
  passed: 0,
  failed: 0,
  tests: [],
  timestamp: new Date().toISOString()
};

function request(method, urlPath, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: body ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) } : {}
    };

    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => { data += chunk; });
      res.on("end", () => {
        resolve({ statusCode: res.statusCode, headers: res.headers, body: data });
      });
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

function assert(condition, testName, detail = "") {
  const result = { testName, passed: condition, detail };
  RESULTS.tests.push(result);
  if (condition) {
    RESULTS.passed++;
    console.log(`  [PASS] ${testName}`);
  } else {
    RESULTS.failed++;
    console.log(`  [FAIL] ${testName} ${detail ? `— ${detail}` : ""}`);
  }
}

async function runTests() {
  console.log("================================================");
  console.log("CUSTOM WEBPAGE TEST SUITE");
  console.log("Target:", BASE_URL);
  console.log("================================================\n");

  // ── TEST 1: API Status ──────────────────────────────────────────
  console.log("1. API Status Endpoint");
  try {
    const res = await request("GET", "/api/status");
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Status returns HTTP 200", `Got ${res.statusCode}`);
    assert(data.status === "Online", "Status field is 'Online'", `Got ${data.status}`);
    assert(data.institution === "Pamantasan ng Lungsod ng Muntinlupa", "Institution name correct", `Got ${data.institution}`);
    assert(data.blockchain.blocksCount > 0, "Blockchain has blocks", `Got ${data.blockchain.blocksCount}`);
    assert(data.blockchain.registeredCredentialsCount > 0, "Blockchain has registered credentials", `Got ${data.blockchain.registeredCredentialsCount}`);
    assert(data.database.storedDocumentsCount > 0, "Database has documents", `Got ${data.database.storedDocumentsCount}`);
    assert(data.dataset.inSync === true, "Dataset is in sync", `inSync=${data.dataset.inSync}`);
  } catch (e) {
    assert(false, "Status endpoint reachable", e.message);
  }

  // ── TEST 2: Credentials List ────────────────────────────────────
  console.log("\n2. Credentials List Endpoint");
  try {
    const res = await request("GET", "/api/credentials");
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Credentials returns HTTP 200", `Got ${res.statusCode}`);
    assert(Array.isArray(data.credentials), "Credentials is an array", `Got ${typeof data.credentials}`);
    assert(data.count === data.credentials.length, "Count matches array length", `count=${data.count}, length=${data.credentials.length}`);
    if (data.credentials.length > 0) {
      const first = data.credentials[0];
      assert(first.credentialId, "First credential has credentialId");
      assert(first.studentName, "First credential has studentName");
      assert(first.degree, "First credential has degree");
    }
  } catch (e) {
    assert(false, "Credentials endpoint reachable", e.message);
  }

  // ── TEST 3: Credential Registration ─────────────────────────────
  console.log("\n3. Credential Registration Endpoint");
  const newCred = {
    credentialId: "PLMUN-TEST-2026-999",
    studentId: "2022-PLMUN-99999",
    studentName: "Test Student User",
    degree: "Bachelor of Science in Computer Science",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2026,
    credentialType: "Diploma and Transcript of Records",
    honors: "None",
    gpa: "1.75"
  };
  try {
    const res = await request("POST", "/api/register", JSON.stringify(newCred));
    const data = JSON.parse(res.body);
    assert(res.statusCode === 201, "Registration returns HTTP 201", `Got ${res.statusCode}`);
    assert(data.success === true, "Registration success flag", `Got ${data.success}`);
    assert(data.credentialId === newCred.credentialId, "Credential ID echoed back");
    assert(data.hash && data.hash.length === 64, "SHA-256 hash is 64 hex chars", `Got ${data.hash ? data.hash.length : "none"} chars`);
    assert(data.signature && data.signature.length > 0, "ECDSA signature present");
    assert(data.blockIndex > 0, "Block index assigned", `Got ${data.blockIndex}`);
    assert(data.blockHash && data.blockHash.length === 64, "Block hash is 64 hex chars");
    assert(data.timing.hashComputationTimeMs >= 0, "Hash timing recorded");
    assert(data.timing.signatureGenerationTimeMs >= 0, "Signature timing recorded");

    // Duplicate registration should fail
    const dupRes = await request("POST", "/api/register", JSON.stringify(newCred));
    const dupData = JSON.parse(dupRes.body);
    assert(dupRes.statusCode === 409, "Duplicate registration returns HTTP 409", `Got ${dupRes.statusCode}`);
    assert(dupData.success === false, "Duplicate registration success flag is false");
  } catch (e) {
    assert(false, "Registration endpoint reachable", e.message);
  }

  // ── TEST 4: Optimized Verification - Valid Credential ───────────
  console.log("\n4. Optimized Verification - Valid Credential");
  try {
    const res = await request("POST", "/api/verify/optimized", JSON.stringify(newCred));
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Optimized verify returns HTTP 200", `Got ${res.statusCode}`);
    assert(data.success === true, "Verify success flag");
    const r = data.result;
    assert(r.status === "Verified", "Valid credential status is 'Verified'", `Got ${r.status}`);
    assert(r.hashesMatch === true, "Hashes match for valid credential");
    assert(r.signatureValid === true, "Signature valid for valid credential");
    assert(r.earlyExitTriggered === false, "Early-exit not triggered for valid credential");
    assert(r.signatureSkipped === false, "Signature not skipped for valid credential");
    assert(r.totalTimeMs > 0, "Total time recorded", `Got ${r.totalTimeMs}`);
    assert(r.hashTimeMs >= 0, "Hash time recorded");
    assert(r.signatureTimeMs > 0, "Signature time recorded for valid credential");
    assert(r.chaincodeTimeMs >= 0, "Chaincode time recorded");
  } catch (e) {
    assert(false, "Optimized verify endpoint reachable", e.message);
  }

  // ── TEST 5: Optimized Verification - Tampered Credential ────────
  console.log("\n5. Optimized Verification - Tampered Credential (Early-Exit)");
  const tamperedCred = { ...newCred, gpa: "1.00", honors: "Summa Cum Laude" };
  try {
    const res = await request("POST", "/api/verify/optimized", JSON.stringify(tamperedCred));
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Tampered verify returns HTTP 200", `Got ${res.statusCode}`);
    const r = data.result;
    assert(r.status === "Invalid/Tampered", "Tampered credential status is 'Invalid/Tampered'", `Got ${r.status}`);
    assert(r.hashesMatch === false, "Hashes do not match for tampered credential");
    assert(r.signatureValid === null, "Signature validation skipped (null)");
    assert(r.earlyExitTriggered === true, "Early-exit triggered for tampered credential", `Got ${r.earlyExitTriggered}`);
    assert(r.signatureSkipped === true, "Signature skipped for tampered credential");
    assert(r.signatureTimeMs === 0, "Signature time is 0 (skipped)", `Got ${r.signatureTimeMs}`);
    assert(r.submittedHash !== r.storedHash, "Submitted hash differs from stored hash");
  } catch (e) {
    assert(false, "Tampered verify endpoint reachable", e.message);
  }

  // ── TEST 6: Optimized Verification - Invalid Signature ──────────
  console.log("\n6. Optimized Verification - Invalid Signature");
  const invalidSigCred = { ...newCred, _corruptSignature: true };
  try {
    const res = await request("POST", "/api/verify/optimized", JSON.stringify(invalidSigCred));
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Invalid sig verify returns HTTP 200", `Got ${res.statusCode}`);
    const r = data.result;
    assert(r.status === "Invalid Signature", "Invalid signature status", `Got ${r.status}`);
    assert(r.hashesMatch === true, "Hashes match when only signature is corrupt");
    assert(r.signatureValid === false, "Signature valid is false");
    assert(r.earlyExitTriggered === false, "Early-exit not triggered when hash matches");
    assert(r.signatureSkipped === false, "Signature not skipped when hash matches");
    assert(r.signatureTimeMs > 0, "Signature time recorded", `Got ${r.signatureTimeMs}`);
  } catch (e) {
    assert(false, "Invalid signature verify endpoint reachable", e.message);
  }

  // ── TEST 7: Optimized Verification - Non-existent Credential ────
  console.log("\n7. Optimized Verification - Non-existent Credential ID");
  const missingCred = { ...newCred, credentialId: "PLMUN-NONEXISTENT-99999" };
  try {
    const res = await request("POST", "/api/verify/optimized", JSON.stringify(missingCred));
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Missing cred verify returns HTTP 200", `Got ${res.statusCode}`);
    const r = data.result;
    assert(r.status === "Credential Not Found", "Missing credential status", `Got ${r.status}`);
    assert(r.chaincodeTimeMs >= 0, "Chaincode time recorded");
  } catch (e) {
    assert(false, "Missing credential verify endpoint reachable", e.message);
  }

  // ── TEST 8: Unoptimized Verification ────────────────────────────
  console.log("\n8. Unoptimized Verification - Tampered Credential");
  try {
    const res = await request("POST", "/api/verify/unoptimized", JSON.stringify(tamperedCred));
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Unoptimized verify returns HTTP 200", `Got ${res.statusCode}`);
    const r = data.result;
    assert(r.status === "Invalid/Tampered", "Unoptimized detects tampered", `Got ${r.status}`);
    assert(r.signatureTimeMs > 0, "Unoptimized incurs signature time even for tampered", `Got ${r.signatureTimeMs}`);
    assert(r.earlyExitTriggered === false || r.earlyExitTriggered === undefined, "No early-exit in unoptimized");
  } catch (e) {
    assert(false, "Unoptimized verify endpoint reachable", e.message);
  }

  // ── TEST 9: Traditional Baseline Verification ───────────────────
  console.log("\n9. Traditional Baseline Verification");
  try {
    const res = await request("POST", "/api/verify/traditional", JSON.stringify(newCred));
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Traditional verify returns HTTP 200", `Got ${res.statusCode}`);
    const r = data.result;
    assert(r.status === "Verified", "Traditional baseline verifies valid credential", `Got ${r.status}`);

    const tradRes2 = await request("POST", "/api/verify/traditional", JSON.stringify(tamperedCred));
    const data2 = JSON.parse(tradRes2.body);
    assert(data2.result.status === "Invalid", "Traditional baseline detects tampered", `Got ${data2.result.status}`);
    assert(data2.result.mismatchedFields.length > 0, "Traditional baseline reports mismatched fields", `Got ${data2.result.mismatchedFields.length}`);
    assert(data2.result.dbLookupTimeMs >= 0, "DB lookup time recorded");
    assert(data2.result.comparisonTimeMs >= 0, "Comparison time recorded");
  } catch (e) {
    assert(false, "Traditional verify endpoint reachable", e.message);
  }

  // ── TEST 10: Ledger Explorer ────────────────────────────────────
  console.log("\n10. Blockchain Ledger Explorer");
  try {
    const res = await request("GET", "/api/ledger");
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Ledger returns HTTP 200", `Got ${res.statusCode}`);
    assert(data.totalBlocks > 0, "Ledger has blocks", `Got ${data.totalBlocks}`);
    assert(Array.isArray(data.chain), "Chain is an array");
    assert(Array.isArray(data.worldState), "World state is an array");
    const genesisBlock = data.chain[0];
    assert(genesisBlock.index === 0, "Genesis block index is 0");
    assert(genesisBlock.previousHash === "0", "Genesis previous hash is '0'");
  } catch (e) {
    assert(false, "Ledger endpoint reachable", e.message);
  }

  // ── TEST 11: Ledger Audit ───────────────────────────────────────
  console.log("\n11. Ledger Cryptographic Audit");
  try {
    const res = await request("GET", "/api/ledger/audit");
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Ledger audit returns HTTP 200", `Got ${res.statusCode}`);
    assert(data.isValid === true, "Ledger integrity is valid", `isValid=${data.isValid}`);
    assert(data.totalBlocks > 0, "Audit covers blocks", `Got ${data.totalBlocks}`);
    assert(Array.isArray(data.errors), "Errors is an array");
    assert(data.errors.length === 0, "No chain errors found", `Got ${data.errors.length} errors`);
  } catch (e) {
    assert(false, "Ledger audit endpoint reachable", e.message);
  }

  // ── TEST 12: Automated Benchmark Suite ──────────────────────────
  console.log("\n12. Automated Benchmark Suite (N=10)");
  try {
    const res = await request("POST", "/api/benchmark/run", JSON.stringify({ sampleSize: 10 }));
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Benchmark returns HTTP 200", `Got ${res.statusCode}`);
    assert(data.success === true, "Benchmark success flag");
    const bm = data.benchmark;
    assert(bm.sampleSize === 10, "Benchmark sample size correct");
    assert(bm.validCasesCount === 5, "5 valid cases for N=10");
    assert(bm.tamperedCasesCount === 5, "5 tampered cases for N=10");
    assert(bm.performance.optimized.verificationAccuracyPercent === 100, "Optimized accuracy 100%");
    assert(bm.performance.optimized.tamperDetectionRatePercent === 100, "Optimized TDR 100%");
    assert(bm.performance.traditionalBaseline.verificationAccuracyPercent === 100, "Traditional accuracy 100%");
    assert(bm.performance.optimizationGains.tamperedLatencyReductionPercent >= 0, "Latency reduction >= 0%");
    assert(bm.performance.optimizationGains.earlyExitTriggeredCount === 5, "Early-exit triggered on all 5 tampered cases");
    assert(bm.statisticalTests.optimizedVsTraditional.metric === "Total Verification Time (ms)", "t-test metric correct");
  } catch (e) {
    assert(false, "Benchmark endpoint reachable", e.message);
  }

  // ── TEST 13: Comprehensive Evaluation (Tables 1-9) ─────────────
  console.log("\n13. Comprehensive Algorithm Evaluation (Tables 1-9)");
  try {
    const res = await request("GET", "/api/evaluation");
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Evaluation returns HTTP 200", `Got ${res.statusCode}`);
    assert(data.success === true, "Evaluation success flag");
    const ev = data.evaluation;

    // Table 1
    assert(ev.correctness.table1.length === 7, "Table 1 has 7 test cases", `Got ${ev.correctness.table1.length}`);
    assert(ev.correctness.table1.every(t => t.correct === "Yes"), "Table 1 all correct");
    assert(ev.correctness.table2[0].result === "100.00%", "Table 2 accuracy 100%");

    // Table 3 & 4
    assert(ev.tamperDetection.table3.length === 4, "Table 3 has 4 test cases");
    assert(ev.tamperDetection.table3.every(t => t.detected === "Yes"), "Table 3 all detected");
    assert(ev.tamperDetection.table4[0].result === "100.00%", "Table 4 TDR 100%");

    // Table 5
    assert(ev.timeEfficiency.table5.length === 2, "Table 5 compares 2 methods");

    // Table 6
    assert(ev.spaceEfficiency.table6.length === 4, "Table 6 has 4 storage metrics");

    // Table 7
    assert(ev.computationalOverhead.table7.length === 7, "Table 7 breaks down 7 components");

    // Table 8
    assert(ev.workloads.table8.length === 3, "Table 8 has 3 workload tiers");

    // Table 9
    assert(ev.baselineComparison.table9.length === 7, "Table 9 compares 7 criteria");
  } catch (e) {
    assert(false, "Evaluation endpoint reachable", e.message);
  }

  // ── TEST 14: Early-Exit Optimization Evaluation ───────────────────
  console.log("\n14. Early-Exit Optimization Evaluation Endpoint");
  try {
    const res = await request("GET", "/api/evaluation/early-exit");
    const data = JSON.parse(res.body);
    assert(res.statusCode === 200, "Early-exit evaluation returns HTTP 200", `Got ${res.statusCode}`);
    assert(data.success === true, "Early-exit evaluation success flag");
    const ee = data.earlyExit;
    assert(ee.sampleSize === 500, "Sample size is 500", `Got ${ee.sampleSize}`);
    assert(ee.validCasesCount === 250, "250 valid cases", `Got ${ee.validCasesCount}`);
    assert(ee.tamperedCasesCount === 250, "250 tampered cases", `Got ee.tamperedCasesCount`);
    assert(ee.earlyExitTriggeredCount === 250, "Early-exit triggered on all 250 tampered cases", `Got ${ee.earlyExitTriggeredCount}`);
    assert(ee.signatureSkippedCount === 250, "Signature skipped on all 250 tampered cases", `Got ${ee.signatureSkippedCount}`);
    assert(ee.earlyExitRatePercent === 100, "Early-exit rate is 100%", `Got ${ee.earlyExitRatePercent}`);
    assert(ee.performance.tamperedRecords.percentReduction > 0, "Positive percent reduction vs unoptimized on tampered records");
    assert(ee.performance.tamperedRecords.latencySavedMs > 0, "Positive latency saved vs unoptimized on tampered records");
    assert(ee.performance.signatureOverhead.percentSignatureOverheadEliminated > 0, "Signature overhead eliminated > 0%");
    assert(ee.table.rows.length === 500, "Table has 500 rows", `Got ${ee.table.rows.length}`);
    assert(ee.table.header.length === 9, "Table has 9 columns", `Got ${ee.table.header.length}`);
    assert(ee.performance.tamperedRecords.welchTTest.significant === true, "Welch's t-test is significant");
    assert(ee.performance.tamperedRecords.welchTTest.pValue < 0.05, "Welch's t-test p-value < 0.05");
    ee.table.rows.forEach((row, idx) => {
      assert(row.length === 9, `Row ${idx} has 9 columns`, `Got ${row.length} columns`);
      assert(parseFloat(row[4]) >= 0, `Row ${idx} traditional time is non-negative`);
    });
  } catch (e) {
    assert(false, "Early-exit evaluation endpoint reachable", e.message);
  }

  // ── TEST 15: Web UI HTML Serving ────────────────────────────────
  console.log("\n15. Web UI - HTML Page Serving");
  try {
    const res = await request("GET", "/index.html");
    assert(res.statusCode === 200, "index.html returns HTTP 200", `Got ${res.statusCode}`);
    assert(res.body.includes("Blockchain-Based Verification Algorithm"), "HTML contains page title");
    assert(res.body.includes('id="tab-verify"'), "HTML has verification tab");
    assert(res.body.includes('id="tab-register"'), "HTML has registration tab");
    assert(res.body.includes('id="tab-baseline"'), "HTML has baseline tab");
    assert(res.body.includes('id="tab-benchmark"'), "HTML has benchmark tab");
    assert(res.body.includes('id="tab-ledger"'), "HTML has ledger tab");
    assert(res.body.includes('id="sec-early-exit"'), "HTML has early-exit section");
    assert(res.body.includes('id="btnRunEarlyExit"'), "HTML has early-exit run button");
    assert(res.body.includes('src="app.js"'), "HTML references app.js");
    assert(res.body.includes('href="style.css"'), "HTML references style.css");
  } catch (e) {
    assert(false, "Web UI HTML reachable", e.message);
  }

  // ── Print Summary ───────────────────────────────────────────────
  console.log("\n================================================");
  console.log("TEST SUITE SUMMARY");
  console.log("================================================");
  console.log(`Total Tests: ${RESULTS.passed + RESULTS.failed}`);
  console.log(`Passed:      ${RESULTS.passed}`);
  console.log(`Failed:      ${RESULTS.failed}`);
  console.log(`Success Rate: ${(((RESULTS.passed / (RESULTS.passed + RESULTS.failed)) * 100) || 0).toFixed(2)}%`);
  console.log("================================================");

  // Write results to JSON
  fs.writeFileSync(
    path.join(__dirname, "custom-test-results.json"),
    JSON.stringify(RESULTS, null, 2)
  );
  console.log("\nResults written to test/custom-test-results.json");
}

runTests().catch((err) => {
  console.error("Test suite crashed:", err);
  process.exit(1);
});
