/**
 * Permissioned-ledger simulation for academic credentials.
 *
 * Reuses the crypto + dataset primitives from ../benchmark/src so the prototype
 * and the thesis benchmark exercise the exact same hashing, signing and
 * Merkle routines.
 *
 * The persisted issuer private key lives in ../data/state.json. That file is a
 * prototype artefact, never a production secret.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { sha256, ecdsaSign, generateKeyPair } from '../../benchmark/src/crypto.js';
import { buildMerkleRoot, generateMerkleProof } from '../../benchmark/src/dataset.js';
import { normalizeCredential } from '../../benchmark/src/algorithms.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STATE_PATH = path.join(HERE, '..', 'data', 'state.json');
const BATCH_SIZE = 64;
const GENESIS_TS = 1704067200000;
const INSTITUTION = 'Pamantasan ng Lungsod ng Muntinlupa';
const ISSUERS = ['PLMUN-CICS', 'PLMUN-CAS', 'PLMUN-CBA', 'PLMUN-CED', 'PLMUN-CET'];
const PROGRAMS = [
  'BS Computer Science',
  'BS Information Technology',
  'BS Information Systems',
  'BS Cybersecurity',
  'BS Software Engineering',
  'BS Data Science',
  'BS Computer Engineering'
];
const SEED_HOLDERS = [
  ['Alyssa R. Mendoza', '2023-PLMUN-00417', 'Magna Cum Laude', '1.28'],
  ['Carlo D. Villanueva', '2023-PLMUN-00418', 'Cum Laude', '1.44'],
  ['Bea S. Concepcion', '2023-PLMUN-00419', 'Cum Laude', '1.51'],
  ['Dante P. Resurrection', '2023-PLMUN-00420', 'None', '2.02'],
  ['Erika L. Bagayas', '2023-PLMUN-00421', 'Magna Cum Laude', '1.31'],
  ['Ferdinand O. Almeda', '2023-PLMUN-00422', 'None', '2.15'],
  ['Grace M. Dizon', '2023-PLMUN-00423', 'Cum Laude', '1.49'],
  ['Hector B. Lumbre', '2023-PLMUN-00424', 'None', '1.97'],
  ['Ivy C. Sarmiento', '2023-PLMUN-00425', 'Summa Cum Laude', '1.19'],
  ['Joel P. Tiongco', '2023-PLMUN-00426', 'None', '2.20'],
  ['Kristine A. Delos Reyes', '2023-PLMUN-00427', 'Cum Laude', '1.47'],
  ['Lorenzo G. Buenaventura', '2023-PLMUN-00428', 'None', '1.88'],
  ['Marites N. Corporal', '2023-PLMUN-00429', 'Magna Cum Laude', '1.33'],
  ['Nestor V. Pangilinan', '2023-PLMUN-00430', 'None', '2.08'],
  ['Odette R. Salonga', '2023-PLMUN-00431', 'Cum Laude', '1.52'],
  ['Paolo G. Manansala', '2023-PLMUN-00432', 'None', '1.95']
];

let state = null;

function txHash(tx) {
  return sha256(`${tx.transaction_id}${tx.credential_id}${tx.hash}${tx.signature}${tx.timestamp}`);
}

function blockHash(block) {
  return sha256(`${block.index}${block.timestamp}${block.previous_hash}${block.merkle_root}${block.nonce}`);
}

function sealBlock(s, transactions, timestamp = Date.now()) {
  const previous = s.chain[s.chain.length - 1];
  const merkleRoot = transactions.length
    ? sha256(transactions.map(txHash).join(''))
    : sha256('EMPTY_BLOCK');
  const block = {
    index: s.chain.length,
    timestamp,
    previous_hash: previous.hash,
    merkle_root: merkleRoot,
    nonce: 0,
    transactions
  };
  block.hash = blockHash(block);
  s.chain.push(block);
  return block;
}

function batchRoot(s, batch) {
  return buildMerkleRoot(batch.credential_ids.map(id => s.records[id].hash));
}

function createInitialState() {
  const keys = generateKeyPair();
  const s = {
    issuer_keys: { public_key: keys.publicKey, private_key: keys.privateKey },
    chain: [],
    world_state: {},
    records: {},
    batches: [],
    created_at: new Date().toISOString()
  };

  const genesis = {
    index: 0,
    timestamp: GENESIS_TS,
    previous_hash: '0',
    merkle_root: sha256('EMPTY_BLOCK'),
    nonce: 0,
    transactions: []
  };
  genesis.hash = blockHash(genesis);
  s.chain.push(genesis);

  const batch = { batch_id: 0, credential_ids: [] };
  s.batches.push(batch);

  const transactions = [];
  SEED_HOLDERS.forEach(([holder, studentId, honors, gpa], i) => {
    const credential_id = `PLMUN-CS-2026-${String(i + 1).padStart(3, '0')}`;
    const program = PROGRAMS[i % PROGRAMS.length];
    const year = 2026;
    const issuer_id = ISSUERS[i % ISSUERS.length];
    const issued_at = `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`;
    const canonical = normalizeCredential({ credential_id, holder_name: holder, program, year, issuer_id, issued_at });
    const hash = sha256(canonical);
    const signature = ecdsaSign(s.issuer_keys.private_key, hash);
    const tx = {
      transaction_id: randomBytes(16).toString('hex'),
      credential_id,
      hash,
      signature,
      issuer_id,
      issued_at,
      timestamp: GENESIS_TS + (i + 1) * 1000
    };
    transactions.push(tx);
    s.records[credential_id] = {
      credential_id,
      holder_name: holder,
      student_id: studentId,
      program,
      year,
      issuer_id,
      issued_at,
      honors,
      gpa,
      credential_type: 'Diploma and Transcript of Records',
      institution: INSTITUTION,
      batch_id: 0,
      hash,
      signature
    };
    s.world_state[credential_id] = {
      credential_id,
      hash,
      signature,
      issuer_id,
      issued_at,
      block_index: 1,
      block_hash: '',
      timestamp: tx.timestamp
    };
    batch.credential_ids.push(credential_id);
  });

  const block = sealBlock(s, transactions, GENESIS_TS + 1000);
  Object.values(s.world_state).forEach(entry => { entry.block_hash = block.hash; });
  return s;
}

function save() {
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), 'utf8');
}

export function initState() {
  if (state) return state;
  if (fs.existsSync(STATE_PATH)) {
    try {
      state = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
      if (state.chain && state.chain.length) return state;
    } catch {
      console.warn('Prototype state file unreadable — rebuilding from genesis.');
    }
  }
  state = createInitialState();
  save();
  return state;
}

export function getState() {
  return state || initState();
}

/** Trim/cast a submitted credential so it hashes exactly like the stored record. */
export function normalizeSubmitted(cred = {}) {
  return {
    credential_id: String(cred.credential_id || '').trim(),
    holder_name: String(cred.holder_name || '').trim().replace(/\s+/g, ' '),
    program: String(cred.program || '').trim(),
    year: parseInt(cred.year, 10) || 0,
    issuer_id: String(cred.issuer_id || '').trim(),
    issued_at: String(cred.issued_at || '').trim(),
    batch_id: cred.batch_id === undefined || cred.batch_id === null ? undefined : parseInt(cred.batch_id, 10),
    signature: typeof cred.signature === 'string' ? cred.signature.trim() : ''
  };
}

