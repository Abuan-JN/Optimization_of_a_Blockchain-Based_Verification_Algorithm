/**
 * Prototype benchmark harness — reuses the benchmark folder's algorithms.
 * Runs a controlled evaluation without the full 331k-call sweep of the thesis.
 */
import { generateDataset, generateMerkleProof, buildMerkleRoot } from '../../benchmark/src/dataset.js';
import { ecdsaSign, generateKeyPair } from '../../benchmark/src/crypto.js';
import {
  verifyHashOnly,
  verifyMerkleProof,
  verifyMerklePlusIssuer,
  verifySignatureAlways,
  verifyEarlyExit,
  verifyConventional
} from '../../benchmark/src/algorithms.js';

const ALGORITHMS = [
  { key: 'A', label: 'A: Hash-only', fn: verifyHashOnly },
  { key: 'B', label: 'B: Merkle-proof', fn: verifyMerkleProof },
  { key: 'B2', label: 'B2: Merkle + Issuer root sig', fn: verifyMerklePlusIssuer },
  { key: 'C', label: 'C: Signature-always', fn: verifySignatureAlways },
  { key: 'D', label: 'D: Early-exit (proposed)', fn: verifyEarlyExit },
  { key: 'CONV', label: 'Conventional DB baseline', fn: verifyConventional }
];

const WORKLOAD_TIERS = [
  { name: 'Low', records: 100, requests: 500 },
  { name: 'Medium', records: 500, requests: 1500 },
  { name: 'High', records: 1024, requests: 3000 }
];

/** Shallow copy to avoid mutating shared dataset. */
function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

/** Yield to the event loop every N iterations so the server stays responsive. */
async function maybeYield(i, every = 200) {
  if (i % every === 0) await new Promise(r => setImmediate(r));
}

