const crypto = require("crypto");

/**
 * Normalizes academic credential fields into a deterministic, canonical JSON representation.
 * Prevents whitespace, casing, or key-ordering discrepancies from causing false hash mismatches.
 */
function normalizeCredential(credential) {
  if (!credential || typeof credential !== "object") {
    throw new Error("Invalid credential payload.");
  }

  const normalized = {
    credentialId: String(credential.credentialId || "").trim(),
    studentId: String(credential.studentId || "").trim(),
    studentName: String(credential.studentName || "").trim().replace(/\s+/g, " "),
    degree: String(credential.degree || "").trim(),
    institution: String(credential.institution || "").trim(),
    graduationYear: parseInt(credential.graduationYear, 10) || 0,
    credentialType: String(credential.credentialType || "").trim(),
    honors: String(credential.honors || "").trim(),
    gpa: String(credential.gpa || "").trim()
  };

  // Sort keys alphabetically for canonical representation
  const sortedKeys = Object.keys(normalized).sort();
  const canonicalObj = {};
  for (const key of sortedKeys) {
    canonicalObj[key] = normalized[key];
  }

  return canonicalObj;
}

/**
 * Computes canonical string and SHA-256 hash.
 * Returns the hash string and high-resolution computation time in milliseconds.
 */
function computeCredentialHash(normalizedObj) {
  const start = process.hrtime.bigint();
  const canonicalString = JSON.stringify(normalizedObj);
  const hash = crypto.createHash("sha256").update(canonicalString, "utf8").digest("hex");
  const end = process.hrtime.bigint();
  const timeMs = Number(end - start) / 1e6;
  return { hash, canonicalString, timeMs };
}

/**
 * Generates an ECDSA keypair using secp256k1 for institutional signing.
 */
function generateIssuerKeyPair() {
  return crypto.generateKeyPairSync("ec", {
    namedCurve: "secp256k1",
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" }
  });
}

/**
 * Generates an ECDSA signature over the credential hash.
 * Returns the signature in hex and the generation time in milliseconds.
 */
function generateDigitalSignature(hash, privateKeyPem) {
  const start = process.hrtime.bigint();
  const sign = crypto.createSign("SHA256");
  sign.update(hash);
  sign.end();
  const signatureHex = sign.sign(privateKeyPem, "hex");
  const end = process.hrtime.bigint();
  const timeMs = Number(end - start) / 1e6;
  return { signatureHex, timeMs };
}

/**
 * Verifies an ECDSA signature against the credential hash and issuer public key.
 * Returns boolean validity and verification time in milliseconds.
 */
function verifyDigitalSignature(hash, signatureHex, publicKeyPem) {
  const start = process.hrtime.bigint();
  let isValid = false;
  try {
    const verify = crypto.createVerify("SHA256");
    verify.update(hash);
    verify.end();
    isValid = verify.verify(publicKeyPem, signatureHex, "hex");
  } catch (err) {
    isValid = false;
  }
  const end = process.hrtime.bigint();
  const timeMs = Number(end - start) / 1e6;
  return { isValid, timeMs };
}

/**
 * 4.3.4 Pseudocode for Credential Verification (Optimized Algorithm)
 * Early-exit condition: Hashes are compared first.
 * If hashes differ, immediately terminates with 'Invalid/Tampered', skipping signature validation.
 */