export function registerCredential(input) {
  const s = getState();
  const fields = normalizeSubmitted(input);
  const missing = ['credential_id', 'holder_name', 'program', 'issuer_id', 'issued_at'].filter(k => !fields[k]);
  if (missing.length) {
    const err = new Error(`Missing required field(s): ${missing.join(', ')}.`);
    err.statusCode = 400;
    throw err;
  }
  if (fields.year < 1900 || fields.year > 2100) {
    const err = new Error('Year must be a plausible graduation year.');
    err.statusCode = 400;
    throw err;
  }
  if (s.records[fields.credential_id]) {
    const err = new Error(`Credential ID ${fields.credential_id} is already registered on the ledger.`);
    err.statusCode = 409;
    throw err;
  }

  const canonical = normalizeCredential(fields);
  const hash = sha256(canonical);
  const signature = ecdsaSign(s.issuer_keys.private_key, hash);

  const tx = {
    transaction_id: randomBytes(16).toString('hex'),
    credential_id: fields.credential_id,
    hash,
    signature,
    issuer_id: fields.issuer_id,
    issued_at: fields.issued_at,
    timestamp: Date.now()
  };
  const block = sealBlock(s, [tx]);

  let batch = s.batches[s.batches.length - 1];
  if (!batch || batch.credential_ids.length >= BATCH_SIZE) {
    batch = { batch_id: s.batches.length, credential_ids: [] };
    s.batches.push(batch);
  }
  batch.credential_ids.push(fields.credential_id);

  s.records[fields.credential_id] = {
    ...fields,
    batch_id: batch.batch_id,
    student_id: String(input.student_id || '').trim(),
    honors: String(input.honors || 'None').trim(),
    gpa: String(input.gpa || '').trim(),
    credential_type: String(input.credential_type || 'Diploma and Transcript of Records').trim(),
    institution: String(input.institution || INSTITUTION).trim(),
    hash,
    signature
  };
  s.world_state[fields.credential_id] = {
    credential_id: fields.credential_id,
    hash,
    signature,
    issuer_id: fields.issuer_id,
    issued_at: fields.issued_at,
    block_index: block.index,
    block_hash: block.hash,
    timestamp: tx.timestamp
  };

  save();
  return { record: s.records[fields.credential_id], transaction: tx, block, canonical };
}

