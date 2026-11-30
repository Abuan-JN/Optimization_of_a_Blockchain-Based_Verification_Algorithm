const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

/**
 * Represents a single transaction containing a credential registration.
 */
class CredentialTransaction {
  constructor(credentialId, hash, signature, issuerIdentity, timestamp = Date.now()) {
    this.transactionId = crypto.randomBytes(16).toString("hex");
    this.credentialId = credentialId;
    this.hash = hash;
    this.signature = signature;
    this.issuerIdentity = issuerIdentity;
    this.timestamp = timestamp;
  }

  calculateHash() {
    return crypto
      .createHash("sha256")
      .update(this.transactionId + this.credentialId + this.hash + this.signature + this.timestamp)
      .digest("hex");
  }
}

/**
 * Represents a Block in the Hyperledger Fabric style ledger.
 */
class Block {
  constructor(index, timestamp, transactions, previousHash = "") {
    this.index = index;
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.merkleRoot = this.calculateMerkleRoot();
    this.nonce = 0;
    this.hash = this.calculateHash();
  }

  calculateMerkleRoot() {
    if (!this.transactions || this.transactions.length === 0) {
      return crypto.createHash("sha256").update("EMPTY_BLOCK").digest("hex");
    }
    const hashes = this.transactions.map(tx =>
      typeof tx.calculateHash === "function" ? tx.calculateHash() : crypto.createHash("sha256").update(JSON.stringify(tx)).digest("hex")
    );
    return crypto.createHash("sha256").update(hashes.join("")).digest("hex");
  }

  calculateHash() {
    return crypto
      .createHash("sha256")
      .update(String(this.index) + String(this.timestamp) + this.previousHash + this.merkleRoot + String(this.nonce))
      .digest("hex");
  }
}

/**
 * Permissioned Blockchain Ledger
 * Manages blocks and world state (CouchDB/LevelDB key-value representation).
 */
class BlockchainLedger {
  constructor(storagePath) {
    this.storagePath = storagePath || path.join(__dirname, "../data/blockchain.json");
    this.chain = [];
    this.worldState = new Map(); // credentialId -> { credentialId, hash, signature, issuer, blockIndex, timestamp }
    this.pendingTransactions = [];
    this.blockSizeLimit = 5; // Transactions per block
    this.initLedger();
  }

  initLedger() {
    if (fs.existsSync(this.storagePath)) {
      try {
        const raw = fs.readFileSync(this.storagePath, "utf8");
        const parsed = JSON.parse(raw);
        if (parsed.chain && parsed.chain.length > 0) {
          this.chain = parsed.chain;
          this.worldState = new Map(Object.entries(parsed.worldState || {}));
          return;
        }
      } catch (e) {
        console.warn("Failed to load existing blockchain file. Re-initializing Genesis Block.");
      }
    }

    // Create Genesis Block
    const genesisTx = new CredentialTransaction("GENESIS-000", "0000000000000000000000000000000000000000000000000000000000000000", "00", "SYSTEM_CA", 1704067200000);
    const genesisBlock = new Block(0, 1704067200000, [genesisTx], "0");
    this.chain.push(genesisBlock);
    this.worldState.set("GENESIS-000", {
      credentialId: "GENESIS-000",
      hash: genesisTx.hash,
      signature: genesisTx.signature,
      issuer: "SYSTEM_CA",
      blockIndex: 0,
      timestamp: 1704067200000
    });
    this.save();
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  /**
   * Chaincode: RegisterCredential
   * Enforces uniqueness, appends transaction, seals block, and updates world state.
   */
  registerCredential(credentialId, hash, signature, issuerIdentity = "PLMun Registrar CA") {
    if (this.worldState.has(credentialId)) {
      throw new Error(`Credential ID ${credentialId} is already registered on the blockchain.`);
    }

    const tx = new CredentialTransaction(credentialId, hash, signature, issuerIdentity, Date.now());
    this.pendingTransactions.push(tx);

    // Commit block immediately for controlled testing repeatability
    const previousBlock = this.getLatestBlock();
    const newBlock = new Block(
      this.chain.length,
      Date.now(),
      [...this.pendingTransactions],
      previousBlock.hash
    );

    this.chain.push(newBlock);
    this.pendingTransactions = [];

    // Update world state
    const record = {
      credentialId,
      hash,
      signature,
      issuer: issuerIdentity,
      blockIndex: newBlock.index,
      blockHash: newBlock.hash,
      timestamp: tx.timestamp
    };
    this.worldState.set(credentialId, record);

    this.save();
    return {
      transactionId: tx.transactionId,
      blockIndex: newBlock.index,
      blockHash: newBlock.hash,
      record
    };
  }

  /**
   * Chaincode: QueryCredential
   * Simulates peer state query (CouchDB / LevelDB lookup in Hyperledger Fabric).
   */
  queryCredential(credentialId) {
    if (!this.worldState.has(credentialId)) {
      return null;
    }
    return this.worldState.get(credentialId);
  }

  /**
   * Full Ledger Audit
   * Validates cryptographic linkage from Genesis to latest block.
   */
  verifyChainIntegrity() {
    const auditResults = {
      isValid: true,
      totalBlocks: this.chain.length,
      totalRecords: this.worldState.size,
      errors: []
    };

    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      // Verify previous block hash linkage
      if (currentBlock.previousHash !== previousBlock.hash) {
        auditResults.isValid = false;
        auditResults.errors.push(`Block #${currentBlock.index}: Previous hash mismatch. Expected ${previousBlock.hash}, found ${currentBlock.previousHash}.`);
      }

      // Recompute block hash
      const recomputedHash = crypto
        .createHash("sha256")
        .update(String(currentBlock.index) + String(currentBlock.timestamp) + currentBlock.previousHash + currentBlock.merkleRoot + String(currentBlock.nonce))
        .digest("hex");

      if (currentBlock.hash !== recomputedHash) {
        auditResults.isValid = false;
        auditResults.errors.push(`Block #${currentBlock.index}: Tampered block hash. Expected ${recomputedHash}, found ${currentBlock.hash}.`);
      }
    }

    return auditResults;
  }

  save() {
    try {
      const dir = path.dirname(this.storagePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const data = {
        chain: this.chain,
        worldState: Object.fromEntries(this.worldState)
      };
      fs.writeFileSync(this.storagePath, JSON.stringify(data, null, 2), "utf8");
    } catch (e) {
      console.error("Error saving blockchain state:", e);
    }
  }
}

module.exports = {
  BlockchainLedger,
  Block,
  CredentialTransaction
};
