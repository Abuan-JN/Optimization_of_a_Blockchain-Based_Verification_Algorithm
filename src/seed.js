const fs = require("fs");
const path = require("path");

const {
  normalizeCredential,
  computeCredentialHash,
  generateDigitalSignature
} = require("./algorithm");

const { BlockchainLedger } = require("./blockchain");
const { TraditionalDatabase } = require("./database");

const DATA_DIR = path.join(__dirname, "../data");
const KEYS_PATH = path.join(DATA_DIR, "issuer_keys.json");
const BC_PATH = path.join(DATA_DIR, "blockchain.json");
const DB_PATH = path.join(DATA_DIR, "database.json");

if (!fs.existsSync(KEYS_PATH)) {
  console.error("Issuer keys not found. Run server first.");
  process.exit(1);
}

const issuerKeypair = JSON.parse(fs.readFileSync(KEYS_PATH, "utf8"));

// Initialize clean ledger and database
if (fs.existsSync(BC_PATH)) fs.unlinkSync(BC_PATH);
if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);

const ledger = new BlockchainLedger(BC_PATH);
const database = new TraditionalDatabase(DB_PATH);

const SAMPLE_CREDENTIALS = [
  // College of Information Technology and Computer Studies (CITCS)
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
    credentialId: "PLMUN-CS-2026-004",
    studentId: "2022-PLMUN-00188",
    studentName: "Maria Carmela Reyes",
    degree: "Bachelor of Science in Computer Science",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2026,
    credentialType: "Bachelor of Science Diploma and Transcript of Records",
    honors: "Summa Cum Laude",
    gpa: "1.15"
  },
  {
    credentialId: "PLMUN-CS-2025-015",
    studentId: "2021-PLMUN-00340",
    studentName: "Joshua David Mendoza",
    degree: "Bachelor of Science in Computer Science",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2025,
    credentialType: "Bachelor of Science Diploma",
    honors: "None",
    gpa: "1.95"
  },
  {
    credentialId: "PLMUN-IT-2026-010",
    studentId: "2022-PLMUN-00210",
    studentName: "Juan Paolo Dela Cruz",
    degree: "Bachelor of Science in Information Technology",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2026,
    credentialType: "Bachelor of Science Diploma and Transcript of Records",
    honors: "Cum Laude",
    gpa: "1.60"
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
  },
  {
    credentialId: "PLMUN-IT-2025-090",
    studentId: "2021-PLMUN-00895",
    studentName: "Princess Joy Bautista",
    degree: "Bachelor of Science in Information Technology",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2025,
    credentialType: "Bachelor of Science Diploma and Transcript of Records",
    honors: "Magna Cum Laude",
    gpa: "1.40"
  },
  {
    credentialId: "PLMUN-IT-2024-045",
    studentId: "2020-PLMUN-00450",
    studentName: "Kevin Roy Villanueva",
    degree: "Bachelor of Science in Information Technology",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2024,
    credentialType: "Bachelor of Science Diploma",
    honors: "None",
    gpa: "2.25"
  },

  // College of Business Administration (CBA)
  {
    credentialId: "PLMUN-BA-2026-101",
    studentId: "2022-PLMUN-01010",
    studentName: "Camille Anne Aquino",
    degree: "Bachelor of Science in Business Administration",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2026,
    credentialType: "Bachelor of Science Diploma",
    honors: "Magna Cum Laude",
    gpa: "1.38"
  },
  {
    credentialId: "PLMUN-BA-2025-204",
    studentId: "2021-PLMUN-02040",
    studentName: "Christian Paul Ramos",
    degree: "Bachelor of Science in Business Administration",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2025,
    credentialType: "Bachelor of Science Diploma and Transcript of Records",
    honors: "Cum Laude",
    gpa: "1.65"
  },
  {
    credentialId: "PLMUN-BA-2024-088",
    studentId: "2020-PLMUN-00880",
    studentName: "Bea Bianca Castro",
    degree: "Bachelor of Science in Business Administration",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2024,
    credentialType: "Bachelor of Science Diploma",
    honors: "None",
    gpa: "2.05"
  },

  // College of Teacher Education (CTE)
  {
    credentialId: "PLMUN-ED-2026-012",
    studentId: "2022-PLMUN-00312",
    studentName: "Patricia Mae Navarro",
    degree: "Bachelor of Secondary Education",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2026,
    credentialType: "Bachelor of Secondary Education Diploma",
    honors: "Summa Cum Laude",
    gpa: "1.18"
  },
  {
    credentialId: "PLMUN-ED-2025-055",
    studentId: "2021-PLMUN-00550",
    studentName: "Angelo Gabriel Mercado",
    degree: "Bachelor of Secondary Education",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2025,
    credentialType: "Bachelor of Secondary Education Diploma",
    honors: "Cum Laude",
    gpa: "1.58"
  },
  {
    credentialId: "PLMUN-ED-2024-077",
    studentId: "2020-PLMUN-00770",
    studentName: "Nicole Denise Soriano",
    degree: "Bachelor of Elementary Education",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2024,
    credentialType: "Bachelor of Elementary Education Diploma",
    honors: "Magna Cum Laude",
    gpa: "1.42"
  },

  // College of Criminal Justice (CCJ)
  {
    credentialId: "PLMUN-CR-2026-033",
    studentId: "2022-PLMUN-00330",
    studentName: "John Paul Delos Santos",
    degree: "Bachelor of Science in Criminology",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2026,
    credentialType: "Bachelor of Science Diploma",
    honors: "None",
    gpa: "2.15"
  },
  {
    credentialId: "PLMUN-CR-2025-061",
    studentId: "2021-PLMUN-00610",
    studentName: "Arnel Vincent Alcantara",
    degree: "Bachelor of Science in Criminology",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2025,
    credentialType: "Bachelor of Science Diploma and Transcript of Records",
    honors: "Cum Laude",
    gpa: "1.70"
  },

  // College of Arts and Sciences (CAS)
  {
    credentialId: "PLMUN-CM-2026-019",
    studentId: "2022-PLMUN-00190",
    studentName: "Stephanie Rose Tolentino",
    degree: "Bachelor of Arts in Communication",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2026,
    credentialType: "Bachelor of Arts Diploma",
    honors: "Magna Cum Laude",
    gpa: "1.36"
  },
  {
    credentialId: "PLMUN-PY-2025-042",
    studentId: "2021-PLMUN-00420",
    studentName: "Kenneth James Fernandez",
    degree: "Bachelor of Science in Psychology",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2025,
    credentialType: "Bachelor of Science Diploma",
    honors: "Cum Laude",
    gpa: "1.62"
  },
  {
    credentialId: "PLMUN-PY-2024-030",
    studentId: "2020-PLMUN-00300",
    studentName: "Alyssa Marie Garcia",
    degree: "Bachelor of Science in Psychology",
    institution: "Pamantasan ng Lungsod ng Muntinlupa",
    graduationYear: 2024,
    credentialType: "Bachelor of Science Diploma and Transcript of Records",
    honors: "None",
    gpa: "1.90"
  }
];

console.log(`Seeding ${SAMPLE_CREDENTIALS.length} academic credentials...`);

SAMPLE_CREDENTIALS.forEach((cred, index) => {
  const norm = normalizeCredential(cred);
  const { hash } = computeCredentialHash(norm);
  const { signatureHex } = generateDigitalSignature(hash, issuerKeypair.privateKey);

  const bcRes = ledger.registerCredential(
    cred.credentialId,
    hash,
    signatureHex,
    "Pamantasan ng Lungsod ng Muntinlupa Registrar CA"
  );

  database.insert(norm);
  console.log(`[${index + 1}/20] Registered ${cred.credentialId} (${cred.studentName} - ${cred.degree}) -> Block #${bcRes.blockIndex}`);
});

console.log("Seeding complete. Verifying chain integrity...");
const audit = ledger.verifyChainIntegrity();
console.log(`Ledger Integrity: ${audit.isValid ? "VALID" : "INVALID"} (${audit.totalBlocks} blocks, ${audit.totalRecords} records)`);
