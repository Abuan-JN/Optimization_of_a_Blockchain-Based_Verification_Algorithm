const {
  normalizeCredential,
  computeCredentialHash,
  generateDigitalSignature
} = require("./algorithm");

// The Genesis block publishes a system world-state entry that is not an academic credential.
const GENESIS_ID = "GENESIS-000";

/**
 * Returns every world-state key that represents a real academic credential.
 */
function getBlockchainCredentialIds(ledger) {
  return Array.from(ledger.worldState.keys()).filter(id => id !== GENESIS_ID);
}

/**
 * Compares the traditional database collection against the blockchain world state.
 * Returns both ID lists that exist on only one side, which is the condition that
 * invalidates a speed comparison between the two verification algorithms.
 */
function computeParity(ledger, database) {
  const blockchainIds = getBlockchainCredentialIds(ledger);
  const databaseIds = database.findAll().map(doc => doc.credentialId);

  const blockchainSet = new Set(blockchainIds);
  const databaseSet = new Set(databaseIds);

  const missingFromBlockchain = databaseIds.filter(id => !blockchainSet.has(id));
  const missingFromDatabase = blockchainIds.filter(id => !databaseSet.has(id));

  return {
    inSync: missingFromBlockchain.length === 0 && missingFromDatabase.length === 0,
    blockchainCredentials: blockchainSet.size,
    databaseRecords: databaseSet.size,
    difference: databaseSet.size - blockchainSet.size,
    missingFromBlockchain,
    missingFromDatabase
  };
}

/**
 * Registers every database record that has no corresponding ledger transaction.
 * Each repair executes Pseudocode 4.3.3: canonical normalization, SHA-256 hashing,
 * ECDSA signing with the institutional key, block sealing, and world-state update.
 *
 * Records that exist only on the blockchain cannot be repaired here because the
 * ledger stores hashes rather than full credential documents.
 */
function reconcileStores(ledger, database, issuerKeypair) {
  const before = computeParity(ledger, database);
  const registered = [];

  for (const credentialId of before.missingFromBlockchain) {
    const document = database.findById(credentialId);
    if (!document) continue;

    const normalized = normalizeCredential(document);
    const { hash } = computeCredentialHash(normalized);
    const { signatureHex } = generateDigitalSignature(hash, issuerKeypair.privateKey);

    const result = ledger.registerCredential(
      credentialId,
      hash,
      signatureHex,
      normalized.institution || "Pamantasan ng Lungsod ng Muntinlupa"
    );

    registered.push({ credentialId, blockIndex: result.blockIndex, hash });
  }

  return {
    before,
    after: computeParity(ledger, database),
    registered,
    repairedCount: registered.length
  };
}

module.exports = {
  GENESIS_ID,
  getBlockchainCredentialIds,
  computeParity,
  reconcileStores
};
