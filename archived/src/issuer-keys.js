const fs = require("fs");
const path = require("path");
const { generateIssuerKeyPair } = require("./algorithm");

const DEFAULT_KEYS_PATH = path.join(__dirname, "../data/issuer_keys.json");

/**
 * Loads the institutional ECDSA keypair used to sign academic credentials.
 * Generates and persists a new secp256k1 keypair only when no key file exists.
 */
function loadOrCreateIssuerKeypair(keysPath = DEFAULT_KEYS_PATH) {
  if (fs.existsSync(keysPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(keysPath, "utf8"));
      if (parsed && parsed.privateKey && parsed.publicKey) {
        return parsed;
      }
    } catch (e) {
      console.warn("issuer_keys.json was unreadable. Generating a new institutional keypair.");
    }
  }

  const keypair = generateIssuerKeyPair();
  const directory = path.dirname(keysPath);
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }
  fs.writeFileSync(keysPath, JSON.stringify(keypair, null, 2), "utf8");
  return keypair;
}

module.exports = { DEFAULT_KEYS_PATH, loadOrCreateIssuerKeypair };
