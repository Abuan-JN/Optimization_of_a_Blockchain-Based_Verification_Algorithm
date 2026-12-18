document.addEventListener("DOMContentLoaded", () => {
  // Navigation Tabs
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanes = document.querySelectorAll(".tab-pane");

  tabButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      tabButtons.forEach(b => b.classList.remove("active"));
      tabPanes.forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      const targetPane = document.getElementById(btn.getAttribute("data-tab"));
      if (targetPane) targetPane.classList.add("active");

      if (btn.getAttribute("data-tab") === "tab-ledger") {
        fetchLedger();
      }
      if (btn.getAttribute("data-tab") === "tab-benchmark") {
        fetchAlgorithmEvaluation();
      }
    });
  });

  // State Management
  let registeredCredentialsList = [];
  let currentOriginalCred = null;

  // Initialize System Status
  async function fetchStatus() {
    try {
      const res = await fetch("/api/status");
      const data = await res.json();
      document.getElementById("sysState").textContent = data.status || "Online";
      document.getElementById("blockCount").textContent = data.blockchain.blocksCount;
      document.getElementById("credCount").textContent = data.blockchain.registeredCredentialsCount;
      document.getElementById("dbCount").textContent = data.database.storedDocumentsCount;

      const parityEl = document.getElementById("parityState");
      if (data.dataset && parityEl) {
        if (data.dataset.inSync) {
          parityEl.textContent = "In Sync";
          parityEl.style.color = "#86efac";
        } else {
          parityEl.textContent = `${data.dataset.difference > 0 ? "+" : ""}${data.dataset.difference} (Out of Sync)`;
          parityEl.style.color = "#fca5a5";
        }
      }
    } catch (err) {
      document.getElementById("sysState").textContent = "Offline / Connection Error";
    }
  }

  // Fetch registered credentials for presets
  async function loadCredentialsList() {
    try {
      const res = await fetch("/api/credentials");
      const data = await res.json();
      registeredCredentialsList = data.credentials || [];

      const vSelect = document.getElementById("verifySelectPreset");
      const bSelect = document.getElementById("baseSelect");

      vSelect.innerHTML = '<option value="">-- Select a registered credential --</option>';
      bSelect.innerHTML = '<option value="">-- Select a registered credential --</option>';

      registeredCredentialsList.forEach(c => {
        const opt1 = document.createElement("option");
        opt1.value = c.credentialId;
        opt1.textContent = `${c.credentialId} - ${c.studentName} (${c.degree})`;
        vSelect.appendChild(opt1);

        const opt2 = document.createElement("option");
        opt2.value = c.credentialId;
        opt2.textContent = `${c.credentialId} - ${c.studentName} (${c.degree})`;
        bSelect.appendChild(opt2);
      });

      // Default select the first item if available
      if (registeredCredentialsList.length > 0) {
        vSelect.value = registeredCredentialsList[0].credentialId;
        populateVerifyForm(registeredCredentialsList[0]);
        bSelect.value = registeredCredentialsList[0].credentialId;
      }
    } catch (err) {
      console.error("Failed to load credentials list:", err);
    }
  }

  let corruptSignatureFlag = false;

  function populateVerifyForm(cred) {
    currentOriginalCred = JSON.parse(JSON.stringify(cred));
    corruptSignatureFlag = false;
    document.getElementById("v_credId").value = cred.credentialId || "";
    document.getElementById("v_studentId").value = cred.studentId || "";
    document.getElementById("v_studentName").value = cred.studentName || "";
    document.getElementById("v_degree").value = cred.degree || "";
    document.getElementById("v_institution").value = cred.institution || "";
    document.getElementById("v_year").value = cred.graduationYear || "";
    document.getElementById("v_type").value = cred.credentialType || "";
    document.getElementById("v_honors").value = cred.honors || "";
    document.getElementById("v_gpa").value = cred.gpa || "";

    hideTamperNotice();
    document.getElementById("verifyResultContainer").style.display = "none";
  }

  function getVerifyFormData() {
    const data = {
      credentialId: document.getElementById("v_credId").value.trim(),
      studentId: document.getElementById("v_studentId").value.trim(),
      studentName: document.getElementById("v_studentName").value.trim(),
      degree: document.getElementById("v_degree").value.trim(),
      institution: document.getElementById("v_institution").value.trim(),
      graduationYear: parseInt(document.getElementById("v_year").value, 10),
      credentialType: document.getElementById("v_type").value.trim(),
      honors: document.getElementById("v_honors").value.trim(),
      gpa: document.getElementById("v_gpa").value.trim()
    };
    if (corruptSignatureFlag) {
      data._corruptSignature = true;
    }
    return data;
  }

  function showTamperNotice(msg) {
    const el = document.getElementById("tamperNotice");
    el.textContent = `[ATTACK VECTOR INJECTED]: ${msg}`;
    el.style.display = "block";
  }

  function hideTamperNotice() {
    const el = document.getElementById("tamperNotice");
    el.style.display = "none";
  }

  document.getElementById("verifySelectPreset").addEventListener("change", (e) => {
    const selected = registeredCredentialsList.find(c => c.credentialId === e.target.value);
    if (selected) {
      populateVerifyForm(selected);
    }
  });

  // Tamper Action Triggers
  document.getElementById("btnTamperGpa").addEventListener("click", () => {
    corruptSignatureFlag = false;
    document.getElementById("v_gpa").value = "1.00";
    document.getElementById("v_honors").value = "Summa Cum Laude";
    showTamperNotice("Altered GPA to 1.00 and elevated Academic Honors to Summa Cum Laude.");
  });

  document.getElementById("btnTamperDegree").addEventListener("click", () => {
    corruptSignatureFlag = false;
    const cur = document.getElementById("v_degree").value;
    const altered = cur.includes("Computer Science")
      ? "Bachelor of Science in Information Technology"
      : "Bachelor of Science in Computer Science";
    document.getElementById("v_degree").value = altered;
    showTamperNotice(`Manipulated Conferred Degree to "${altered}".`);
  });

  document.getElementById("btnTamperName").addEventListener("click", () => {
    corruptSignatureFlag = false;
    const cur = document.getElementById("v_studentName").value;
    document.getElementById("v_studentName").value = cur + " Jr.";
    showTamperNotice(`Modified Student Name String to "${cur} Jr.".`);
  });

  document.getElementById("btnTamperSignature").addEventListener("click", () => {
    if (currentOriginalCred) {
      document.getElementById("v_credId").value = currentOriginalCred.credentialId || "";
      document.getElementById("v_studentId").value = currentOriginalCred.studentId || "";
      document.getElementById("v_studentName").value = currentOriginalCred.studentName || "";
      document.getElementById("v_degree").value = currentOriginalCred.degree || "";
      document.getElementById("v_institution").value = currentOriginalCred.institution || "";
      document.getElementById("v_year").value = currentOriginalCred.graduationYear || "";
      document.getElementById("v_type").value = currentOriginalCred.credentialType || "";
      document.getElementById("v_honors").value = currentOriginalCred.honors || "";
      document.getElementById("v_gpa").value = currentOriginalCred.gpa || "";
    }
    corruptSignatureFlag = true;
    showTamperNotice("Injected Forged / Corrupted Digital Signature while keeping original credential attributes intact (Hashes will match, but Signature will fail).");
  });

  document.getElementById("btnRestoreOriginal").addEventListener("click", () => {
    corruptSignatureFlag = false;
    if (currentOriginalCred) {
      populateVerifyForm(currentOriginalCred);
    }
  });

  // Execute Verification Handler
  async function executeVerification(endpoint, algorithmLabel) {
    const payload = getVerifyFormData();
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      const r = data.result;

      const container = document.getElementById("verifyResultContainer");
      const banner = document.getElementById("vResultBanner");
      const statusEl = document.getElementById("vStatus");
      const algoEl = document.getElementById("vAlgorithmTag");

      container.style.display = "block";
      algoEl.textContent = `Algorithm: ${algorithmLabel}`;
      statusEl.textContent = r.status;

      // Status Styling
      banner.className = "result-header";
      if (r.status === "Verified") {
        banner.classList.add("status-verified");
      } else if (r.status === "Invalid/Tampered") {
        banner.classList.add("status-invalid");
      } else {
        banner.classList.add("status-warning");
      }

      document.getElementById("mTotalTime").textContent = `${r.totalTimeMs.toFixed(4)} ms`;
      document.getElementById("mHashTime").textContent = `${r.hashTimeMs.toFixed(4)} ms`;
      document.getElementById("mSigTime").textContent = r.signatureSkipped
        ? "0.000 ms (Skipped via Early-Exit)"
        : `${(r.signatureTimeMs || 0).toFixed(4)} ms`;
      document.getElementById("mCcTime").textContent = `${r.chaincodeTimeMs.toFixed(4)} ms`;

      document.getElementById("vReason").textContent = r.reason || "--";
      document.getElementById("vEarlyExit").textContent = r.earlyExitTriggered
        ? "Triggered: Signature Validation was bypassed to eliminate unnecessary computation."
        : "Not Triggered: Cryptographic hashes matched. Signature verification was executed.";

      document.getElementById("vSubmittedHash").textContent = r.submittedHash || "N/A";
      document.getElementById("vStoredHash").textContent = r.storedHash || "N/A";
    } catch (err) {
      alert("Error during verification: " + err.message);
    }
  }

  document.getElementById("verifyForm").addEventListener("submit", (e) => {
    e.preventDefault();
    executeVerification("/api/verify/optimized", "Optimized Blockchain (Early-Exit)");
  });

  document.getElementById("btnRunUnoptimized").addEventListener("click", () => {
    executeVerification("/api/verify/unoptimized", "Unoptimized Blockchain (Exhaustive Signature Validation)");
  });

  // Credential Registration Form Handler
  document.getElementById("btnFillSample").addEventListener("click", () => {
    const randomId = Math.floor(1000 + Math.random() * 9000);
    document.getElementById("r_credId").value = `PLMUN-CS-2026-${randomId}`;
    document.getElementById("r_studentId").value = `2022-PLMUN-${randomId}`;
    document.getElementById("r_studentName").value = "Angelo M. Santos";
    document.getElementById("r_degree").value = "Bachelor of Science in Computer Science";
    document.getElementById("r_institution").value = "Pamantasan ng Lungsod ng Muntinlupa";
    document.getElementById("r_year").value = 2026;
    document.getElementById("r_type").value = "Diploma and Transcript of Records";
    document.getElementById("r_honors").value = "Magna Cum Laude";
    document.getElementById("r_gpa").value = "1.40";
  });

  document.getElementById("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      credentialId: document.getElementById("r_credId").value.trim(),
      studentId: document.getElementById("r_studentId").value.trim(),
      studentName: document.getElementById("r_studentName").value.trim(),
      degree: document.getElementById("r_degree").value.trim(),
      institution: document.getElementById("r_institution").value.trim(),
      graduationYear: parseInt(document.getElementById("r_year").value, 10),
      credentialType: document.getElementById("r_type").value.trim(),
      honors: document.getElementById("r_honors").value.trim(),
      gpa: document.getElementById("r_gpa").value.trim()
    };

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Registration failed");
        return;
      }

      const alertBox = document.getElementById("registerSuccess");
      alertBox.style.display = "block";
      document.getElementById("regMessage").textContent = `Credential ${data.credentialId} successfully sealed into Blockchain Block #${data.blockIndex}.`;
      document.getElementById("regHash").textContent = data.hash;
      document.getElementById("regSig").textContent = data.signature;
      document.getElementById("regBlock").textContent = `#${data.blockIndex}`;
      document.getElementById("regBlockHash").textContent = data.blockHash;
      document.getElementById("regTimeH").textContent = data.timing.hashComputationTimeMs.toFixed(4);
      document.getElementById("regTimeS").textContent = data.timing.signatureGenerationTimeMs.toFixed(4);

      fetchStatus();
      loadCredentialsList();
    } catch (err) {
      alert("Error: " + err.message);
    }
  });

  // Traditional Baseline Comparison
  async function runComparison(tamper = false) {
    const credId = document.getElementById("baseSelect").value;
    const cred = registeredCredentialsList.find(c => c.credentialId === credId);
    if (!cred) {
      alert("Please select a credential first.");
      return;
    }

    const testCred = JSON.parse(JSON.stringify(cred));
    if (tamper) {
      testCred.gpa = "1.00";
      testCred.honors = "Summa Cum Laude";
    }

    try {
      const [resBc, resTrad] = await Promise.all([
        fetch("/api/verify/optimized", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(testCred)
        }).then(r => r.json()),
        fetch("/api/verify/traditional", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(testCred)
        }).then(r => r.json())
      ]);

      const compDiv = document.getElementById("compResults");
      compDiv.style.display = "block";

      // Blockchain Method
      const bc = resBc.result;
      document.getElementById("bcStatus").textContent = bc.status;
      document.getElementById("bcTotalTime").textContent = `${bc.totalTimeMs.toFixed(4)} ms`;
      document.getElementById("bcHashTime").textContent = `${bc.hashTimeMs.toFixed(4)} ms`;
      document.getElementById("bcSigTime").textContent = bc.signatureSkipped ? "0.000 ms (Skipped via Early-Exit)" : `${bc.signatureTimeMs.toFixed(4)} ms`;
      document.getElementById("bcCcTime").textContent = `${bc.chaincodeTimeMs.toFixed(4)} ms`;

      // Traditional Method
      const trad = resTrad.result;
      document.getElementById("tradStatus").textContent = trad.status;
      document.getElementById("tradTotalTime").textContent = `${trad.totalTimeMs.toFixed(4)} ms`;
      document.getElementById("tradDbTime").textContent = `${trad.dbLookupTimeMs.toFixed(4)} ms`;
      document.getElementById("tradCompTime").textContent = `${trad.comparisonTimeMs.toFixed(4)} ms`;
    } catch (err) {
      alert("Error running comparison: " + err.message);
    }
  }

  document.getElementById("btnRunComparison").addEventListener("click", () => runComparison(false));
  document.getElementById("btnTamperAndCompare").addEventListener("click", () => runComparison(true));

  // Automated Benchmark Runner for Chapter 4 Tables
  document.getElementById("btnRunBenchmark").addEventListener("click", async () => {
    const sampleSize = parseInt(document.getElementById("bmWorkload").value, 10);
    const loading = document.getElementById("benchmarkLoading");
    const output = document.getElementById("benchmarkOutput");

    loading.style.display = "block";
    output.style.display = "none";

    try {
      const res = await fetch("/api/benchmark/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sampleSize })
      });
      const data = await res.json();
      loading.style.display = "none";

      if (!res.ok) {
        alert(data.error || "Benchmark execution failed.");
        return;
      }

      const bm = data.benchmark;
      const perf = bm.performance;
      output.style.display = "block";

      document.querySelectorAll(".bmN").forEach(el => el.textContent = bm.sampleSize);

      // Table 4.1: Accuracy & TDR
      const tbAcc = document.getElementById("tbAccuracy");
      tbAcc.innerHTML = `
        <tr>
          <td><strong>Optimized Blockchain Algorithm</strong></td>
          <td>${bm.sampleSize}</td>
          <td>${bm.validCasesCount}</td>
          <td>${bm.tamperedCasesCount}</td>
          <td><strong>${perf.optimized.verificationAccuracyPercent}%</strong></td>
          <td><strong>${perf.optimized.tamperDetectionRatePercent}%</strong></td>
        </tr>
        <tr>
          <td>Traditional Database Baseline</td>
          <td>${bm.sampleSize}</td>
          <td>${bm.validCasesCount}</td>
          <td>${bm.tamperedCasesCount}</td>
          <td>${perf.traditionalBaseline.verificationAccuracyPercent}%</td>
          <td>${perf.traditionalBaseline.tamperDetectionRatePercent}%</td>
        </tr>
      `;

      // Table 4.2: Latency Breakdown
      const tbLat = document.getElementById("tbLatency");
      tbLat.innerHTML = `
        <tr>
          <td><strong>Optimized Blockchain (Overall)</strong></td>
          <td>${perf.optimized.breakdownMs.chaincodeLookup.mean.toFixed(4)} &plusmn; ${perf.optimized.breakdownMs.chaincodeLookup.stdDev.toFixed(4)}</td>
          <td>${perf.optimized.breakdownMs.hashComputation.mean.toFixed(4)} &plusmn; ${perf.optimized.breakdownMs.hashComputation.stdDev.toFixed(4)}</td>
          <td>${perf.optimized.breakdownMs.signatureValidation.mean.toFixed(4)} &plusmn; ${perf.optimized.breakdownMs.signatureValidation.stdDev.toFixed(4)}</td>
          <td><strong>${perf.optimized.overallTimeMs.mean.toFixed(4)} &plusmn; ${perf.optimized.overallTimeMs.stdDev.toFixed(4)}</strong></td>
        </tr>
        <tr>
          <td>Optimized Blockchain (Tampered Cases - Early-Exit)</td>
          <td>${perf.optimized.breakdownMs.chaincodeLookup.mean.toFixed(4)}</td>
          <td>${perf.optimized.breakdownMs.hashComputation.mean.toFixed(4)}</td>
          <td>0.0000 (Bypassed)</td>
          <td><strong>${perf.optimized.tamperedRecordsTimeMs.mean.toFixed(4)} &plusmn; ${perf.optimized.tamperedRecordsTimeMs.stdDev.toFixed(4)}</strong></td>
        </tr>
        <tr>
          <td>Unoptimized Blockchain (Exhaustive Checking)</td>
          <td>${perf.optimized.breakdownMs.chaincodeLookup.mean.toFixed(4)}</td>
          <td>${perf.optimized.breakdownMs.hashComputation.mean.toFixed(4)}</td>
          <td>${perf.optimized.breakdownMs.signatureValidation.mean.toFixed(4)}</td>
          <td>${perf.unoptimized.overallTimeMs.mean.toFixed(4)} &plusmn; ${perf.unoptimized.overallTimeMs.stdDev.toFixed(4)}</td>
        </tr>
        <tr>
          <td>Traditional Database Baseline</td>
          <td>${perf.traditionalBaseline.breakdownMs.dbLookup.mean.toFixed(4)} &plusmn; ${perf.traditionalBaseline.breakdownMs.dbLookup.stdDev.toFixed(4)}</td>
          <td>N/A</td>
          <td>N/A</td>
          <td>${perf.traditionalBaseline.overallTimeMs.mean.toFixed(4)} &plusmn; ${perf.traditionalBaseline.overallTimeMs.stdDev.toFixed(4)}</td>
        </tr>
      `;

      // Table 4.3: Early-Exit Gains
      const tbGains = document.getElementById("tbGains");
      tbGains.innerHTML = `
        <tr>
          <td>${perf.unoptimized.tamperedRecordsTimeMs.mean.toFixed(4)} ms</td>
          <td>${perf.optimized.tamperedRecordsTimeMs.mean.toFixed(4)} ms</td>
          <td><strong>${perf.optimizationGains.tamperedLatencyReductionMs.toFixed(4)} ms</strong></td>
          <td><strong>${perf.optimizationGains.tamperedLatencyReductionPercent}%</strong></td>
          <td>${perf.optimizationGains.earlyExitTriggeredCount} / ${bm.tamperedCasesCount} (100%)</td>
        </tr>
      `;

      // Table 4.4: Statistical t-Test
      const tbTest = document.getElementById("tbTTest");
      const stat1 = perf.statisticalTests.optimizedVsTraditional;
      const stat2 = perf.statisticalTests.optimizedVsUnoptimizedTampered;
      tbTest.innerHTML = `
        <tr>
          <td>Optimized Blockchain vs. Traditional Baseline</td>
          <td>${stat1.metric}</td>
          <td>${stat1.tStat}</td>
          <td>${stat1.df}</td>
          <td>${stat1.pValue}</td>
          <td>${stat1.significant ? "Statistically Significant (p < 0.05)" : "No Significant Difference"}</td>
        </tr>
        <tr>
          <td>Optimized vs. Unoptimized (Tampered Records)</td>
          <td>${stat2.metric}</td>
          <td>${stat2.tStat}</td>
          <td>${stat2.df}</td>
          <td>${stat2.pValue}</td>
          <td>${stat2.significant ? "Statistically Significant (p < 0.05)" : "No Significant Difference"}</td>
        </tr>
      `;
    } catch (err) {
      loading.style.display = "none";
      alert("Error: " + err.message);
    }
  });

  // Ledger Explorer Display
  async function fetchLedger() {
    const container = document.getElementById("blocksContainer");
    container.innerHTML = "<p>Loading blocks...</p>";
    try {
      const res = await fetch("/api/ledger");
      const data = await res.json();
      container.innerHTML = "";

      data.chain.slice().reverse().forEach(block => {
        const item = document.createElement("div");
        item.className = "block-item";
        const dateStr = new Date(block.timestamp).toLocaleString();

        let txHtml = "";
        if (block.transactions && block.transactions.length > 0) {
          txHtml = block.transactions.map(t => `
            <div style="font-size: 0.8rem; margin-top: 4px; padding: 4px 8px; background: #f8fafc; border-radius: 4px;">
              <strong>ID:</strong> ${t.credentialId} | <strong>Issuer:</strong> ${t.issuerIdentity} | <strong>Hash:</strong> ${t.hash.substring(0, 16)}...
            </div>
          `).join("");
        }

        item.innerHTML = `
          <div class="block-header">
            <span>Block #${block.index}</span>
            <span style="font-weight: normal; font-size: 0.8rem;">${dateStr}</span>
          </div>
          <div class="block-meta">
            <div><strong>Block Hash:</strong> <code>${block.hash}</code></div>
            <div><strong>Previous Hash:</strong> <code>${block.previousHash}</code></div>
            <div><strong>Merkle Root:</strong> <code>${block.merkleRoot}</code></div>
            <div><strong>Transactions Count:</strong> ${block.transactions.length}</div>
          </div>
          <div class="block-txs">
            <strong style="font-size: 0.8rem;">Transactions in Block:</strong>
            ${txHtml}
          </div>
        `;
        container.appendChild(item);
      });
    } catch (err) {
      container.innerHTML = "<p>Failed to load ledger.</p>";
    }
  }

  document.getElementById("btnAuditLedger").addEventListener("click", async () => {
    try {
      const res = await fetch("/api/ledger/audit");
      const data = await res.json();
      const el = document.getElementById("auditAlert");
      el.style.display = "block";
      if (data.isValid) {
        el.className = "alert alert-success";
        el.textContent = `Cryptographic Ledger Audit Successful: All ${data.totalBlocks} blocks are immutably linked with valid previous hashes and Merkle proofs. Zero tampering detected.`;
      } else {
        el.className = "alert alert-warning";
        el.textContent = `Ledger Tamper Detected: ${data.errors.join("; ")}`;
      }
    } catch (err) {
      alert("Error auditing ledger: " + err.message);
    }
  });

  // Section 4.5 Algorithm Evaluation Display (Tables 1 through 9)
  async function fetchAlgorithmEvaluation() {
    const loadingNotice = document.getElementById("evalLoadingNotice");
    if (loadingNotice) loadingNotice.style.display = "block";

    try {
      const res = await fetch("/api/evaluation");
      const data = await res.json();
      if (!data.success || !data.evaluation) {
        throw new Error(data.error || "Failed to load evaluation data");
      }
      const ev = data.evaluation;

      // Table 1: Credential Verification Test Cases
      const t1Body = document.querySelector("#table1_correctness tbody");
      if (t1Body && ev.correctness && ev.correctness.table1) {
        t1Body.innerHTML = ev.correctness.table1.map(row => `
          <tr>
            <td><strong>${row.testCase}</strong></td>
            <td>${row.condition}</td>
            <td><code>${row.expected}</code></td>
            <td><strong>${row.actual}</strong></td>
            <td><span class="badge" style="background-color: ${row.correct === "Yes" ? "var(--success)" : "var(--danger)"};">${row.correct}</span></td>
          </tr>
        `).join("");
      }

      // Table 2: Verification Accuracy
      const t2Body = document.querySelector("#table2_accuracy tbody");
      if (t2Body && ev.correctness && ev.correctness.table2) {
        t2Body.innerHTML = ev.correctness.table2.map(row => `
          <tr>
            <td><strong>${row.metric}</strong></td>
            <td>${row.formula}</td>
            <td style="color: var(--primary); font-weight: 700; font-size: 1rem;">${row.result}</td>
          </tr>
        `).join("");
      }

      // Table 3: Tamper-Detection Test Cases
      const t3Body = document.querySelector("#table3_tamper tbody");
      if (t3Body && ev.tamperDetection && ev.tamperDetection.table3) {
        t3Body.innerHTML = ev.tamperDetection.table3.map(row => `
          <tr>
            <td><strong>Case ${row.testCase}</strong></td>
            <td>${row.modifiedField}</td>
            <td><code>${row.expected}</code></td>
            <td><strong>${row.actual}</strong></td>
            <td><span class="badge" style="background-color: ${row.detected === "Yes" ? "var(--success)" : "var(--danger)"};">${row.detected}</span></td>
          </tr>
        `).join("");
      }

      // Table 4: Tamper-Detection Rate
      const t4Body = document.querySelector("#table4_tamper_rate tbody");
      if (t4Body && ev.tamperDetection && ev.tamperDetection.table4) {
        t4Body.innerHTML = ev.tamperDetection.table4.map(row => `
          <tr>
            <td><strong>${row.metric}</strong></td>
            <td>${row.formula}</td>
            <td style="color: var(--success); font-weight: 700; font-size: 1rem;">${row.result}</td>
          </tr>
        `).join("");
      }

      // Table 5: Verification Time Comparison
      const t5Body = document.querySelector("#table5_time tbody");
      if (t5Body && ev.timeEfficiency && ev.timeEfficiency.table5) {
        t5Body.innerHTML = ev.timeEfficiency.table5.map(row => `
          <tr>
            <td><strong>${row.method}</strong></td>
            <td>${row.runs}</td>
            <td>${row.minTime}</td>
            <td>${row.maxTime}</td>
            <td style="font-weight: 700; color: var(--primary);">${row.avgTime}</td>
            <td>${row.stdDev}</td>
          </tr>
        `).join("");
      }

      // Table 6: Space Efficiency Comparison
      const t6Body = document.querySelector("#table6_space tbody");
      if (t6Body && ev.spaceEfficiency && ev.spaceEfficiency.table6) {
        t6Body.innerHTML = ev.spaceEfficiency.table6.map(row => `
          <tr>
            <td><strong>${row.item}</strong></td>
            <td><code>${row.blockchain}</code></td>
            <td><code>${row.mongodb}</code></td>
          </tr>
        `).join("");
      }

      // Table 7: Blockchain Processing Measurements
      const t7Body = document.querySelector("#table7_overhead tbody");
      if (t7Body && ev.computationalOverhead && ev.computationalOverhead.table7) {
        t7Body.innerHTML = ev.computationalOverhead.table7.map(row => `
          <tr>
            <td><strong>${row.component}</strong></td>
            <td style="font-weight: 700; color: ${row.component === "Total verification time" ? "var(--primary)" : "inherit"};">${row.avgTime}</td>
            <td>${row.minTime}</td>
            <td>${row.maxTime}</td>
          </tr>
        `).join("");
      }

      // Table 8: Performance Under Different Workloads
      const t8Body = document.querySelector("#table8_workloads tbody");
      if (t8Body && ev.workloads && ev.workloads.table8) {
        t8Body.innerHTML = ev.workloads.table8.map(row => `
          <tr>
            <td><span class="badge" style="background-color: ${row.workload === "Low" ? "#0284c7" : (row.workload === "Medium" ? "#4f46e5" : "#7c3aed")};">${row.workload}</span></td>
            <td>${row.numCredentials}</td>
            <td>${row.numRequests}</td>
            <td style="font-weight: 700;">${row.avgVerificationTime}</td>
            <td style="color: var(--primary); font-weight: 600;">${row.throughput}</td>
            <td style="color: var(--success); font-weight: 700;">${row.detectionRate}</td>
          </tr>
        `).join("");
      }

      // Table 9: Comparison of Blockchain-Based and Traditional Verification Methods
      const t9Body = document.querySelector("#table9_baseline tbody");
      if (t9Body && ev.baselineComparison && ev.baselineComparison.table9) {
        t9Body.innerHTML = ev.baselineComparison.table9.map(row => `
          <tr>
            <td><strong>${row.criterion}</strong></td>
            <td>${row.blockchain}</td>
            <td>${row.traditional}</td>
            <td><strong style="color: ${row.betterMethod.includes("Blockchain") ? "var(--primary)" : "#475569"};">${row.betterMethod}</strong></td>
          </tr>
        `).join("");
      }
    } catch (err) {
      console.error("Failed to load algorithm evaluation matrix:", err);
    } finally {
      if (loadingNotice) loadingNotice.style.display = "none";
    }
  }

  // Early-Exit Optimization Evaluation Fetcher
  async function fetchEarlyExitEvaluation() {
    const loading = document.getElementById("earlyExitLoading");
    const output = document.getElementById("earlyExitOutput");
    if (loading) loading.style.display = "block";
    if (output) output.style.display = "none";

    try {
      const res = await fetch("/api/evaluation/early-exit");
      const data = await res.json();
      if (!data.success || !data.earlyExit) {
        throw new Error(data.error || "Failed to load early-exit evaluation data");
      }
      const ee = data.earlyExit;

      // Summary metrics
      document.getElementById("eeRate").textContent = ee.earlyExitRatePercent.toFixed(2) + "%";
      document.getElementById("eeLatencySaved").textContent = ee.performance.tamperedRecords.latencySavedMs + " ms";
      document.getElementById("eePercentReduction").textContent = ee.performance.tamperedRecords.percentReduction + "%";
      document.getElementById("eeLatencyVsTrad").textContent = ee.performance.tamperedRecords.latencySavedVsTraditionalMs + " ms";
      document.getElementById("eePercentVsTrad").textContent = ee.performance.tamperedRecords.percentReductionVsTraditional + "%";
      document.getElementById("eeSignatureEliminated").textContent = ee.performance.signatureOverhead.percentSignatureOverheadEliminated + "%";
      document.getElementById("eeSampleSize").textContent = ee.sampleSize;

      // Early-Exit Results Table (9 columns now)
      const tb = document.getElementById("eeTableBody");
      tb.innerHTML = ee.table.rows.map(row => `
        <tr>
          <td>${row[0]}</td>
          <td>${row[1]}</td>
          <td>${row[2]}</td>
          <td>${row[3]}</td>
          <td>${row[4]}</td>
          <td>${row[5]}</td>
          <td>${row[6]}</td>
          <td>${row[7]}</td>
          <td>${row[8]}</td>
        </tr>
      `).join("");

      // Performance Summary (6 columns now)
      const summary = document.getElementById("eeSummaryBody");
      const perf = ee.performance;
      summary.innerHTML = `
        <tr>
          <td>Tampered Records</td>
          <td>${perf.tamperedRecords.optimizedAvgMs}</td>
          <td>${perf.tamperedRecords.unoptimizedAvgMs}</td>
          <td>${perf.tamperedRecords.traditionalAvgMs}</td>
          <td><strong style="color: var(--success);">-${perf.tamperedRecords.latencySavedMs}</strong></td>
          <td><strong style="color: var(--warning);">-${perf.tamperedRecords.latencySavedVsTraditionalMs}</strong></td>
        </tr>
        <tr>
          <td>Valid Records</td>
          <td>${perf.validRecords.optimizedAvgMs}</td>
          <td>${perf.validRecords.unoptimizedAvgMs}</td>
          <td>${perf.validRecords.traditionalAvgMs}</td>
          <td>-</td>
          <td>-</td>
        </tr>
      `;

      if (loading) loading.style.display = "none";
      if (output) output.style.display = "block";
    } catch (err) {
      console.error("Failed to load early-exit evaluation:", err);
      if (loading) loading.style.display = "none";
      alert("Error loading early-exit evaluation: " + err.message);
    }
  }

  const btnRefreshEval = document.getElementById("btnRefreshEvaluation");
  if (btnRefreshEval) {
    btnRefreshEval.addEventListener("click", () => {
      fetchAlgorithmEvaluation();
    });
  }

  const btnRunEarlyExit = document.getElementById("btnRunEarlyExit");
  if (btnRunEarlyExit) {
    btnRunEarlyExit.addEventListener("click", () => {
      fetchEarlyExitEvaluation();
    });
  }

  // Evaluation Sub-Tabs Navigation (Table-Aligned Views)
  const evalTabButtons = document.querySelectorAll(".eval-tab-btn");
  const evalSections = document.querySelectorAll(".eval-section");

  evalTabButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      evalTabButtons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      const target = btn.getAttribute("data-eval-target");

      if (target === "all") {
        // Show all standard evaluation sections (4.5.1 through 4.5.7)
        evalSections.forEach(sec => {
          if (sec.id === "sec-simulator" || sec.id === "sec-early-exit") {
            sec.style.display = "none";
          } else {
            sec.style.display = "block";
          }
        });
      } else if (target === "simulator") {
        // Show only the simulator section
        evalSections.forEach(sec => {
          sec.style.display = (sec.id === "sec-simulator") ? "block" : "none";
        });
      } else if (target === "early-exit") {
        // Show only the early-exit section
        evalSections.forEach(sec => {
          sec.style.display = (sec.id === "sec-early-exit") ? "block" : "none";
        });
      } else {
        // Show only the selected section
        const targetId = `sec-${target}`;
        evalSections.forEach(sec => {
          sec.style.display = (sec.id === targetId) ? "block" : "none";
        });
      }
    });
  });

  // Initial Boot
  fetchStatus();
  loadCredentialsList();
  fetchAlgorithmEvaluation();
});
