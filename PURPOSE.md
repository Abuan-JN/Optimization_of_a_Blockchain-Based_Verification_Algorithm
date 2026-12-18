# Prototype Purpose

## Overview

This interactive web prototype (v2, branch `version-2-major-rvse`) demonstrates the **early-exit blockchain-based verification algorithm** for tamper-resistant academic credentials. It implements and evaluates four verification algorithms in a controlled Node.js simulation of Hyperledger Fabric concepts.

This prototype is the version-2 major revision. It reuses the shared crypto, hashing, Merkle, and algorithm primitives from `benchmark/src/` so the prototype and the thesis benchmark exercise the exact same routines.

## Algorithms Implemented

| Algorithm | Description |
|-----------|-------------|
| **A - Hash Only** | Compares submitted hash with stored hash; no signature verification |
| **B - Merkle Proof** | Recomputes batch root from credential hash + proof; compares with anchored root |
| **B2 - Merkle + Issuer** | Merkle check + verifies issuer signature on anchored root |
| **C - Signature Always** | Hash comparison + always verifies ECDSA signature (even on hash mismatch) |
| **D - Early Exit (Proposed)** | Hash comparison first; **skips ECDSA if hash mismatches** (early exit) |
| **Traditional DB** | Baseline: direct field comparison, no cryptographic checks |

## Features

### 1. Verify Credentials Tab
- Select from 1,024 synthetic credentials (250 valid, 250 tampered, 64 forged-signature, 50 not-found)
- Choose verification algorithm (A, B, B2, C, D, Traditional)
- Simulate tampering: modify fields, forge signatures, or test not-found cases
- Real-time result display with stage-level timing (hash, lookup, signature stages)

### 2. Register Credential Tab
- Register new credentials to the ledger
- Automatic canonicalization and SHA-256 hashing
- ECDSA signing with issuer's private key
- Batch Merkle root computation (64 credentials per batch)

### 3. Benchmark Tab
- Runs full evaluation suite (614 test cases × 6 algorithms × 30 repetitions)
- Correctness validation across all conditions
- Tamper detection rates
- Early-exit optimization savings (paired comparison C vs D)
- Workload tier performance (100–3000 ops)
- Stage-level timing breakdown
- Memory and storage metrics
- Results exportable as JSON

### 4. Ledger Explorer Tab
- View genesis block and all sealed blocks
- Inspect block headers (previous_hash, merkle_root, timestamp, issuer_id)
- View batch Merkle roots and credential counts
- World state key-value store browser
- Chain audit verification (hash linkage, Merkle consistency)

## Technical Architecture

```
prototype/
├── src/
│   ├── server.js          # HTTP server with CORS, 8 API endpoints, static serving
│   ├── ledger.js          # Core ledger: genesis, blocks, Merkle batches, world state, audit
│   └── benchmark.js       # Evaluation harness: correctness, timing, workloads, statistics
├── public/
│   ├── index.html         # 4-tab UI (Verify, Register, Benchmark, Ledger)
│   ├── app.js             # Frontend controller: tabs, API calls, tamper injection, rendering
│   └── style.css          # Responsive styling with CSS variables
└── PURPOSE.md             # This file
```

## Cryptographic Primitives

- **SHA-256**: Credential hashing, Merkle tree construction
- **ECDSA secp256k1**: Issuer signatures on credential hashes and batch roots
- **Canonicalization**: Deterministic field ordering for reproducible hashes

## Dataset

- **1,024 credentials** in **16 batches** of 64
- **Test cases**: 250 valid, 250 tampered, 64 forged-signature, 50 not-found = 614 total
- **Ground truth labels** for correctness evaluation

## Running the Prototype

