# Optimization of a Blockchain-Based Verification Algorithm for Tamper-Resistant Academic Credentials

**Version 2 — Major Revision (branch: `version-2-major-rvse`)**

## Project Overview

This prototype implements and evaluates a **blockchain-based verification algorithm** designed to provide tamper-resistant academic credentials. The system combines blockchain immutability with cryptographic verification (SHA-256 hashing + ECDSA signatures) against a traditional document-store baseline.

The project was developed as a thesis prototype by **Jaifi Niel D. Abuan, Erica Jane Gonzales, and Cyrine Panal** from **Pamantasan ng Lungsod ng Muntinlupa**, College of Information Technology and Computer Studies.

**Version 2 changes (this branch):**
- Reorganized the parent thesis directory (`E:\Coding-Projects\Thesis`) into active/archive/figures/docs layout
- Added appendices to the latest manuscript (source code listings, evaluation samples, and draft placeholders for remaining items)
- Switched development to the `version-2-major-rvse` branch
- Prototype now reuses benchmark crypto/Merkle primitives (`benchmark/src/crypto.js`, `dataset.js`, `algorithms.js`)

---

## Architecture

The system follows a **4-Layer Architecture**:

| Layer | Technology |
|-------|-----------|
| **Client** | Web UI (HTML/CSS/JavaScript) |
| **Application** | Node.js (ESM) HTTP server |
| **Blockchain** | Permissioned ledger simulation (custom, Node.js) |
| **Database** | JSON document-store baseline (world state + records) |

### Verification Algorithms

Three verification algorithm families are implemented and compared:

1. **Optimized Blockchain Algorithm** (early-exit)
   - **Early-exit condition**: Hash comparison first
   - If hashes differ → immediately returns "Invalid/Tampered", skipping signature validation
   - If hashes match → proceeds to ECDSA signature validation
   - **Computational savings**: Signature validation bypassed for tampered credentials

2. **Unoptimized Blockchain Algorithm** (exhaustive)
   - Always executes digital signature validation regardless of hash match
   - Demonstrates the computational penalty avoided by the optimized algorithm

3. **Traditional Database Baseline**
   - JSON document lookup + field-by-field string comparison
   - No cryptographic protection beyond data integrity

---

## Key Features

- **Credential Registration**: Normalize credential data, compute SHA-256 hash, generate ECDSA signature (secp256k1), write to both blockchain ledger and document-store baseline
- **Tamper Detection**: Four attack vectors supported — GPA, degree, student name, and graduation year modification
- **Early-Exit Optimization**: Tampered credentials processed significantly faster by skipping signature validation
- **Early-Exit Optimization Evaluation**: Dedicated evaluation endpoint quantifying computational savings from bypassing ECDSA signature validation on tampered records
- **Comprehensive Evaluation**: Automated benchmark suite generating Tables 1–9 covering correctness, tamper detection, time efficiency, space efficiency, computational overhead, workload performance, and baseline comparison
- **Statistical Analysis**: Paired comparison with significance testing for latency improvements
- **Ledger Integrity Auditing**: Full chain hash linkage verification with Merkle root validation
- **Dataset Parity Management**: Automatic reconciliation of blockchain vs. document-store records

---

## Project Structure

```
.
├── archived/                 # Superseded v1 prototype source (moved here on v2 sync)
├── data/                     # Persistent data files (v2)
│   └── state.json            # Prototype ledger state (issuer keys, chain, world state, records)
├── package.json              # Node.js project metadata (v2.0.0)
├── PURPOSE.md                # Prototype purpose, algorithms, features, architecture
├── public/                   # Web UI (v2)
│   ├── app.js                # Front-end controller & API integration
│   ├── index.html            # 4-tab UI (Verify, Register, Benchmark, Ledger)
│   └── style.css             # Responsive styling with CSS variables
├── src/                      # Source code (Node.js ESM modules, v2)
│   ├── server.js             # HTTP API server (8 endpoints, static serving)
│   ├── ledger.js             # Core ledger: genesis, blocks, Merkle batches, world state, audit
│   └── benchmark.js          # Evaluation harness: correctness, timing, workloads, statistics
└── README.md                 # This file
```