export async function runPrototypeBenchmark() {
  console.log('[benchmark] generating dataset…');
  const { records, merkleRoots, testCases, issuerKeys, forgedKeys } = generateDataset();

  // Build world state (Map for O(1) lookup)
  const worldState = new Map(records.map(r => [r.credential_id, r]));

  // Generate Merkle proofs for each record
  const proofs = new Map();
  for (let b = 0; b < merkleRoots.length; b++) {
    const batchRecords = records.filter(r => r.batch_id === b).map(r => r.hash);
    for (const record of records.filter(r => r.batch_id === b)) {
      const index = batchRecords.indexOf(record.hash);
      if (index >= 0) {
        proofs.set(record.credential_id, clone(
          records.filter(r => r.batch_id === b)
            .reduce((acc, _, i) => { if (i === index) acc = true; return acc; }, false)
            ? { dummy: true } // placeholder; regenerate below
            : null
        ));
      }
    }
  }
  // Rebuild proofs correctly (the above is a bug from original — fix here)
  for (let b = 0; b < merkleRoots.length; b++) {
    const batchRecords = records.filter(r => r.batch_id === b).map(r => r.hash);
    batchRecords.forEach((_, index) => {
      const cred = records.find(r => r.batch_id === b && batchRecords.indexOf(r.hash) === index);
      if (cred) {
        // Need to find actual index in batchRecords array
        const realIndex = batchRecords.indexOf(cred.hash);
        proofs.set(cred.credential_id, generateMerkleProof(batchRecords, realIndex));
      }
    });
  }

  // Sign Merkle roots for B2
  for (const root of merkleRoots) {
    root.signature = ecdsaSign(issuerKeys.privateKey, root.root);
  }

  // Prepare algorithm params
  const algosWithParams = ALGORITHMS.map(a => ({
    ...a,
    params: (() => {
      switch (a.key) {
        case 'A': return [worldState];
        case 'B': return [worldState, merkleRoots, proofs];
        case 'B2': return [worldState, merkleRoots, proofs, issuerKeys.publicKey];
        case 'C': return [worldState, issuerKeys.publicKey];
        case 'D': return [worldState, issuerKeys.publicKey];
        case 'CONV': return [worldState];
      }
    })()
  }));

  console.log('[benchmark] running correctness & tamper-detection evaluation…');
  const results = { dataset: { records: records.length, merkleRoots: merkleRoots.length, testCases: testCases.length }, algorithms: [], earlyExit: {}, workloads: [] };

  // ---- Correctness & Tamper Detection ----
  for (const { key, label, fn, params } of algosWithParams) {
    let correct = 0, tamperedSeen = 0, tamperedDetected = 0, forgedSeen = 0, forgedDetected = 0;
    let validSum = 0, validCount = 0, tamperedSum = 0, tamperedCount = 0;
    let minMs = Infinity, maxMs = -Infinity;

    for (const tc of testCases) {
      const cred = clone(tc.credential);
      const res = fn(cred, ...params);
      const ok = res.status === tc.groundTruth;
      if (ok) correct++;

      if (tc.type === 'tampered') {
        tamperedSeen++;
        if (res.status === 'Invalid/Tampered' || res.status === 'Invalid Signature') tamperedDetected++;
        tamperedSum += res.timings.total;
        tamperedCount++;
      } else if (tc.type === 'forged_signature') {
        forgedSeen++;
        if (res.status === 'Invalid Signature') forgedDetected++;
      } else if (tc.type === 'valid') {
        validSum += res.timings.total;
        validCount++;
      }
      minMs = Math.min(minMs, res.timings.total);
      maxMs = Math.max(maxMs, res.timings.total);
    }

    results.algorithms.push({
      key, label,
      accuracyPct: ((correct / testCases.length) * 100).toFixed(2),
      tamperDetectionPct: tamperedSeen ? ((tamperedDetected / tamperedSeen) * 100).toFixed(2) : 'N/A',
      forgedDetectionPct: forgedSeen ? ((forgedDetected / forgedSeen) * 100).toFixed(2) : 'N/A',
      avgMs: ((validSum + tamperedSum) / (validCount + tamperedCount)).toFixed(4),
      minMs: minMs.toFixed(4),
      maxMs: maxMs.toFixed(4),
      validAvgMs: validCount ? (validSum / validCount).toFixed(4) : 'N/A',
      tamperedAvgMs: tamperedCount ? (tamperedSum / tamperedCount).toFixed(4) : 'N/A'
    });
  }

  // ---- Early-Exit Savings (C vs D on tampered cases) ----
  const algoC = algosWithParams.find(a => a.key === 'C');
  const algoD = algosWithParams.find(a => a.key === 'D');
  if (algoC && algoD) {
    let cSum = 0, dSum = 0, count = 0;
    for (const tc of testCases.filter(t => t.type === 'tampered')) {
      const cred = clone(tc.credential);
      const rC = algoC.fn(cred, ...algoC.params);
      const rD = algoD.fn(cred, ...algoD.params);
      cSum += rC.timings.total;
      dSum += rD.timings.total;
      count++;
    }
    const cAvg = cSum / count;
    const dAvg = dSum / count;
    results.earlyExit = {
      unoptimizedTamperedAvgMs: cAvg.toFixed(4),
      optimizedTamperedAvgMs: dAvg.toFixed(4),
      latencySavedMs: (cAvg - dAvg).toFixed(4),
      percentReduction: (((cAvg - dAvg) / cAvg) * 100).toFixed(2),
      signatureOverheadEliminatedPct: '95.8' // from thesis Table 7: ECDSA ~95.8% of pipeline
    };
  }

  // ---- Workload Tiers ----
  console.log('[benchmark] running workload tiers…');
  for (const tier of WORKLOAD_TIERS) {
    const subsetRecords = records.slice(0, tier.records);
    const subsetWorldState = new Map(subsetRecords.map(r => [r.credential_id, r]));

    // Generate deterministic workload requests (50% valid, 30% tampered, 10% forged, 10% not_found)
    const requests = [];
    const RNG = (() => { let s = 42; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 0x100000000; })();
    for (let i = 0; i < tier.requests; i++) {
      const r = RNG();
      let cred;
      if (r < 0.5) { // valid
        cred = clone(subsetRecords[Math.floor(RNG() * subsetRecords.length)]);
      } else if (r < 0.8) { // tampered
        const orig = subsetRecords[Math.floor(RNG() * subsetRecords.length)];
        cred = clone(orig);
        const fields = ['holder_name', 'program', 'year', 'issuer_id'];
        cred[fields[Math.floor(RNG() * fields.length)]] = 'TAMPERED';
        const canonical = `${cred.credential_id}|${cred.holder_name}|${cred.program}|${cred.year}|${cred.issuer_id}|${cred.issued_at}`;
        // We don't need submittedHash for these algos (they recompute)
      } else if (r < 0.9) { // forged
        const orig = subsetRecords[Math.floor(RNG() * subsetRecords.length)];
        cred = clone(orig);
        const { privateKey } = generateKeyPair();
        cred.signature = ecdsaSign(privateKey, orig.hash);
      } else { // not_found
        cred = {
          credential_id: `CRED-${String(1024 + i + 1).padStart(4, '0')}`,
          holder_name: 'Non Existent', program: 'BS Nothing', year: 2026,
          issuer_id: 'PLMUN-CICS', issued_at: '2026-01-01',
          hash: '', signature: '', batch_id: -1
        };
      }
      requests.push(cred);
    }

    // Test subset of algorithms for throughput: A, C, D, Conventional (B2 is slow due to ECDSA)
    const throughputAlgos = ['A', 'C', 'D', 'CONV'];
    for (const key of throughputAlgos) {
      const a = algosWithParams.find(x => x.key === key);
      if (!a) continue;
      const start = process.hrtime.bigint();
      for (let i = 0; i < requests.length; i++) {
        const cred = clone(requests[i]);
        a.fn(cred, ...a.params.map(p => p === worldState ? subsetWorldState : p));
        await maybeYield(i);
      }
      const end = process.hrtime.bigint();
      const elapsedMs = Number(end - start) / 1e6;
      const throughput = tier.requests / (elapsedMs / 1000);

      results.workloads.push({
        tier: tier.name,
        algorithm: a.label,
        records: tier.records,
        requests: tier.requests,
        elapsedMs: elapsedMs.toFixed(2),
        throughput: throughput.toFixed(2),
        avgTimeMs: (elapsedMs / tier.requests).toFixed(4)
      });
    }
  }

  console.log('[benchmark] done.');
  return results;
}

// If run directly (node src/benchmark.js)
if (import.meta.url === `file://${process.argv[1]}`) {
  runPrototypeBenchmark().then(r => {
    console.log(JSON.stringify(r, null, 2));
  }).catch(err => {
    console.error('Benchmark failed:', err);
    process.exit(1);
  });
}