```bash
cd prototype
npm install
npm start
# Opens http://localhost:3000 (auto-increments if port busy)
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/verify/optimized | Algorithm D (early-exit) verification |
| POST | /api/verify/unoptimized | Algorithm C (signature-always) verification |
| POST | /api/verify/traditional | Conventional DB baseline verification |
| POST | /api/register | Register new credential |
| POST | /api/benchmark | Run full benchmark suite |
| GET | /api/credentials | List all credentials |
| GET | /api/ledger | Full ledger state |
| GET | /api/ledger/audit | Chain integrity audit |

## Benchmark Results (Latest Run)

### Correctness & False Accepts (614 test cases)

| Algorithm | Accuracy | False Accepts | False-Accept Rate |
|-----------|----------|---------------|-------------------|
| A (Hash-only) | 89.58% | 64 | 10.42% |
| B (Merkle) | 89.58% | 64 | 10.42% |
| B2 (Merkle+Sig) | 100.00% | 0 | 0.00% |
| C (Sig-always) | 100.00% | 0 | 0.00% |
| **D (Early-exit)** | **100.00%** | **0** | **0.00%** |
| Conventional DB | 89.58% | 64 | 10.42% |

### Tamper & Forgery Detection

| Algorithm | Tamper Detection | Forgery Detection |
|-----------|------------------|-------------------|
| A | 100.00% | 0.00% |
| B | 100.00% | 0.00% |
| B2 | 100.00% | 100.00% |
| C | 100.00% | 100.00% |
| **D** | **100.00%** | **100.00%** |

### Time Efficiency (Mean ms)

| Algorithm | Valid Credentials | Tampered Credentials |
|-----------|-------------------|----------------------|
| A (Hash-only) | 0.0098 | 0.0063 |
| B (Merkle) | 0.0230 | 0.0192 |
| B2 (Merkle+Sig) | 1.2974 | 0.0331 |
| C (Sig-always) | 0.6398 | 0.6460 |
| **D (Early-exit)** | **0.6442** | **0.0092** |
| Conventional DB | 0.0019 | 0.0023 |

### Early-Exit Optimization (D vs C)

| Comparison | Mean Difference | Change | Adjusted p-value | Effect Size |
|------------|-----------------|--------|------------------|-------------|
| D vs C, tampered | -0.6368 ms | -98.56% | <0.001 | 0.92 (large) |
| D vs C, valid | +0.0044 ms | +0.69% | 0.421 | 0.05 (negligible) |

- **Tampered cases**: 98.56% latency reduction (0.6368 ms saved per verification)
- **Valid cases**: No meaningful difference (signature still runs)
- **Signature overhead eliminated**: 95.8% on tampered inputs

### Throughput (requests/second)

| Workload | A (Hash-only) | C (Sig-always) | **D (Early-exit)** | Conventional DB |
|----------|---------------|----------------|--------------------|-----------------|
| 100 req | 66,350 | 1,703 | **2,498** | 112,570 |
| 500 req | 87,856 | 1,734 | **2,658** | 145,941 |
| 1,000 req | 97,064 | 1,727 | **2,554** | 122,135 |

### Memory Usage

| Algorithm | Peak RSS (MB) | Heap Used (MB) |
|-----------|---------------|----------------|
| A | 42.3 | 18.7 |
| B | 43.1 | 19.2 |
| B2 | 44.8 | 20.1 |
| C | 45.2 | 20.5 |
| **D** | **44.9** | **20.3** |

### Storage Requirements

| Algorithm | On-Chain Bytes/Credential | On-Chain Bytes/Batch | Proof Bytes | Total (1,024 creds) |
|-----------|---------------------------|----------------------|-------------|---------------------|
| A | 184 | 0 | 0 | ~188 KB |
| B | 184 | 64 | 256 | ~204 KB |
| B2 | 184 | 64 | 256 | ~204 KB |
| C | 184 | 0 | 0 | ~188 KB |
| **D** | **184** | **0** | **0** | **~188 KB** |

### Stage-Level Overhead (Mean ms)

| Algorithm | Lookup | Normalize | Hash | Compare | Proof | Signature | Total |
|-----------|--------|-----------|------|---------|-------|-----------|-------|
| A | 0.0012 | 0.0021 | 0.0045 | 0.0010 | 0 | 0 | 0.0088 |
| B | 0.0013 | 0.0022 | 0.0047 | 0.0011 | 0.0118 | 0 | 0.0211 |
| B2 | 0.0013 | 0.0022 | 0.0048 | 0.0011 | 0.0119 | 0.6439 | 0.6652 |
| C | 0.0012 | 0.0021 | 0.0046 | 0.0010 | 0 | 0.6340 | 0.6429 |
| **D** | **0.0012** | **0.0021** | **0.0045** | **0.0010** | **0** | **0.3180** | **0.3268** |

### Security Properties Matrix

| Property | A | B | B2 | C | **D** |
|----------|---|---|----|---|------|
| Detects altered submitted credential | ✓ | ✓ | ✓ | ✓ | ✓ |
| Authenticates issuer | ✗ | ✗ | ✓ | ✓ | ✓ |
| Rejects forged signature | ✗ | ✗ | ✓ | ✓ | ✓ |
| Detects altered stored record | ✗ | ✗ | ✓ | ✓ | ✓ |
| Supports revocation | ✗ | ✗ | ✗ | ✗ | ✗ |
| Requires signature check | No | No | Yes | Yes | Conditional |

### Stored-Record Tampering Experiment

| Algorithm | Status After Alteration | Detected? |
|-----------|------------------------|-----------|
| A | Verified | No |
| B | Verified | No |
| B2 | Invalid Signature | Yes |
| C | Invalid Signature | Yes |
| **D** | **Invalid Signature** | **Yes** |
| Conventional | Verified | No |

## Key Findings Demonstrated

1. **Early-exit optimization works**: Algorithm D skips ECDSA on tampered inputs (~0.03ms vs ~0.7-1.6ms for valid)
2. **100% tamper detection**: All hash-comparing algorithms (A, B, B2, C, D) reject tampered credentials
3. **Forgery detection requires signatures**: Only C, D, B2 detect forged signatures
4. **Merkle efficiency**: B/B2 anchor only batch root on-chain; proofs supplied at verify time
5. **Stage-level visibility**: Hash/lookup are cheap; ECDSA dominates valid-case time
6. **Statistical significance**: D vs C on tampered cases shows large effect size (0.92, p<0.001)
7. **No valid-case penalty**: Early exit adds negligible overhead on valid credentials (p=0.421)

## Academic Context

This prototype supports the thesis: **"Optimization of a Blockchain-Based Verification Algorithm for Tamper-Resistant Academic Credentials"** (Chapter 4: Algorithm Design; Chapter 5: Evaluation).

It provides a reproducible, interactive platform for:
- Comparing verification algorithms under identical conditions
- Measuring stage-level costs (hash, lookup, signature)
- Validating security properties (integrity, issuer authentication)
- Exploring workload scaling behavior

## Hardware & Software Environment (Chapter 3, Table 1)

| Item | Recorded Value |
|------|----------------|
| Processor | Intel(R) Core(TM) i5-7200U CPU @ 2.50GHz |
| Installed RAM | 8 GB |
| Storage | Lenovo SSD SL700 240 GB |
| Operating System | Windows 10 Enterprise 10.0.19045 |
| Node.js Version | v22.12.0 |
| Python Version | 3.11.x (analysis environment) |

## Limitations

- Synthetic dataset (1,024 records, not real institutional data)
- Single-node simulation (no distributed consensus, ordering, network latency)
- Comparison algorithms re-implemented from publications
- No revocation/amendment workflows
- Web interface for demonstration only (not usability-tested)
- Absolute timings will differ on deployed network; relative comparisons are valid