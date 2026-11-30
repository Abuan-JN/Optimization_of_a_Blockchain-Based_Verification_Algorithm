const fs = require("fs");
const path = require("path");
const http = require("http");

const { BlockchainLedger } = require("./blockchain");
const { TraditionalDatabase } = require("./database");
const { loadOrCreateIssuerKeypair } = require("./issuer-keys");
const { normalizeCredential, computeCredentialHash, generateDigitalSignature } = require("./algorithm");
const { computeParity } = require("./parity");

const DATA_DIR = path.join(__dirname, "../data");
const PORT = parseInt(process.env.PORT, 10) || 3000;

/**
 * Imports a JSON array of credential records into BOTH stores.
 *
 *   node src/import.js <path-to-records.json>
 *
 * When the web server is running the records are sent through POST /api/register
 * so the ledger and the database are updated inside a single request. When the
 * server is offline the script writes both files directly.
 *
 * The import is idempotent: a credential that already exists in the blockchain is
 * skipped rather than duplicated.
 */
function probeServer() {
  return new Promise(resolve => {
    const req = http.get({ host: "127.0.0.1", port: PORT, path: "/api/status", timeout: 2000 }, res => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on("timeout", () => { req.destroy(); resolve(false); });
    req.on("error", () => resolve(false));
  });
}

function postJson(pathname, payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const req = http.request({
      host: "127.0.0.1",
      port: PORT,
      path: pathname,
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) }
    }, res => {
      let data = "";
      res.on("data", chunk => data += chunk);
      res.on("end", () => {
        try {
          resolve({ statusCode: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          reject(new Error(`Invalid JSON response from ${pathname}`));
        }
      });
    });
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

async function importViaServer(records) {
  const summary = { registered: 0, skipped: 0, failed: [] };

  for (const record of records) {
    try {
      const response = await postJson("/api/register", record);
      if (response.statusCode === 201) {
        summary.registered++;
        console.log(`  + ${record.credentialId} registered (Block #${response.body.blockIndex})`);
      } else if (response.statusCode === 409) {
        summary.skipped++;
        console.log(`  = ${record.credentialId} already registered, skipped`);
      } else {
        summary.failed.push({ credentialId: record.credentialId, error: response.body && response.body.error });
        console.log(`  ! ${record.credentialId} failed: ${response.body && response.body.error}`);
      }
    } catch (e) {
      summary.failed.push({ credentialId: record.credentialId, error: e.message });
      console.log(`  ! ${record.credentialId} failed: ${e.message}`);
    }
  }

  return summary;
}

function importDirectly(records) {
  const ledger = new BlockchainLedger(path.join(DATA_DIR, "blockchain.json"));
  const database = new TraditionalDatabase(path.join(DATA_DIR, "database.json"));
  const issuerKeypair = loadOrCreateIssuerKeypair();

  const summary = { registered: 0, skipped: 0, failed: [] };

  for (const record of records) {
    const credentialId = String(record.credentialId || "").trim();
    if (!credentialId) {
      summary.failed.push({ credentialId: "(blank)", error: "Missing credentialId" });
      continue;
    }

    if (ledger.queryCredential(credentialId)) {
      summary.skipped++;
      console.log(`  = ${credentialId} already registered, skipped`);
      continue;
    }

    try {
      const normalized = normalizeCredential(record);
      const { hash } = computeCredentialHash(normalized);
      const { signatureHex } = generateDigitalSignature(hash, issuerKeypair.privateKey);
      const result = ledger.registerCredential(credentialId, hash, signatureHex, normalized.institution);

      if (!database.findById(credentialId)) {
        database.insert(normalized);
      }

      summary.registered++;
      console.log(`  + ${credentialId} registered (Block #${result.blockIndex})`);
    } catch (e) {
      summary.failed.push({ credentialId, error: e.message });
      console.log(`  ! ${credentialId} failed: ${e.message}`);
    }
  }

  const parity = computeParity(ledger, database);
  console.log(`\nParity: blockchain ${parity.blockchainCredentials} | database ${parity.databaseRecords} | in sync ${parity.inSync ? "YES" : "NO"}`);

  return summary;
}

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error("Usage: node src/import.js <path-to-records.json>");
    process.exit(1);
  }

  const resolved = path.resolve(inputPath);
  if (!fs.existsSync(resolved)) {
    console.error(`File not found: ${resolved}`);
    process.exit(1);
  }

  let records;
  try {
    records = JSON.parse(fs.readFileSync(resolved, "utf8"));
  } catch (e) {
    console.error(`Could not parse ${resolved} as JSON: ${e.message}`);
    process.exit(1);
  }

  if (!Array.isArray(records)) {
    console.error("Expected a JSON array of credential objects.");
    process.exit(1);
  }

  console.log(`Importing ${records.length} record(s) from ${resolved}`);
  const serverAvailable = await probeServer();
  console.log(`Transport: ${serverAvailable ? "running server (POST /api/register)" : "direct file access (server offline)"}\n`);

  const summary = serverAvailable ? await importViaServer(records) : importDirectly(records);

  console.log(`\nImport complete: ${summary.registered} registered, ${summary.skipped} skipped, ${summary.failed.length} failed.`);
  process.exit(summary.failed.length > 0 ? 1 : 0);
}

main();