**Shared primitives:** The v2 prototype reuses crypto, hashing, Merkle, and algorithm routines from `benchmark/src/` (`crypto.js`, `dataset.js`, `algorithms.js`) in the parent thesis directory, so the prototype and thesis benchmark exercise identical code.

## Archived (v1)

The previous v1 prototype source was moved to `archived/` when syncing to `version-2-major-rvse`:

```
archived/
├── data/          # v1 blockchain.json, database.json, issuer_keys.json
├── public/        # v1 web UI (app.js, index.html, style.css)
├── src/           # v1 source (server.js, blockchain.js, algorithm.js, etc.)
├── test/          # v1 test suite (verify.js, custom-webpage-test.js, results)
├── datacreate.py  # v1 data creation / staging script
└── js.js          # v1 standalone algorithm utilities
```

These v1 files are preserved for reference only and are no longer active.

**Prototype (active development)** lives in the parent thesis directory at `prototype/` and reuses `benchmark/src/` crypto primitives:
- `prototype/src/server.js` — v2 HTTP API server
- `prototype/src/ledger.js` — v2 core ledger
- `prototype/src/benchmark.js` — v2 evaluation harness
- `prototype/public/` — v2 web UI
- `prototype/data/state.json` — v2 persisted state

---

## Getting Started

### Prerequisites

- **Node.js** (v18 or higher recommended)
- **npm** (comes with Node.js)

### Installation

1. Navigate to the project directory:
   ```bash
   cd "E:\Coding-Projects\Thesis\Optimization_of_a_Blockchain-Based_Verification_Algorithm"
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the server:
   ```bash
   npm start
   # or
   node src/server.js
   ```

4. Open your browser and visit:
   ```
   http://localhost:3000
   ```

### Default Seed Data

On first startup, the system auto-seeds 4 initial academic credentials from **Pamantasan ng Lungsod ng Muntinlupa**:
- Jaifi Niel D. Abuan — Bachelor of Science in Computer Science (Magna Cum Laude, GPA 1.35)
- Erica Jane Gonzales — Bachelor of Science in Computer Science (Cum Laude, GPA 1.50)
- Cyrine Panal — Bachelor of Science in Computer Science (Cum Laude, GPA 1.55)
- Mark Anthony Santos — Bachelor of Science in Information Technology (GPA 2.10, 2025)

---

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/status` | GET | System status, blockchain stats, dataset parity, issuer public key |
| `/api/credentials` | GET | List all registered credentials (from document store) |
| `/api/register` | POST | Register a new academic credential (writes to both ledger and store) |
| `/api/verify/optimized` | POST | Optimized verification (early-exit: hash check → signature if matched) |
| `/api/verify/unoptimized` | POST | Unoptimized verification (always validates signature) |
| `/api/verify/traditional` | POST | Traditional document-store baseline verification |
| `/api/ledger` | GET | Full blockchain ledger explorer |
| `/api/ledger/audit` | GET | Cryptographic integrity audit of the blockchain |
| `/api/benchmark/run` | POST | Run automated benchmark suite (Tables 1–9) |
| `/api/evaluation` | GET | Return comprehensive algorithm evaluation results (Tables 1–9) |
| `/api/evaluation/early-exit` | GET | Run early-exit optimization evaluation |

---

## Thesis Context

This prototype supports the thesis **"Optimization of a Blockchain-Based Verification Algorithm for Tamper-Resistant Academic Credentials"** (Chapter 4: Algorithm Design; Chapter 5: Evaluation). The latest manuscript is held in `E:\Coding-Projects\Thesis\docs/` as:

> Optimization of a Blockchain-Based Verification Algorithm for Tamper-Resistant Academic Credentials.docx

Appendices (source code listings, evaluation tool samples, input/output samples, and draft placeholders for title, Gantt chart, user's guide, request letters, adviser, defense panel, language editor, endorsements, and vitae) were added to that manuscript on the `version-2-major-rvse` branch.

---

## Development & Testing

### Running the Test Suite

```bash
node test/verify.js
```

### Importing Credentials

```bash
node src/import.js <path-to-records.json>
```

---

## License

This project is licensed under the **MIT License**. See `package.json` for full license text.

---

*Generated for the thesis prototype system. For questions or contributions, contact the development team.*