function verifyCredentialOptimized(submittedCredential, blockchainLedger, issuerPublicKeyPem) {
  const totalStart = process.hrtime.bigint();

  // Step 1: Input validation
  if (!submittedCredential || !submittedCredential.credentialId) {
    return {
      status: "Verification Error",
      reason: "Incomplete credential information.",
      totalTimeMs: 0,
      hashTimeMs: 0,
      signatureTimeMs: 0,
      chaincodeTimeMs: 0,
      earlyExitTriggered: false
    };
  }

  const credentialId = String(submittedCredential.credentialId).trim();

  // Step 2: Query stored record from blockchain (Chaincode query)
  const ccStart = process.hrtime.bigint();
  const storedRecord = blockchainLedger.queryCredential(credentialId);
  const ccEnd = process.hrtime.bigint();
  const chaincodeTimeMs = Number(ccEnd - ccStart) / 1e6;

  if (!storedRecord) {
    const totalEnd = process.hrtime.bigint();
    return {
      status: "Credential Not Found",
      reason: `Credential ID ${credentialId} does not exist in the blockchain ledger.`,
      totalTimeMs: Number(totalEnd - totalStart) / 1e6,
      hashTimeMs: 0,
      signatureTimeMs: 0,
      chaincodeTimeMs,
      earlyExitTriggered: false
    };
  }

  // Step 3: Normalize submitted credential and compute new hash
  const normalizedSubmitted = normalizeCredential(submittedCredential);
  const { hash: submittedHash, timeMs: hashTimeMs } = computeCredentialHash(normalizedSubmitted);

  // Step 4: Compare hashes (Optimization decision boundary)
  const compareStart = process.hrtime.bigint();
  const hashesMatch = (submittedHash === storedRecord.hash);
  const compareEnd = process.hrtime.bigint();
  const compareTimeMs = Number(compareEnd - compareStart) / 1e6;

  // EARLY-EXIT CHECK
  if (!hashesMatch) {
    const totalEnd = process.hrtime.bigint();
    return {
      status: "Invalid/Tampered",
      reason: "Cryptographic hash mismatch. Credential data has been modified after registration.",
      submittedHash,
      storedHash: storedRecord.hash,
      hashesMatch: false,
      signatureValid: null,
      earlyExitTriggered: true,
      signatureSkipped: true,
      hashTimeMs,
      compareTimeMs,
      signatureTimeMs: 0,
      chaincodeTimeMs,
      totalTimeMs: Number(totalEnd - totalStart) / 1e6
    };
  }

  // Step 5: Hashes match. Proceed to digital signature validation
  const signatureToVerify = (submittedCredential._corruptSignature || submittedCredential._signatureOverride)
    ? "30440220ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff0220ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"
    : storedRecord.signature;

  const { isValid: signatureValid, timeMs: signatureTimeMs } = verifyDigitalSignature(
    submittedHash,
    signatureToVerify,
    issuerPublicKeyPem
  );

  const totalEnd = process.hrtime.bigint();
  const totalTimeMs = Number(totalEnd - totalStart) / 1e6;

  if (signatureValid) {
    return {
      status: "Verified",
      reason: "Integrity and authenticity confirmed. Hash match and digital signature valid.",
      submittedHash,
      storedHash: storedRecord.hash,
      hashesMatch: true,
      signatureValid: true,
      earlyExitTriggered: false,
      signatureSkipped: false,
      hashTimeMs,
      compareTimeMs,
      signatureTimeMs,
      chaincodeTimeMs,
      totalTimeMs
    };
  } else {
    return {
      status: "Invalid Signature",
      reason: "Hash matched registered value, but issuer digital signature verification failed.",
      submittedHash,
      storedHash: storedRecord.hash,
      hashesMatch: true,
      signatureValid: false,
      earlyExitTriggered: false,
      signatureSkipped: false,
      hashTimeMs,
      compareTimeMs,
      signatureTimeMs,
      chaincodeTimeMs,
      totalTimeMs
    };
  }
}

/**
 * Unoptimized Baseline Verification
 * Always executes digital signature validation even if hashes mismatch.
 * Demonstrates the computational penalty avoided by the optimized algorithm.
 */
