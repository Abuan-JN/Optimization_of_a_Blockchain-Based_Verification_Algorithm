// 4.4.1 Credential Normalization and Hash Generation
const crypto = require("crypto");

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

  const sortedKeys = Object.keys(normalized).sort();
  const canonicalObj = {};

  for (const key of sortedKeys) {
    canonicalObj[key] = normalized[key];
  }

  return canonicalObj;
}

function computeCredentialHash(normalizedObj) {
  const start = process.hrtime.bigint();
  const canonicalString = JSON.stringify(normalizedObj);
  const hash = crypto.createHash("sha256")
    .update(canonicalString, "utf8")
    .digest("hex");
  const end = process.hrtime.bigint();
  const timeMs = Number(end - start) / 1e6;

  return { hash, canonicalString, timeMs };
}

// 4.4.2 Digital-Signature Generation and Validation
function generateIssuerKeyPair() {
  return crypto.generateKeyPairSync("ec", {
    namedCurve: "secp256k1",
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" }
  });
}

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

function verifyDigitalSignature(hash, signatureHex, publicKeyPem) {
  const start = process.hrtime.bigint();
  let isValid = false;

  try {
    const verify = crypto.createVerify("SHA256");
    verify.update(hash);
    verify.end();
    isValid = verify.verify(publicKeyPem, signatureHex, "hex");
  } catch (error) {
    isValid = false;
  }

  const end = process.hrtime.bigint();
  const timeMs = Number(end - start) / 1e6;

  return { isValid, timeMs };
}



// 4.4.3 Optimized Verification Algorithm
function verifyCredentialOptimized(
  submittedCredential,
  blockchainLedger,
  issuerPublicKeyPem
) {
  const totalStart = process.hrtime.bigint();

  if (!submittedCredential || !submittedCredential.credentialId) {
    return {
      status: "Verification Error",
      reason: "Incomplete credential information."
    };
  }

  const credentialId = String(submittedCredential.credentialId).trim();

  const ccStart = process.hrtime.bigint();
  const storedRecord = blockchainLedger.queryCredential(credentialId);
  const ccEnd = process.hrtime.bigint();
  const chaincodeTimeMs = Number(ccEnd - ccStart) / 1e6;

  if (!storedRecord) {
    return {
      status: "Credential Not Found",
      reason: "Credential ID does not exist in the blockchain ledger.",
      chaincodeTimeMs
    };
  }

  const normalizedSubmitted = normalizeCredential(submittedCredential);
  const {
    hash: submittedHash,
    timeMs: hashTimeMs
  } = computeCredentialHash(normalizedSubmitted);

  const hashesMatch = submittedHash === storedRecord.hash;

  if (!hashesMatch) {
    return {
      status: "Invalid/Tampered",
      reason: "Hash mismatch detected. Credential data has been modified.",
      submittedHash,
      storedHash: storedRecord.hash,
      hashesMatch: false,
      signatureValid: null,
      signatureSkipped: true,
      hashTimeMs,
      chaincodeTimeMs
    };
  }

  const {
    isValid: signatureValid,
    timeMs: signatureTimeMs
  } = verifyDigitalSignature(
    submittedHash,
    storedRecord.signature,
    issuerPublicKeyPem
  );

  const totalEnd = process.hrtime.bigint();
  const totalTimeMs = Number(totalEnd - totalStart) / 1e6;

  if (signatureValid) {
    return {
      status: "Verified",
      reason: "Hash match and digital signature valid.",
      submittedHash,
      storedHash: storedRecord.hash,
      hashesMatch: true,
      signatureValid: true,
      signatureSkipped: false,
      hashTimeMs,
      signatureTimeMs,
      chaincodeTimeMs,
      totalTimeMs
    };
  }

  return {
    status: "Invalid Signature",
    reason: "Hash matched, but digital-signature validation failed.",
    submittedHash,
    storedHash: storedRecord.hash,
    hashesMatch: true,
    signatureValid: false,
    signatureSkipped: false,
    hashTimeMs,
    signatureTimeMs,
    chaincodeTimeMs,
    totalTimeMs
  };
}

