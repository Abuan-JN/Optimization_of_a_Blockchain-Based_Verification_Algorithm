/**
 * Frontend controller for the Blockchain Credential Verification Prototype.
 * Consumes the Node.js API endpoints and renders results.
 */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // ---- State ----
  let registeredCredentials = [];
  let currentOriginalCred = null;
  let corruptSignatureFlag = false;

  // ---- DOM Helpers ----
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function show(el) { if (el) el.style.display = ''; }
  function hide(el) { if (el) el.style.display = 'none'; }

  // ---- Tab Navigation ----
  $$('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.tab-btn').forEach(b => b.classList.remove('active'));
      $$('.tab-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const pane = $('#' + btn.dataset.tab);
      if (pane) pane.classList.add('active');

      if (btn.dataset.tab === 'tab-ledger') fetchLedger();
      if (btn.dataset.tab === 'tab-benchmark') fetchStatus(); // refresh status
    });
  });

  // ---- API Calls ----
  async function api(path, options = {}) {
    const res = await fetch(path, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
  }

  // ---- Status & Credential List ----
  async function fetchStatus() {
    try {
      const data = await api('/api/status');
      $('#sysState').textContent = data.status || 'Online';
      $('#blockCount').textContent = data.blockchain?.blocksCount ?? 0;
      $('#credCount').textContent = data.blockchain?.registeredCredentialsCount ?? 0;
      $('#batchCount').textContent = data.batches ?? 0;

      const syncEl = $('#syncState');
      if (data.dataset) {
        if (data.dataset.inSync) {
          syncEl.textContent = 'In Sync';
          syncEl.style.color = 'var(--success)';
        } else {
          syncEl.textContent = `${data.dataset.difference > 0 ? '+' : ''}${data.dataset.difference} (Out of Sync)`;
          syncEl.style.color = 'var(--danger)';
        }
      }
    } catch (err) {
      $('#sysState').textContent = 'Offline / Connection Error';
      console.error('Status fetch failed:', err);
    }
  }

  async function loadCredentialsList() {
    try {
      const data = await api('/api/credentials');
      registeredCredentials = data.credentials || [];

      const vSelect = $('#verifySelectPreset');
      vSelect.innerHTML = '<option value="">-- Select a registered credential --</option>';
      registeredCredentials.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.credential_id;
        opt.textContent = `${c.credential_id} — ${c.holder_name} (${c.program})`;
        vSelect.appendChild(opt);
      });

      if (registeredCredentials.length > 0) {
        vSelect.value = registeredCredentials[0].credential_id;
        populateVerifyForm(registeredCredentials[0]);
      }
    } catch (err) {
      console.error('Failed to load credentials:', err);
    }
  }

  // ---- Verify Tab ----
  function populateVerifyForm(cred) {
    currentOriginalCred = JSON.parse(JSON.stringify(cred));
    corruptSignatureFlag = false;
    $('#v_credId').value = cred.credential_id || '';
    $('#v_studentId').value = cred.student_id || '';
    $('#v_studentName').value = cred.holder_name || '';
    $('#v_degree').value = cred.program || '';
    $('#v_institution').value = cred.institution || '';
    $('#v_year').value = cred.year || '';
    $('#v_type').value = cred.credential_type || '';
    $('#v_honors').value = cred.honors || '';
    $('#v_gpa').value = cred.gpa || '';
    $('#v_issuerId').value = cred.issuer_id || '';
    $('#v_issuedAt').value = cred.issued_at || '';
    hide($('#tamperNotice'));
    hide($('#verifyResultContainer'));
  }

  function getVerifyFormData() {
    const data = {
      credential_id: $('#v_credId').value.trim(),
      student_id: $('#v_studentId').value.trim(),
      holder_name: $('#v_studentName').value.trim(),
      program: $('#v_degree').value.trim(),
      institution: $('#v_institution').value.trim(),
      year: parseInt($('#v_year').value, 10) || 0,
      credential_type: $('#v_type').value.trim(),
      honors: $('#v_honors').value.trim(),
      gpa: $('#v_gpa').value.trim(),
      issuer_id: $('#v_issuerId').value.trim(),
      issued_at: $('#v_issuedAt').value.trim()
    };
    // Include signature from stored credential for valid verification
    if (currentOriginalCred?.signature && !corruptSignatureFlag) {
      data.signature = currentOriginalCred.signature;
    }
    if (corruptSignatureFlag) data._corruptSignature = true;
    return data;
  }

  function showTamper(msg) {
    const el = $('#tamperNotice');
    el.textContent = `⚠ ATTACK VECTOR INJECTED: ${msg}`;
    show(el);
  }
  function hideTamper() { hide($('#tamperNotice')); }

  $('#verifySelectPreset').addEventListener('change', e => {
    const cred = registeredCredentials.find(c => c.credential_id === e.target.value);
    if (cred) populateVerifyForm(cred);
  });

  // Tamper buttons
  $('#btnTamperGpa').addEventListener('click', () => {
    corruptSignatureFlag = false;
    $('#v_gpa').value = '1.00';
    $('#v_honors').value = 'Summa Cum Laude';
    showTamper('Altered GPA to 1.00 and elevated Academic Honors to Summa Cum Laude.');
  });
  $('#btnTamperDegree').addEventListener('click', () => {
    corruptSignatureFlag = false;
    const cur = $('#v_degree').value;
    const altered = cur.includes('Computer Science')
      ? 'Bachelor of Science in Information Technology'
      : 'Bachelor of Science in Computer Science';
    $('#v_degree').value = altered;
    showTamper(`Manipulated Conferred Degree to "${altered}".`);
  });
  $('#btnTamperName').addEventListener('click', () => {
    corruptSignatureFlag = false;
    const cur = $('#v_studentName').value;
    $('#v_studentName').value = cur + ' Jr.';
    showTamper(`Modified Student Name to "${cur} Jr.".`);
  });
  $('#btnTamperSignature').addEventListener('click', () => {
    if (currentOriginalCred) populateVerifyForm(currentOriginalCred);
    corruptSignatureFlag = true;
    showTamper('Injected Forged/Corrupted Digital Signature (hashes match, signature fails).');
  });
  $('#btnRestoreOriginal').addEventListener('click', () => {
    corruptSignatureFlag = false;
    if (currentOriginalCred) populateVerifyForm(currentOriginalCred);
  });

  async function executeVerification(endpoint, algorithmLabel) {
    const payload = getVerifyFormData();
    try {
      const data = await api(endpoint, { method: 'POST', body: JSON.stringify(payload) });
      const r = data.result;

      const container = $('#verifyResultContainer');
      const banner = $('#vResultBanner');
      const statusEl = $('#vStatus');
      const algoEl = $('#vAlgorithmTag');

      show(container);
      algoEl.textContent = `Algorithm: ${algorithmLabel}`;
      statusEl.textContent = r.status;

      banner.className = 'result-header';
      if (r.status === 'Verified') banner.classList.add('status-verified');
      else if (r.status === 'Invalid/Tampered' || r.status === 'Invalid') banner.classList.add('status-invalid');
      else banner.classList.add('status-warning');

      $('#mTotalTime').textContent = `${(r.totalTimeMs ?? 0).toFixed(4)} ms`;
      $('#mHashTime').textContent = `${(r.hashTimeMs ?? 0).toFixed(4)} ms`;
      $('#mSigTime').textContent = r.signatureSkipped
        ? '0.0000 ms (Skipped via Early-Exit)'
        : `${(r.signatureTimeMs ?? 0).toFixed(4)} ms`;
      $('#mCcTime').textContent = `${(r.chaincodeTimeMs ?? r.dbLookupTimeMs ?? 0).toFixed(4)} ms`;

      $('#vReason').textContent = r.reason || '--';
      $('#vEarlyExit').textContent = r.earlyExitTriggered
        ? 'Triggered — signature validation bypassed, eliminating ECDSA overhead.'
        : 'Not triggered — hashes matched, signature verification executed.';
      $('#vSubmittedHash').textContent = r.submittedHash || 'N/A';
      $('#vStoredHash').textContent = r.storedHash || 'N/A';
    } catch (err) {
      alert('Verification error: ' + err.message);
    }
  }

  $('#verifyForm').addEventListener('submit', e => {
    e.preventDefault();
    executeVerification('/api/verify/optimized', 'Optimized Blockchain (Early-Exit)');
  });
  $('#btnRunUnoptimized').addEventListener('click', () =>
    executeVerification('/api/verify/unoptimized', 'Unoptimized Blockchain (Exhaustive Signature Validation)'));
  $('#btnRunTraditional').addEventListener('click', () =>
    executeVerification('/api/verify/traditional', 'Traditional Database Baseline'));

  // ---- Register Tab ----
  $('#btnFillSample').addEventListener('click', () => {
    const id = Math.floor(1000 + Math.random() * 9000);
    $('#r_credId').value = `PLMUN-CS-2026-${id}`;
    $('#r_studentId').value = `2023-PLMUN-${String(id + 5000).padStart(5, '0')}`;
    $('#r_studentName').value = 'Maria A. Santos';
    $('#r_degree').value = 'Bachelor of Science in Computer Science';
    $('#r_institution').value = 'Pamantasan ng Lungsod ng Muntinlupa';
    $('#r_year').value = '2026';
    $('#r_type').value = 'Diploma and Transcript of Records';
    $('#r_honors').value = 'Magna Cum Laude';
    $('#r_gpa').value = '1.35';
  });

  $('#registerForm').addEventListener('submit', async e => {
    e.preventDefault();
    const payload = {
      credential_id: $('#r_credId').value.trim(),
      student_id: $('#r_studentId').value.trim(),
      holder_name: $('#r_studentName').value.trim(),
      program: $('#r_degree').value.trim(),
      institution: $('#r_institution').value.trim(),
      year: parseInt($('#r_year').value, 10),
      credential_type: $('#r_type').value.trim(),
      honors: $('#r_honors').value.trim(),
      gpa: $('#r_gpa').value.trim(),
      issuer_id: $('#r_issuerId').value.trim(),
      issued_at: $('#r_issuedAt').value.trim()
    };

    try {
      const data = await api('/api/register', { method: 'POST', body: JSON.stringify(payload) });
      if (!data.success) return alert(data.error || 'Registration failed');

      const box = $('#registerSuccess');
      show(box);
      $('#regMessage').textContent = `Credential ${data.credentialId} successfully sealed into Ledger Block #${data.blockIndex}.`;
      $('#regHash').textContent = data.hash;
      $('#regSig').textContent = data.signature;
      $('#regBlock').textContent = `#${data.blockIndex}`;
      $('#regBlockHash').textContent = data.blockHash;

      await fetchStatus();
      await loadCredentialsList();
    } catch (err) {
      alert('Registration error: ' + err.message);
    }
  });

  // ---- Benchmark Tab ----
  $('#btnRunBenchmark').addEventListener('click', async () => {
    const btn = $('#btnRunBenchmark');
    const loading = $('#benchmarkLoading');
    const output = $('#benchmarkOutput');

    btn.disabled = true;
    btn.textContent = 'Running…';
    show(loading);
    hide(output);

    try {
      const data = await api('/api/benchmark', { method: 'POST', body: JSON.stringify({}) });
      if (!data.success) throw new Error(data.error || 'Benchmark failed');

      const bm = data.benchmark;
      hide(loading);
      show(output);

      // Correctness table
      const tbody = $('#bmCorrectness tbody');
      tbody.innerHTML = bm.algorithms.map(a => `
        <tr>
          <td><strong>${a.label}</strong></td>
          <td>${a.accuracyPct}</td>
          <td style="color: ${a.tamperDetectionPct === '100.00' ? 'var(--success)' : 'var(--text)'}; font-weight: 600;">${a.tamperDetectionPct}</td>
          <td style="color: ${a.forgedDetectionPct === '100.00' ? 'var(--success)' : 'var(--text)'}; font-weight: 600;">${a.forgedDetectionPct}</td>
          <td>${a.avgMs}</td>
          <td>${a.minMs} / ${a.maxMs}</td>
          <td>${a.validAvgMs}</td>
          <td>${a.tamperedAvgMs}</td>
        </tr>
      `).join('');

      // Early-exit metrics
      if (bm.earlyExit) {
        $('#eeUnoptAvg').textContent = bm.earlyExit.unoptimizedTamperedAvgMs + ' ms';
        $('#eeOptAvg').textContent = bm.earlyExit.optimizedTamperedAvgMs + ' ms';
        $('#eeSaved').textContent = bm.earlyExit.latencySavedMs + ' ms';
        $('#eeReduction').textContent = bm.earlyExit.percentReduction + '%';
        $('#eeOverhead').textContent = bm.earlyExit.signatureOverheadEliminatedPct + '%';
      }

      // Workload table
      const wtbody = $('#bmWorkloads tbody');
      wtbody.innerHTML = bm.workloads.map(w => `
        <tr>
          <td><span style="background: ${w.tier === 'Low' ? 'var(--accent)' : w.tier === 'Medium' ? 'var(--warning)' : 'var(--danger)'}; color: #fff; padding: 0.1rem 0.4rem; border-radius: 3px; font-size: 0.7rem;">${w.tier}</span></td>
          <td>${w.algorithm}</td>
          <td>${w.records}</td>
          <td>${w.requests}</td>
          <td>${w.elapsedMs}</td>
          <td style="color: var(--primary); font-weight: 600;">${w.throughput}</td>
          <td>${w.avgTimeMs}</td>
        </tr>
      `).join('');

    } catch (err) {
      hide(loading);
      alert('Benchmark error: ' + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Run Benchmark';
    }
  });

  // ---- Ledger Tab ----
  async function fetchLedger() {
    const container = $('#blocksContainer');
    container.innerHTML = '<p>Loading blocks…</p>';
    try {
      const data = await api('/api/ledger');
      container.innerHTML = '';

      [...data.chain].reverse().forEach(block => {
        const item = document.createElement('div');
        item.className = 'block-item';
        const dateStr = new Date(block.timestamp).toLocaleString();

        let txHtml = '';
        if (block.transactions && block.transactions.length > 0) {
          txHtml = block.transactions.map(tx => `
            <div style="font-size: 0.75rem; margin-top: 4px; padding: 4px 8px; background: #fff; border-radius: 4px; border: 1px solid var(--border);">
              <strong>ID:</strong> ${tx.credential_id} | <strong>Issuer:</strong> ${tx.issuer_id} | <strong>Hash:</strong> ${tx.hash.substring(0, 16)}…
            </div>
          `).join('');
        }

        item.innerHTML = `
          <div class="block-header">
            <span>Block #${block.index}</span>
            <span style="font-weight: normal; font-size: 0.75rem;">${dateStr}</span>
          </div>
          <div class="block-meta">
            <div><strong>Block Hash:</strong> <code>${block.hash}</code></div>
            <div><strong>Previous Hash:</strong> <code>${block.previous_hash}</code></div>
            <div><strong>Merkle Root:</strong> <code>${block.merkle_root}</code></div>
            <div><strong>Transactions:</strong> ${block.transactions.length}</div>
          </div>
          <div class="block-txs">
            <strong style="font-size: 0.75rem;">Transactions:</strong>
            ${txHtml}
          </div>
        `;
        container.appendChild(item);
      });
    } catch (err) {
      container.innerHTML = '<p style="color: var(--danger);">Failed to load ledger.</p>';
      console.error(err);
    }
  }

  $('#btnAuditLedger').addEventListener('click', async () => {
    try {
      const data = await api('/api/ledger/audit');
      const el = $('#auditAlert');
      show(el);
      if (data.isValid) {
        el.className = 'alert alert-success';
        el.textContent = `✓ Cryptographic Ledger Audit Successful: All ${data.totalBlocks} blocks are immutably linked with valid previous hashes and Merkle proofs. Zero tampering detected.`;
      } else {
        el.className = 'alert alert-danger';
        el.textContent = `✗ Ledger Tamper Detected: ${data.errors.join('; ')}`;
      }
    } catch (err) {
      alert('Audit error: ' + err.message);
    }
  });

  // ---- Boot ----
  fetchStatus();
  loadCredentialsList();
});
