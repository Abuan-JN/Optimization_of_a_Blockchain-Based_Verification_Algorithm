/**
 * Prototype API server — serves static UI and JSON endpoints for the
 * academic credential blockchain simulation.
 */
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

import {
  initState, getState, normalizeSubmitted, registerCredential,
  listCredentials, getCredential, buildVerificationContext,
  getLedger, auditChain, status
} from './ledger.js';

import {
  verifyHashOnly,
  verifyMerkleProof,
  verifyMerklePlusIssuer,
  verifySignatureAlways,
  verifyEarlyExit,
  verifyConventional
} from '../../benchmark/src/algorithms.js';

import { runPrototypeBenchmark } from './benchmark.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(HERE, '..', 'public');
const PORT = process.env.PORT || 3000;

initState();

/** Simple JSON helper with CORS. */
function send(res, code, data) {
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

/** Parse JSON body. */
async function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 1e6) reject(new Error('Too large')); });
    req.on('end', () => {
      if (!body) return resolve({});
      try { resolve(JSON.parse(body)); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

/** Serve a static file. */
function serveFile(res, filePath, contentType) {
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;

  // CORS preflight
  if (req.method === 'OPTIONS') return send(res, 204, {});

  try {
    // ---- API routes ----
    if (pathname === '/api/status' && req.method === 'GET') {
      return send(res, 200, status());
    }

    if (pathname === '/api/credentials' && req.method === 'GET') {
      return send(res, 200, { credentials: listCredentials() });
    }

    if (pathname === '/api/verify/optimized' && req.method === 'POST') {
      const body = await parseBody(req);
      const ctx = buildVerificationContext();
      const cred = normalizeSubmitted(body);
      const result = verifyEarlyExit(cred, ctx.worldState, ctx.issuerPublicKey);
      const r = result;
      return send(res, 200, { algorithm: 'Optimized Blockchain (Early-Exit)', result: {
        status: r.status,
        totalTimeMs: r.timings.total,
        hashTimeMs: r.timings.hashing,
        signatureTimeMs: r.timings.signatureVerification,
        chaincodeTimeMs: r.timings.lookup,
        signatureSkipped: r.timings.signatureVerification === 0,
        earlyExitTriggered: r.timings.signatureVerification === 0 && r.status === 'Invalid/Tampered',
        reason: r.status === 'Verified' ? 'Credential verified successfully' : (r.status === 'Invalid/Tampered' ? 'Hash mismatch — credential data was altered' : 'Invalid signature'),
        submittedHash: r.submittedHash,
        storedHash: ctx.worldState.get(cred.credential_id)?.hash || 'N/A'
      }});
    }

    if (pathname === '/api/verify/unoptimized' && req.method === 'POST') {
      const body = await parseBody(req);
      const ctx = buildVerificationContext();
      const cred = normalizeSubmitted(body);
      const result = verifySignatureAlways(cred, ctx.worldState, ctx.issuerPublicKey);
      const r = result;
      return send(res, 200, { algorithm: 'Unoptimized Blockchain (Exhaustive)', result: {
        status: r.status,
        totalTimeMs: r.timings.total,
        hashTimeMs: r.timings.hashing,
        signatureTimeMs: r.timings.signatureVerification,
        chaincodeTimeMs: r.timings.lookup,
        signatureSkipped: false,
        earlyExitTriggered: false,
        reason: r.status === 'Verified' ? 'Credential verified successfully' : (r.status === 'Invalid/Tampered' ? 'Hash mismatch — credential data was altered' : 'Invalid signature'),
        submittedHash: r.submittedHash,
        storedHash: ctx.worldState.get(cred.credential_id)?.hash || 'N/A'
      }});
    }

    if (pathname === '/api/verify/traditional' && req.method === 'POST') {
      const body = await parseBody(req);
      const cred = normalizeSubmitted(body);
      const result = verifyConventional(cred, new Map(
        Object.values(getState().records).map(r => [r.credential_id, r])
      ));
      const r = result;
      return send(res, 200, { algorithm: 'Traditional Database Baseline', result: {
        status: r.status,
        totalTimeMs: r.timings.total,
        hashTimeMs: r.timings.hashing || 0,
        signatureTimeMs: r.timings.signatureVerification || 0,
        chaincodeTimeMs: r.timings.lookup,
        signatureSkipped: true,
        earlyExitTriggered: false,
        reason: r.status === 'Verified' ? 'Credential verified successfully' : 'Field mismatch — credential data was altered',
        submittedHash: r.submittedHash || 'N/A',
        storedHash: getState().records[cred.credential_id]?.hash || 'N/A'
      }});
    }

    if (pathname === '/api/register' && req.method === 'POST') {
      const body = await parseBody(req);
      try {
        const { record, transaction, block, canonical } = registerCredential(body);
        return send(res, 201, {
          success: true,
          message: 'Registration Successful',
          credentialId: record.credential_id,
          hash: record.hash,
          signature: record.signature,
          blockIndex: block.index,
          blockHash: block.hash,
          canonical
        });
      } catch (err) {
        return send(res, err.statusCode || 500, { success: false, error: err.message });
      }
    }

    if (pathname === '/api/ledger' && req.method === 'GET') {
      return send(res, 200, getLedger());
    }

    if (pathname === '/api/ledger/audit' && req.method === 'GET') {
      return send(res, 200, auditChain());
    }

    if ((pathname === '/api/benchmark' || pathname === '/api/benchmark/run') && req.method === 'POST') {
      const body = await parseBody(req);
      const results = await runPrototypeBenchmark();
      return send(res, 200, { success: true, benchmark: results });
    }

    // ---- Static UI ----
    if (pathname === '/' || pathname === '/index.html') {
      return serveFile(res, path.join(PUBLIC_DIR, 'index.html'), 'text/html');
    }
    if (pathname === '/style.css') {
      return serveFile(res, path.join(PUBLIC_DIR, 'style.css'), 'text/css');
    }
    if (pathname === '/app.js') {
      return serveFile(res, path.join(PUBLIC_DIR, 'app.js'), 'application/javascript');
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  } catch (err) {
    console.error('Server error:', err);
    send(res, 500, { error: err.message });
  }
});

function start(port) {
  server.listen(port, () => {
    console.log('================================================================');
    console.log('  Blockchain Credential Verification Prototype');
    console.log(`  URL: http://localhost:${port}`);
    console.log('  Architecture: Node.js ESM + Web Crypto compatible frontend');
    console.log('  Ready for interactive evaluation');
    console.log('================================================================');
  });
  server.on('error', e => {
    if (e.code === 'EADDRINUSE') start(port + 1);
    else console.error('Server error:', e);
  });
}

start(PORT);

export { server };
