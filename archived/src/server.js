const http = require("http");
const url = require("url");
const fs = require("fs");
const path = require("path");

const {
  normalizeCredential,
  computeCredentialHash,
  generateDigitalSignature,
  verifyCredentialOptimized,
  verifyCredentialUnoptimized,
  verifyCredentialTraditional
} = require("./algorithm");

const { BlockchainLedger } = require("./blockchain");
const { TraditionalDatabase } = require("./database");
const { loadOrCreateIssuerKeypair } = require("./issuer-keys");
const { computeParity, reconcileStores } = require("./parity");
const {
  runBenchmarkSuite,
  runComprehensiveAlgorithmEvaluation,
  generateSyntheticCredentials,
  createTamperedCredential,
  runEarlyExitEvaluation
} = require("./benchmark");

// Initialize system components
const DATA_DIR = path.join(__dirname, "../data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const ledger = new BlockchainLedger(path.join(DATA_DIR, "blockchain.json"));
const database = new TraditionalDatabase(path.join(DATA_DIR, "database.json"));

// Load or generate institutional ECDSA keypair
const KEYS_PATH = path.join(DATA_DIR, "issuer_keys.json");
const issuerKeypair = loadOrCreateIssuerKeypair(KEYS_PATH);

// Seed baseline credentials if empty
function seedInitialData() {
  if (database.count() === 0) {
    const initialBatch = [
      {
        credentialId: "PLMUN-CS-2026-001",
        studentId: "2022-PLMUN-00142",
        studentName: "Jaifi Niel D. Abuan",
        degree: "Bachelor of Science in Computer Science",
        institution: "Pamantasan ng Lungsod ng Muntinlupa",
        graduationYear: 2026,
        credentialType: "Bachelor of Science Diploma and Transcript of Records",
        honors: "Magna Cum Laude",
        gpa: "1.35"
      },
      {
        credentialId: "PLMUN-CS-2026-002",
        studentId: "2022-PLMUN-00143",
        studentName: "Erica Jane Gonzales",
        degree: "Bachelor of Science in Computer Science",
        institution: "Pamantasan ng Lungsod ng Muntinlupa",
        graduationYear: 2026,
        credentialType: "Bachelor of Science Diploma and Transcript of Records",
        honors: "Cum Laude",
        gpa: "1.50"
      },
      {
        credentialId: "PLMUN-CS-2026-003",
        studentId: "2022-PLMUN-00144",
        studentName: "Cyrine Panal",
        degree: "Bachelor of Science in Computer Science",
        institution: "Pamantasan ng Lungsod ng Muntinlupa",
        graduationYear: 2026,
        credentialType: "Bachelor of Science Diploma and Transcript of Records",
        honors: "Cum Laude",
        gpa: "1.55"
      },
      {
        credentialId: "PLMUN-IT-2025-089",
        studentId: "2021-PLMUN-00892",
        studentName: "Mark Anthony Santos",
        degree: "Bachelor of Science in Information Technology",
        institution: "Pamantasan ng Lungsod ng Muntinlupa",
        graduationYear: 2025,
        credentialType: "Bachelor of Science Diploma",
        honors: "None",
        gpa: "2.10"
      }
    ];

    for (const cred of initialBatch) {
      const norm = normalizeCredential(cred);
      const { hash } = computeCredentialHash(norm);
      const { signatureHex } = generateDigitalSignature(hash, issuerKeypair.privateKey);
      ledger.registerCredential(cred.credentialId, hash, signatureHex, "PLMun Registrar CA");
      database.insert(cred);
    }
    console.log(`Seeded ${initialBatch.length} initial academic credentials into blockchain and database.`);
  }
}

seedInitialData();

/**
 * Restores dataset parity at startup.
 * Every record that exists in the traditional database but has no ledger
 * transaction is registered on the blockchain, so both verification algorithms
 * are always evaluated over an identical credential set.
 */
function reconcileDatasetOnStartup() {
  try {
    const result = reconcileStores(ledger, database, issuerKeypair);

    if (result.repairedCount > 0) {
      console.log(`Startup reconciliation registered ${result.repairedCount} credential(s) missing from the ledger.`);
      result.registered.forEach(entry => {
        console.log(`  - ${entry.credentialId} -> Block #${entry.blockIndex}`);
      });
    }

    if (!result.after.inSync) {
      console.warn(
        `Dataset parity warning: blockchain holds ${result.after.blockchainCredentials} credentials, ` +
        `database holds ${result.after.databaseRecords}. Run "node src/sync.js" to inspect.`
      );
    }
  } catch (e) {
    console.error("Startup reconciliation failed:", e.message);
  }
}

reconcileDatasetOnStartup();

/**
 * Utility to parse incoming JSON bodies safely.
 */
function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 5 * 1024 * 1024) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", err => reject(err));
  });
}