function verifyCredentialUnoptimized(submittedCredential, blockchainLedger, issuerPublicKeyPem) {
  const totalStart = process.hrtime.bigint();

  if (!submittedCredential || !submittedCredential.credentialId) {
    return {
      status: "Verification Error",
      reason: "Incomplete credential information.",
      totalTimeMs: 0,
      hashTimeMs: 0,
      signatureTimeMs: 0,
      chaincodeTimeMs: 0
    };
  }

  const credentialId = String(submittedCredential.credentialId).trim();

  const ccStart = process.hrtime.bigint();
  const storedRecord = blockchainLedger.queryCredential(credentialId);
  const ccEnd = process.hrtime.bigint();
  const chaincodeTimeMs = Number(ccEnd - ccStart) / 1e6;

  if (!storedRecord) {
    const totalEnd = process.hrtime.bigint();
    return {
      status: "Credential Not Found",
      reason: `Credential ID ${credentialId} does not exist in blockchain ledger.`,
      totalTimeMs: Number(totalEnd - totalStart) / 1e6,
      hashTimeMs: 0,
      signatureTimeMs: 0,
      chaincodeTimeMs
    };
  }

  const normalizedSubmitted = normalizeCredential(submittedCredential);
  const { hash: submittedHash, timeMs: hashTimeMs } = computeCredentialHash(normalizedSubmitted);

  // Unoptimized: Digital signature verification is executed unconditionally
  const signatureToVerify = (submittedCredential._corruptSignature || submittedCredential._signatureOverride)
    ? "30440220ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff0220ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"
    : storedRecord.signature;

  const { isValid: signatureValid, timeMs: signatureTimeMs } = verifyDigitalSignature(
    submittedHash,
    signatureToVerify,
    issuerPublicKeyPem
  );

  const hashesMatch = (submittedHash === storedRecord.hash);
  const totalEnd = process.hrtime.bigint();
  const totalTimeMs = Number(totalEnd - totalStart) / 1e6;

  let status = "Verified";
  let reason = "Integrity and authenticity confirmed.";

  if (!hashesMatch) {
    status = "Invalid/Tampered";
    reason = "Cryptographic hash mismatch. Unoptimized routine executed signature validation unnecessarily.";
  } else if (!signatureValid) {
    status = "Invalid Signature";
    reason = "Digital signature validation failed.";
  }

  return {
    status,
    reason,
    submittedHash,
    storedHash: storedRecord.hash,
    hashesMatch,
    signatureValid,
    earlyExitTriggered: false,
    signatureSkipped: false,
    hashTimeMs,
    signatureTimeMs,
    chaincodeTimeMs,
    totalTimeMs
  };
}

/**
 * 4.3.5 Pseudocode for Traditional Verification Baseline
 * Searches record in traditional database, normalizes both records, and performs field-by-field string comparison.
 */
function verifyCredentialTraditional(submittedCredential, database) {
  const totalStart = process.hrtime.bigint();

  if (!submittedCredential || !submittedCredential.credentialId) {
    return {
      status: "Verification Error",
      reason: "Incomplete credential information.",
      totalTimeMs: 0,
      dbLookupTimeMs: 0,
      comparisonTimeMs: 0
    };
  }

  const credentialId = String(submittedCredential.credentialId).trim();

  // Search in traditional database
  const dbStart = process.hrtime.bigint();
  const storedRecord = database.findById(credentialId);
  const dbEnd = process.hrtime.bigint();
  const dbLookupTimeMs = Number(dbEnd - dbStart) / 1e6;

  if (!storedRecord) {
    const totalEnd = process.hrtime.bigint();
    return {
      status: "Credential Not Found",
      reason: `Credential ID ${credentialId} does not exist in traditional database.`,
      totalTimeMs: Number(totalEnd - totalStart) / 1e6,
      dbLookupTimeMs,
      comparisonTimeMs: 0
    };
  }

  // Normalize submitted and stored information
  const compStart = process.hrtime.bigint();
  const normSubmitted = normalizeCredential(submittedCredential);
  const normStored = normalizeCredential(storedRecord);

  // Field-by-field string comparison
  const fields = Object.keys(normStored);
  const mismatchedFields = [];

  for (const field of fields) {
    if (String(normSubmitted[field] || "") !== String(normStored[field] || "")) {
      mismatchedFields.push({
        field,
        submitted: normSubmitted[field],
        stored: normStored[field]
      });
    }
  }

  const compEnd = process.hrtime.bigint();
  const comparisonTimeMs = Number(compEnd - compStart) / 1e6;
  const totalEnd = process.hrtime.bigint();
  const totalTimeMs = Number(totalEnd - totalStart) / 1e6;

  const matches = (mismatchedFields.length === 0);

  return {
    status: matches ? "Verified" : "Invalid",
    reason: matches
      ? "All credential fields match traditional database record."
      : `Discrepancy detected in field(s): ${mismatchedFields.map(m => m.field).join(", ")}.`,
    mismatchedFields,
    dbLookupTimeMs,
    comparisonTimeMs,
    totalTimeMs
  };
}

module.exports = {
  normalizeCredential,
  computeCredentialHash,
  generateIssuerKeyPair,
  generateDigitalSignature,
  verifyDigitalSignature,
  verifyCredentialOptimized,
  verifyCredentialUnoptimized,
  verifyCredentialTraditional
};