export function listCredentials() {
  const s = getState();
  return Object.values(s.records).sort((a, b) => a.credential_id.localeCompare(b.credential_id));
}

export function getCredential(credentialId) {
  return getState().records[credentialId] || null;
}

/** Everything the benchmark algorithms need: world state, Merkle roots, proofs, issuer key. */
export function buildVerificationContext() {
  const s = getState();
  const worldState = new Map(Object.values(s.records).map(r => [r.credential_id, r]));

  const merkleRoots = s.batches.map(b => ({ batch_id: b.batch_id, root: batchRoot(s, b) }));

  const proofs = new Map();
  for (const batch of s.batches) {
    const hashes = batch.credential_ids.map(id => s.records[id].hash);
    batch.credential_ids.forEach((id, index) => {
      proofs.set(id, generateMerkleProof(hashes, index));
    });
  }

  return {
    worldState,
    merkleRoots,
    proofs,
    issuerPublicKey: s.issuer_keys.public_key,
    issuerPublicKeyPem: s.issuer_keys.public_key
  };
}

export function getLedger() {
  const s = getState();
  return {
    totalBlocks: s.chain.length,
    chain: s.chain,
    batches: s.batches.map(b => ({
      batch_id: b.batch_id,
      size: b.credential_ids.length,
      merkle_root: batchRoot(s, b)
    }))
  };
}

/** Recompute every link in the chain: previous-hash linkage, block hash, Merkle root. */
export function auditChain() {
  const s = getState();
  const errors = [];

  for (let i = 1; i < s.chain.length; i++) {
    const block = s.chain[i];
    const previous = s.chain[i - 1];

    if (block.previous_hash !== previous.hash) {
      errors.push(`Block #${block.index}: previous-hash linkage broken.`);
    }
    if (block.hash !== blockHash(block)) {
      errors.push(`Block #${block.index}: stored block hash does not match recomputed hash.`);
    }
    const expectedRoot = block.transactions.length
      ? sha256(block.transactions.map(txHash).join(''))
      : sha256('EMPTY_BLOCK');
    if (block.merkle_root !== expectedRoot) {
      errors.push(`Block #${block.index}: Merkle root mismatch — a transaction was altered.`);
    }
  }

  for (const batch of s.batches) {
    const hashes = batch.credential_ids.map(id => s.records[id]?.hash);
    if (hashes.some(h => !h)) {
      errors.push(`Batch ${batch.batch_id}: references a credential that is missing from the ledger.`);
    }
  }

  return {
    isValid: errors.length === 0,
    totalBlocks: s.chain.length,
    totalCredentials: Object.keys(s.records).length,
    totalBatches: s.batches.length,
    errors
  };
}

export function status() {
  const s = getState();
  return {
    status: 'Online',
    institution: INSTITUTION,
    platform: 'Permissioned ledger simulation (Node.js) + traditional document-store baseline',
    blockchain: {
      blocksCount: s.chain.length,
      registeredCredentialsCount: Object.keys(s.records).length,
      totalWorldStateEntries: Object.keys(s.world_state).length
    },
    database: {
      storedDocumentsCount: Object.keys(s.records).length
    },
    dataset: {
      inSync: Object.keys(s.records).length === Object.keys(s.world_state).length,
      difference: Object.keys(s.records).length - Object.keys(s.world_state).length
    },
    batches: s.batches.length,
    issuerPublicKey: s.issuer_keys.public_key
  };
}

export const constants = { BATCH_SIZE, INSTITUTION, ISSUERS, PROGRAMS };
