const fs = require("fs");
const path = require("path");

/**
 * Traditional Document Database (MongoDB baseline emulator).
 * Stores complete non-sensitive academic credential metadata.
 */
class TraditionalDatabase {
  constructor(storagePath) {
    this.storagePath = storagePath || path.join(__dirname, "../data/database.json");
    this.documents = new Map(); // credentialId -> document
    this.initDatabase();
  }

  initDatabase() {
    if (fs.existsSync(this.storagePath)) {
      try {
        const raw = fs.readFileSync(this.storagePath, "utf8");
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const doc of parsed) {
            if (doc.credentialId) {
              this.documents.set(doc.credentialId, doc);
            }
          }
          return;
        }
      } catch (e) {
        console.warn("Failed to load existing database file. Initializing empty collection.");
      }
    }
    this.save();
  }

  insert(doc) {
    if (!doc || !doc.credentialId) {
      throw new Error("Cannot insert record without credentialId.");
    }
    const id = String(doc.credentialId).trim();
    if (this.documents.has(id)) {
      throw new Error(`Record with credentialId ${id} already exists in database.`);
    }

    const record = {
      ...doc,
      credentialId: id,
      _createdAt: new Date().toISOString()
    };

    this.documents.set(id, record);
    this.save();
    return record;
  }

  findById(credentialId) {
    if (!credentialId) return null;
    const id = String(credentialId).trim();
    return this.documents.get(id) || null;
  }

  findAll() {
    return Array.from(this.documents.values());
  }

  count() {
    return this.documents.size;
  }

  save() {
    try {
      const dir = path.dirname(this.storagePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(
        this.storagePath,
        JSON.stringify(Array.from(this.documents.values()), null, 2),
        "utf8"
      );
    } catch (e) {
      console.error("Error saving database state:", e);
    }
  }
}

module.exports = { TraditionalDatabase };