/**
 * Standard JSON response helper.
 */
function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(data));
}

/**
 * Static file handler for serving Web UI.
 */
function serveStaticFile(res, filePath, contentType) {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("404 Not Found");
    } else {
      res.writeHead(200, { "Content-Type": contentType });
      res.end(content);
    }
  });
}

const PUBLIC_DIR = path.join(__dirname, "../public");

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
    return;
  }

  try {
    // API ROUTES
    if (pathname === "/api/status" && req.method === "GET") {
      const parity = computeParity(ledger, database);
      return sendJson(res, 200, {
        status: "Online",
        institution: "Pamantasan ng Lungsod ng Muntinlupa",
        platform: "Hyperledger Fabric Simulation & MongoDB Baseline",
        blockchain: {
          blocksCount: ledger.chain.length,
          registeredCredentialsCount: parity.blockchainCredentials,
          totalWorldStateEntries: ledger.worldState.size
        },
        database: {
          storedDocumentsCount: parity.databaseRecords
        },
        dataset: {
          inSync: parity.inSync,
          difference: parity.difference,
          missingFromBlockchain: parity.missingFromBlockchain,
          missingFromDatabase: parity.missingFromDatabase
        },
        issuerPublicKey: issuerKeypair.publicKey
      });
    }

    if (pathname === "/api/credentials" && req.method === "GET") {
      const records = database.findAll();
      return sendJson(res, 200, { count: records.length, credentials: records });
    }

    // 4.3.3 Credential Registration Endpoint
    if (pathname === "/api/register" && req.method === "POST") {
      const body = await parseJsonBody(req);

      // Check required fields
      if (!body.credentialId || !body.studentId || !body.studentName || !body.degree) {
        return sendJson(res, 400, {
          success: false,
          error: "Incomplete credential information. Credential ID, Student ID, Name, and Degree are required."
        });
      }

      const credentialId = String(body.credentialId).trim();

      // Check duplicate ID
      if (ledger.queryCredential(credentialId)) {
        return sendJson(res, 409, {
          success: false,
          error: `Credential ID ${credentialId} is already registered on the blockchain.`
        });
      }

      // Step 1: Normalize
      const norm = normalizeCredential(body);

      // Step 2: Compute Hash
      const { hash, canonicalString, timeMs: hashTimeMs } = computeCredentialHash(norm);

      // Step 3: Digital Signature
      const { signatureHex, timeMs: sigGenTimeMs } = generateDigitalSignature(hash, issuerKeypair.privateKey);

      // Step 4: Register on Blockchain
      const bcResult = ledger.registerCredential(
        credentialId,
        hash,
        signatureHex,
        body.institution || "Pamantasan ng Lungsod ng Muntinlupa"
      );

      // Step 5: Store in Traditional Database
      database.insert(norm);

      return sendJson(res, 201, {
        success: true,
        message: "Registration Successful",
        credentialId,
        hash,
        signature: signatureHex,
        blockIndex: bcResult.blockIndex,
        blockHash: bcResult.blockHash,
        timing: {
          hashComputationTimeMs: hashTimeMs,
          signatureGenerationTimeMs: sigGenTimeMs
        }
      });
    }

    // 4.3.4 Optimized Credential Verification Endpoint
    if (pathname === "/api/verify/optimized" && req.method === "POST") {
      const body = await parseJsonBody(req);
      const result = verifyCredentialOptimized(body, ledger, issuerKeypair.publicKey);
      return sendJson(res, 200, { success: true, algorithm: "Optimized Blockchain (Early-Exit)", result });
    }

    // Unoptimized Credential Verification Endpoint
    if (pathname === "/api/verify/unoptimized" && req.method === "POST") {
      const body = await parseJsonBody(req);
      const result = verifyCredentialUnoptimized(body, ledger, issuerKeypair.publicKey);
      return sendJson(res, 200, { success: true, algorithm: "Unoptimized Blockchain (Exhaustive)", result });
    }

    // 4.3.5 Traditional Baseline Verification Endpoint
    if (pathname === "/api/verify/traditional" && req.method === "POST") {
      const body = await parseJsonBody(req);
      const result = verifyCredentialTraditional(body, database);
      return sendJson(res, 200, { success: true, algorithm: "Traditional Database Baseline", result });
    }

    // Ledger Explorer Endpoint
    if (pathname === "/api/ledger" && req.method === "GET") {
      return sendJson(res, 200, {
        totalBlocks: ledger.chain.length,
        chain: ledger.chain,
        worldState: Array.from(ledger.worldState.values())
      });
    }

    // Ledger Cryptographic Audit Endpoint
    if (pathname === "/api/ledger/audit" && req.method === "GET") {
      const audit = ledger.verifyChainIntegrity();
      return sendJson(res, 200, audit);
    }

    // Automated Benchmark Suite Endpoint
    if (pathname === "/api/benchmark/run" && req.method === "POST") {
      const body = await parseJsonBody(req);
      const sampleSize = parseInt(body.sampleSize, 10) || 50;

      if (![10, 50, 100, 500].includes(sampleSize)) {
        return sendJson(res, 400, {
          success: false,
          error: "Invalid sampleSize. Supported workload sizes: 10, 50, 100, 500."
        });
      }

      const benchmarkResults = runBenchmarkSuite(sampleSize, ledger, database, issuerKeypair);
      return sendJson(res, 200, { success: true, benchmark: benchmarkResults });
    }

    // Section 4.5 Algorithm Evaluation Endpoint (Tables 1 through 9)
    if ((pathname === "/api/evaluation" && req.method === "GET") ||
        (pathname === "/api/evaluation/run" && req.method === "POST")) {
      const evaluationResults = runComprehensiveAlgorithmEvaluation(ledger, database, issuerKeypair);
      return sendJson(res, 200, {
        success: true,
        evaluation: evaluationResults
      });
    }

    // Early-Exit Optimization Evaluation Endpoint
    if ((pathname === "/api/evaluation/early-exit" && req.method === "GET") ||
        (pathname === "/api/evaluation/early-exit/run" && req.method === "POST")) {
      const earlyExitResults = runEarlyExitEvaluation(ledger, database, issuerKeypair);
      return sendJson(res, 200, {
        success: true,
        earlyExit: earlyExitResults
      });
    }

    // STATIC WEB UI ROUTES
    if (pathname === "/" || pathname === "/index.html") {
      return serveStaticFile(res, path.join(PUBLIC_DIR, "index.html"), "text/html");
    }
    if (pathname === "/style.css") {
      return serveStaticFile(res, path.join(PUBLIC_DIR, "style.css"), "text/css");
    }
    if (pathname === "/app.js") {
      return serveStaticFile(res, path.join(PUBLIC_DIR, "app.js"), "application/javascript");
    }

    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("404 Not Found");
  } catch (err) {
    console.error("Internal Server Error:", err);
    sendJson(res, 500, { success: false, error: err.message || "Internal Server Error" });
  }
});

const PORT = process.env.PORT || 3000;

function startServer(portToTry) {
  server.listen(portToTry, () => {
    console.log(`================================================================`);
    console.log(`Blockchain Credential Verification Prototype running`);
    console.log(`URL: http://localhost:${portToTry}`);
    console.log(`Architecture: 4-Layer (Client, App, Blockchain, Database)`);
    console.log(`Status: Ready for experimental evaluation`);
    console.log(`================================================================`);
  });

  server.on("error", (e) => {
    if (e.code === "EADDRINUSE") {
      console.warn(`Port ${portToTry} in use. Attempting port ${portToTry + 1}...`);
      startServer(portToTry + 1);
    } else {
      console.error("Server error:", e);
    }
  });
}

if (require.main === module) {
  startServer(PORT);
}

module.exports = { server, ledger, database, issuerKeypair };
