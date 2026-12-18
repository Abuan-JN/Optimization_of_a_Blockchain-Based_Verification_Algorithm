const path = require("path");
const { BlockchainLedger } = require("./blockchain");
const { TraditionalDatabase } = require("./database");
const { loadOrCreateIssuerKeypair } = require("./issuer-keys");
const { computeParity, reconcileStores } = require("./parity");

const DATA_DIR = path.join(__dirname, "../data");

/**
 * Standalone reconciliation CLI.
 *
 *   node src/sync.js          Reconcile and report
 *   node src/sync.js --check  Report only, never write (exit code 1 when out of sync)
 *
 * Run this while the web server is stopped so the on-disk state is not
 * overwritten by a server process that is holding an older snapshot in memory.
 */
function main() {
  const checkOnly = process.argv.includes("--check");

  const ledger = new BlockchainLedger(path.join(DATA_DIR, "blockchain.json"));
  const database = new TraditionalDatabase(path.join(DATA_DIR, "database.json"));
  const issuerKeypair = loadOrCreateIssuerKeypair();

  const before = computeParity(ledger, database);

  console.log("Dataset Parity Report");
  console.log("---------------------");
  console.log(`Blockchain credentials : ${before.blockchainCredentials}`);
  console.log(`Database records       : ${before.databaseRecords}`);
  console.log(`In sync                : ${before.inSync ? "YES" : "NO"}`);

  if (before.inSync) {
    console.log("Both stores hold an identical credential set. Speed comparison is valid.");
    process.exit(0);
  }

  if (before.missingFromBlockchain.length > 0) {
    console.log(`\nMissing from blockchain (${before.missingFromBlockchain.length}):`);
    before.missingFromBlockchain.forEach(id => console.log(`  - ${id}`));
  }

  if (before.missingFromDatabase.length > 0) {
    console.log(`\nMissing from database (${before.missingFromDatabase.length}):`);
    before.missingFromDatabase.forEach(id => console.log(`  - ${id}`));
    console.log("  These cannot be repaired automatically. The ledger stores hashes, not full records.");
    console.log("  Re-register the original credential documents to repair them.");
  }

  if (checkOnly) {
    console.log("\n--check mode: no changes written.");
    process.exit(1);
  }

  const reconciliation = reconcileStores(ledger, database, issuerKeypair);

  if (reconciliation.repairedCount > 0) {
    console.log(`\nRegistered ${reconciliation.repairedCount} credential(s) into the blockchain ledger:`);
    reconciliation.registered.forEach(entry => {
      console.log(`  - ${entry.credentialId} -> Block #${entry.blockIndex}`);
    });
  }

  const after = reconciliation.after;
  console.log(`\nAfter reconciliation: blockchain ${after.blockchainCredentials} | database ${after.databaseRecords} | in sync ${after.inSync ? "YES" : "NO"}`);

  if (after.missingFromDatabase.length > 0) {
    console.log("Warning: ledger-only credentials remain. Re-register their source documents.");
    process.exit(1);
  }

  process.exit(after.inSync ? 0 : 1);
}

main();
