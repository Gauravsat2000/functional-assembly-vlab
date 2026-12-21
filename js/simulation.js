/* Interactive Animated Simulation for Functional Assembly & Tolerance Verification */
(function () {
  const modeEl = document.getElementById("mode");
  const presetEl = document.getElementById("preset");
  const torqueEl = document.getElementById("torque");
  const clearanceEl = document.getElementById("clearance");
  const offsetEl = document.getElementById("offset");
  const loadEl = document.getElementById("load");
  const speedEl = document.getElementById("speed");

  const torqueValEl = document.getElementById("torque-val");
  const clearanceValEl = document.getElementById("clearance-val");
  const offsetValEl = document.getElementById("offset-val");
  const loadValEl = document.getElementById("load-val");

  const initBtn = document.getElementById("init-btn");
  const randBtn = document.getElementById("rand-btn");
  const playBtn = document.getElementById("play-btn");
  const prevBtn = document.getElementById("prev-btn");
  const nextBtn = document.getElementById("next-btn");
  const resetBtn = document.getElementById("reset-btn");
  const runAllBtn = document.getElementById("runall-btn");
  const viewBtn = document.getElementById("view");
  const labEl = document.getElementById("lab");

  const statusEl = document.getElementById("status");
  const stageEl = document.getElementById("stage");
  const counterEl = document.getElementById("counter");
  const progressEl = document.getElementById("progress");
  const explainEl = document.getElementById("explain");
  const visualEl = document.getElementById("visual");
  const inspectEl = document.getElementById("inspect");
  const mFastenersEl = document.getElementById("m-fasteners");
  const mTirEl = document.getElementById("m-tir");
  const mChecksEl = document.getElementById("m-checks");
  const resultEl = document.getElementById("result");
  const historyEl = document.getElementById("history");

  let steps = [];
  let currentStep = 0;
  let timer = null;

  const PRESETS = {
    nominal: { torque: 45, clearance: 18, offset: 8, load: 120 },
    undertorque: { torque: 22, clearance: 20, offset: 28, load: 140 },
    oversize: { torque: 44, clearance: 52, offset: 12, load: 160 },
    borderline: { torque: 41, clearance: 33, offset: 14, load: 150 }
  };

  function readParams() {
    const torque = Number(torqueEl.value);
    const clearance = Number(clearanceEl.value); // micrometers
    const offset = Number(offsetEl.value) / 1000; // mm
    const load = Number(loadEl.value);

    // Derived engineering metrics
    const tir = +(2 * offset + (torque < 38 ? 0.012 : 0.004)).toFixed(3);
    const tauKey = +((2 * load * 1000) / (30 * 8 * 40)).toFixed(1); // MPa
    const backlash = +((clearance / 1000) * 1.8 + (tauKey > 60 ? 0.06 : 0)).toFixed(3);

    const torquePass = torque >= 40 && torque <= 50;
    const keyFitPass = tauKey <= 60 && backlash <= 0.065;
    const funcPass = keyFitPass && torquePass;
    const alignPass = tir <= 0.030 && offset <= 0.015;
    const borePass = clearance >= 6 && clearance <= 35;
    const inspectPass = borePass && torquePass;

    return {
      torque,
      clearance,
      offset,
      load,
      tir,
      tauKey,
      backlash,
      torquePass,
      keyFitPass,
      funcPass,
      alignPass,
      borePass,
      inspectPass,
      allPass: funcPass && alignPass && inspectPass
    };
  }

  function updateReadouts() {
    torqueValEl.textContent = `${torqueEl.value} N·m`;
    clearanceValEl.textContent = `${clearanceEl.value} μm`;
    offsetValEl.textContent = `${(Number(offsetEl.value) / 1000).toFixed(3)} mm`;
    loadValEl.textContent = `${loadEl.value} N·m`;
  }

  function buildSteps() {
    const p = readParams();
    const mode = modeEl.value;
    const list = [];

    // Helper for step state
    const baseState = {
      dowel: "staged",
      key: "staged",
      bolt: "staged",
      screw: "staged",
      dti: false,
      torqueTest: false,
      gauge: false,
      activePart: "",
      fasteners: 0,
      tirText: "-- mm",
      checks: 0,
      final: false
    };

    function addStep(stage, explain, patch) {
      list.push(Object.assign({}, baseState, patch, { stage, explain }));
    }

    if (mode === "all" || mode === "assembly") {
      addStep(
        "Stage 1.0: Assembly Staging Bench",
        "All components are staged: Base Plate (Datum A), Bearing Housing, Drive Shaft, Hub/Flange, 2 Dowel Pins, Parallel Key, Hex Bolts, and Cap Screws.",
        { activePart: "base", fasteners: 0 }
      );
      addStep(
        "Stage 1.1: Seating Dowel Pins (Datum Alignment)",
        "Hardened Dowel Pins (h6) are pressed into reamed H7 holes first to lock the Bearing Housing onto Base Plate Datum A before clamping.",
        { dowel: "active", activePart: "dowel", fasteners: 1 }
      );
      addStep(
        "Stage 1.2: Inserting Parallel Key (Torque Element)",
        "DIN 6885 Parallel Key (8 × 7 × 40 mm) is seated into the Drive Shaft keyway, and the Hub/Flange is slid over the shaft.",
        { dowel: "seated", key: "active", activePart: "key", fasteners: 2 }
      );
      addStep(
        "Stage 1.3: Tightening Hex Bolts & Nuts (Structural Clamping)",
        `Hex Bolts pass through clearance holes and are tightened with nuts in a cross-pattern to ${p.torque} N·m (Target: 40–50 N·m).`,
        {
          dowel: "seated",
          key: "seated",
          bolt: p.torquePass ? "active" : "fail",
          activePart: "bolt",
          fasteners: 3
        }
      );
      addStep(
        "Stage 1.4: Fastening Cap Screws (Retainer Cover)",
        `Socket-head Cap Screws thread into tapped housing bores to ${p.torque} N·m, securing the shaft end-retainer plate.`,
        {
          dowel: "seated",
          key: "seated",
          bolt: p.torquePass ? "seated" : "fail",
          screw: p.torquePass ? "active" : "fail",
          activePart: "screw",
          fasteners: 4
        }
      );
    }

    if (mode === "all" || mode === "functional") {
      addStep(
        "Stage 2.1: Functional Testing — Torque & Backlash",
        `Applying rated load T_load = ${p.load} N·m to Drive Shaft. Key shear stress τ = ${p.tauKey} MPa (limit ≤ 60 MPa); rotational backlash = ${p.backlash}° (limit ≤ 0.065°).`,
        {
          dowel: "seated",
          key: p.funcPass ? "pass" : "fail",
          bolt: p.torquePass ? "seated" : "fail",
          screw: p.torquePass ? "seated" : "fail",
          torqueTest: true,
          activePart: "shaft",
          fasteners: 4,
          checks: p.funcPass ? 1 : 0
        }
      );
    }

    if (mode === "all" || mode === "alignment") {
      addStep(
        "Stage 3.1: Alignment Verification — Dial Indicator Sweep",
        `Rotating shaft 360° under Dial Test Indicator (DTI). Axis radial offset = ${p.offset.toFixed(3)} mm; measured Total Indicator Reading TIR = ${p.tir.toFixed(3)} mm (limit ≤ 0.030 mm).`,
        {
          dowel: p.alignPass ? "pass" : "fail",
          key: p.funcPass ? "pass" : "seated",
          bolt: p.torquePass ? "seated" : "fail",
          screw: p.torquePass ? "seated" : "fail",
          dti: true,
          activePart: "dti",
          fasteners: 4,
          tirText: `${p.tir.toFixed(3)} mm`,
          checks: (p.funcPass ? 1 : 0) + (p.alignPass ? 1 : 0)
        }
      );
    }

    if (mode === "all" || mode === "inspection") {
      addStep(
        "Stage 4.1: Assembly Quality Inspection — Go / No-Go & Audit",
        `Checking Hub Bore clearance (${p.clearance} μm, H7/g6 limit 6–35 μm) with Go/No-Go plug gauge and auditing fastener torque (${p.torque} N·m).`,
        {
          dowel: p.alignPass ? "pass" : "fail",
          key: p.funcPass ? "pass" : "fail",
          bolt: p.torquePass ? "pass" : "fail",
          screw: p.torquePass ? "pass" : "fail",
          gauge: true,
          activePart: "gauge",
          fasteners: 4,
          tirText: `${p.tir.toFixed(3)} mm`,
          checks: (p.funcPass ? 1 : 0) + (p.alignPass ? 1 : 0) + (p.inspectPass ? 1 : 0),
          final: true
        }
      );
    }

    if (mode !== "all" && list.length > 0) {
      list[list.length - 1].final = true;
    }

    return list;
  }

  function colorFor(state) {
    if (state === "active") return { fill: "#ffd994", stroke: "#d97706" };
    if (state === "pass") return { fill: "#d5f1db", stroke: "#27864b" };
    if (state === "fail") return { fill: "#fde2e2", stroke: "#c53030" };
    if (state === "seated") return { fill: "#dcecf8", stroke: "#315775" };
    return { fill: "#eef4f9", stroke: "#77a7c7" }; // staged
  }

  function renderSVG(step, p) {
    const dowelC = colorFor(step.dowel);
    const keyC = colorFor(step.key);
    const boltC = colorFor(step.bolt);
    const screwC = colorFor(step.screw);

    const dowelY = step.dowel === "staged" ? 168 : 206;
    const keyY = step.key === "staged" ? 96 : 152;
    const boltY = step.bolt === "staged" ? 72 : 122;
    const screwY = step.screw === "staged" ? 86 : 136;

    const dialAngle = Math.min(45, Math.max(-45, (p.tir / 0.04) * 32));
    const offsetPx = Math.round(p.offset * 220);

    return `
      <svg class="svg-stage" viewBox="0 0 760 340" aria-label="Interactive mechanical assembly and tolerance verification diagram">
        <defs>
          <marker id="arrowBlue" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L7,3 z" fill="#2589b9"/>
          </marker>
          <marker id="arrowOrange" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L7,3 z" fill="#d97706"/>
          </marker>
        </defs>

        <!-- Background Bench Grid -->
        <rect x="8" y="8" width="744" height="324" rx="8" fill="#ffffff" stroke="#e2ebf2"/>
        <text x="24" y="30" font-size="13" font-weight="700" fill="#315775">Interactive Workbench (Click any part to inspect)</text>

        <!-- Base Plate (Datum A) -->
        <g class="part-clickable" data-part="base">
          <rect x="36" y="252" width="688" height="44" rx="4" fill="#dcecf8" stroke="#315775" stroke-width="2"/>
          <text x="380" y="279" text-anchor="middle" font-size="14" font-weight="700" fill="#235779">Base Plate / Machine Bed (Datum A)</text>
        </g>

        <!-- Bearing Housing -->
        <g class="part-clickable" data-part="housing">
          <rect x="70" y="138" width="185" height="114" rx="5" fill="#edf4fa" stroke="#315775" stroke-width="2"/>
          <text x="156" y="158" text-anchor="middle" font-size="13" font-weight="700" fill="#235779">Bearing Housing</text>
        </g>

        <!-- Drive Shaft -->
        <g class="part-clickable" data-part="shaft" transform="translate(0, ${offsetPx})">
          <rect x="210" y="162" width="335" height="34" rx="2" fill="#e6eef5" stroke="#235779" stroke-width="2"/>
          <text x="302" y="184" text-anchor="middle" font-size="13" font-weight="700" fill="#235779">Drive Shaft (Ø30 g6)</text>
          ${step.torqueTest ? `
            <path d="M265,146 A24,24 0 0,1 305,146" fill="none" stroke="#d97706" stroke-width="3" marker-end="url(#arrowOrange)"/>
            <text x="285" y="138" text-anchor="middle" font-size="12" font-weight="700" fill="#d97706">T = ${p.load} N·m</text>
          ` : ""}
        </g>

        <!-- Hub / Flange -->
        <g class="part-clickable" data-part="hub" transform="translate(0, ${offsetPx})">
          <rect x="385" y="132" width="108" height="94" rx="4" fill="#f5f6f7" stroke="#315775" stroke-width="2"/>
          <text x="439" y="216" text-anchor="middle" font-size="12" font-weight="700" fill="#315779">Hub (Ø30 H7)</text>
        </g>

        <!-- Dowel Pin -->
        <g class="part-clickable ${step.dowel === "active" ? "anim-insert-v" : ""}" data-part="dowel">
          <rect x="96" y="${dowelY}" width="16" height="58" rx="3" fill="${dowelC.fill}" stroke="${dowelC.stroke}" stroke-width="2.5"/>
          <text x="104" y="${dowelY - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="${dowelC.stroke}">Dowel Pin</text>
        </g>

        <!-- Parallel Key -->
        <g class="part-clickable ${step.key === "active" ? "anim-insert-v" : ""}" data-part="key" transform="translate(0, ${offsetPx})">
          <rect x="404" y="${keyY - 20}" width="70" height="38" fill="transparent"/>
          <rect x="412" y="${keyY}" width="54" height="14" rx="2" fill="${keyC.fill}" stroke="${keyC.stroke}" stroke-width="2.5"/>
          <text x="439" y="${keyY - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="${keyC.stroke}">Parallel Key</text>
        </g>

        <!-- Hex Bolt + Nut -->
        <g class="part-clickable ${step.bolt === "active" ? "anim-insert-v" : ""}" data-part="bolt">
          <rect x="200" y="${boltY}" width="16" height="140" rx="2" fill="${boltC.fill}" stroke="${boltC.stroke}" stroke-width="2.2"/>
          <rect x="192" y="${boltY - 10}" width="32" height="12" rx="2" fill="${boltC.stroke}"/>
          <rect x="193" y="${boltY + 132}" width="30" height="10" rx="2" fill="${boltC.stroke}"/>
          <text x="208" y="${boltY - 16}" text-anchor="middle" font-size="12" font-weight="700" fill="${boltC.stroke}">Hex Bolt (${p.torque} N·m)</text>
        </g>

        <!-- Cap Screw -->
        <g class="part-clickable ${step.screw === "active" ? "anim-insert-v" : ""}" data-part="screw">
          <rect x="572" y="182" width="108" height="70" rx="4" fill="#edf4fa" stroke="#315775" stroke-width="2"/>
          <text x="626" y="244" text-anchor="middle" font-size="12" font-weight="700" fill="#235779">End Retainer</text>
          <rect x="618" y="${screwY}" width="14" height="92" rx="2" fill="${screwC.fill}" stroke="${screwC.stroke}" stroke-width="2.2"/>
          <rect x="612" y="${screwY - 9}" width="26" height="10" rx="2" fill="${screwC.stroke}"/>
          <text x="625" y="${screwY - 16}" text-anchor="middle" font-size="12" font-weight="700" fill="${screwC.stroke}">Cap Screw</text>
        </g>

        <!-- Dial Test Indicator (Alignment Verification) -->
        ${step.dti ? `
          <g class="part-clickable" data-part="dti">
            <circle cx="575" cy="95" r="34" fill="#fff" stroke="${p.alignPass ? "#27864b" : "#c53030"}" stroke-width="3"/>
            <line x1="575" y1="129" x2="515" y2="${162 + offsetPx}" stroke="#315775" stroke-width="2.5"/>
            <circle cx="515" cy="${162 + offsetPx}" r="4" fill="#d97706"/>
            <line x1="575" y1="95" x2="575" y2="67" stroke="${p.alignPass ? "#27864b" : "#c53030"}" stroke-width="2.5" transform="rotate(${dialAngle} 575 95)"/>
            <text x="575" y="48" text-anchor="middle" font-size="12" font-weight="700" fill="${p.alignPass ? "#27864b" : "#c53030"}">DTI TIR: ${p.tir.toFixed(3)} mm</text>
          </g>
        ` : ""}

        <!-- Go / No-Go Plug Gauge (Quality Inspection) -->
        ${step.gauge ? `
          <g class="part-clickable anim-insert-h" data-part="gauge">
            <rect x="650" y="64" width="76" height="36" rx="6" fill="${p.inspectPass ? "#d5f1db" : "#fde2e2"}" stroke="${p.inspectPass ? "#27864b" : "#c53030"}" stroke-width="2.5"/>
            <text x="688" y="86" text-anchor="middle" font-size="12" font-weight="700" fill="${p.inspectPass ? "#23653a" : "#a11"}">GO / NO-GO</text>
            <text x="688" y="54" text-anchor="middle" font-size="12" font-weight="700" fill="${p.inspectPass ? "#23653a" : "#a11"}">${p.inspectPass ? "PASS" : "REJECT"}</text>
          </g>
        ` : ""}
      </svg>
    `;
  }

  function partDetails(partKey, p) {
    const map = {
      base: "Base Plate (Datum A) • Cast Iron GG-25 • Flatness tolerance ≤ 0.020 mm",
      housing: "Bearing Housing • Steel C45 • Reamed dowel bores Ø10 H7 • Coaxiality target ≤ 0.025 mm",
      dowel: "Dowel Pin • Hardened 60 HRC, Ø10 m6 • Interference/transition locating fit in H7 bore",
      key: `Parallel Key • DIN 6885 (8×7×40 mm) • Shear stress τ = ${p.tauKey} MPa (Allowable 60 MPa)`,
      bolt: `Hex Bolt M10 × 65 (Grade 8.8) • Applied Torque = ${p.torque} N·m (Target 40–50 N·m)`,
      screw: `Socket Cap Screw M8 × 45 (Grade 10.9) • Applied Torque = ${p.torque} N·m`,
      shaft: `Drive Shaft • Ø30 g6 • Radial Offset = ${p.offset.toFixed(3)} mm • Load = ${p.load} N·m`,
      hub: `Hub / Flange • Bore Ø30 H7 • Clearance = ${p.clearance} μm (H7/g6 limit: 6–35 μm)`,
      dti: `Dial Test Indicator (0.001 mm resolution) • Measured TIR = ${p.tir.toFixed(3)} mm (Limit ≤ 0.030 mm)`,
      gauge: `Go/No-Go Bore Gauge & Torque Audit • Bore ${p.clearance} μm (${p.inspectPass ? "PASS" : "FAIL"})`
    };
    return map[partKey] || "Click any component in the diagram to inspect its fit and tolerance.";
  }

  function renderStep() {
    const p = readParams();
    const step = steps[currentStep];
    if (!step) return;

    stageEl.textContent = step.stage;
    counterEl.textContent = `${currentStep + 1} / ${steps.length}`;
    progressEl.max = steps.length;
    progressEl.value = currentStep + 1;
    explainEl.innerHTML = step.explain;

    visualEl.innerHTML = renderSVG(step, p);

    // Attach click handlers to SVG parts
    visualEl.querySelectorAll(".part-clickable").forEach((el) => {
      el.addEventListener("click", () => {
        inspectEl.textContent = "Inspector: " + partDetails(el.dataset.part, p);
      });
    });

    if (step.activePart) {
      inspectEl.textContent = "Inspector: " + partDetails(step.activePart, p);
    }

    mFastenersEl.textContent = `${step.fasteners} / 4`;
    mTirEl.textContent = step.tirText;
    mChecksEl.textContent = `${step.checks} / 3`;

    // History log
    historyEl.innerHTML = "";
    steps.forEach((s, idx) => {
      const li = document.createElement("li");
      li.textContent = s.stage;
      if (idx === currentStep) li.className = "active-step";
      historyEl.appendChild(li);
    });

    // Buttons state
    prevBtn.disabled = currentStep === 0;
    nextBtn.disabled = currentStep === steps.length - 1;

    // Final result box
    if (step.final) {
      const pass = p.allPass;
      resultEl.className = `final show ${pass ? "pass" : "fail"}`;
      resultEl.innerHTML = `
        <h4>${pass ? "&#10003; Assembly &amp; Tolerance Verification PASSED" : "&#10007; Assembly &amp; Tolerance Verification FAILED"}</h4>
        <p>${pass ? "All mechanical fasteners, functional load tests, alignment TIR, and Go/No-Go gauge checks are within specification." : "One or more parameters exceeded tolerance limits. Inspect the failing rows below and adjust parameters."}</p>
        <table>
          <thead>
            <tr>
              <th>Verification Stage</th>
              <th>Measured Value</th>
              <th>Specification</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Fastener Torque (Bolts &amp; Screws)</td>
              <td>${p.torque} N&middot;m</td>
              <td>40 – 50 N&middot;m</td>
              <td><strong>${p.torquePass ? "PASS" : "FAIL"}</strong></td>
            </tr>
            <tr>
              <td>Functional Test (Key Shear / Backlash)</td>
              <td>${p.tauKey} MPa / ${p.backlash}&deg;</td>
              <td>&le; 60 MPa / &le; 0.065&deg;</td>
              <td><strong>${p.keyFitPass ? "PASS" : "FAIL"}</strong></td>
            </tr>
            <tr>
              <td>Alignment Verification (Dial TIR)</td>
              <td>${p.tir.toFixed(3)} mm</td>
              <td>&le; 0.030 mm</td>
              <td><strong>${p.alignPass ? "PASS" : "FAIL"}</strong></td>
            </tr>
            <tr>
              <td>Quality Inspection (Go/No-Go Bore Fit)</td>
              <td>${p.clearance} &mu;m</td>
              <td>6 – 35 &mu;m (H7/g6)</td>
              <td><strong>${p.borePass ? "PASS" : "FAIL"}</strong></td>
            </tr>
          </tbody>
        </table>
      `;
    } else {
      resultEl.className = "final";
      resultEl.innerHTML = "";
    }

    statusEl.textContent = `${step.stage.split(":")[0]} · Torque ${p.torque} N·m · TIR ${p.tir.toFixed(3)} mm`;
  }

  function stopPlay() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    playBtn.innerHTML = "&#9654; Play";
  }

  function initSimulation() {
    stopPlay();
    updateReadouts();
    steps = buildSteps();
    currentStep = 0;
    renderStep();
  }

  // Event Listeners
  [torqueEl, clearanceEl, offsetEl, loadEl].forEach((el) => {
    el.addEventListener("input", () => {
      updateReadouts();
      steps = buildSteps();
      if (currentStep >= steps.length) currentStep = steps.length - 1;
      renderStep();
    });
  });

  modeEl.addEventListener("change", initSimulation);

  presetEl.addEventListener("change", () => {
    const cfg = PRESETS[presetEl.value];
    if (!cfg) return;
    torqueEl.value = cfg.torque;
    clearanceEl.value = cfg.clearance;
    offsetEl.value = cfg.offset;
    loadEl.value = cfg.load;
    initSimulation();
  });

  initBtn.addEventListener("click", initSimulation);

  randBtn.addEventListener("click", () => {
    torqueEl.value = Math.floor(25 + Math.random() * 35);
    clearanceEl.value = Math.floor(8 + Math.random() * 42);
    offsetEl.value = Math.floor(2 + Math.random() * 28);
    loadEl.value = Math.floor(6 + Math.random() * 14) * 10;
    initSimulation();
  });

  prevBtn.addEventListener("click", () => {
    stopPlay();
    if (currentStep > 0) {
      currentStep--;
      renderStep();
    }
  });

  nextBtn.addEventListener("click", () => {
    stopPlay();
    if (currentStep < steps.length - 1) {
      currentStep++;
      renderStep();
    }
  });

  resetBtn.addEventListener("click", () => {
    stopPlay();
    currentStep = 0;
    renderStep();
  });

  runAllBtn.addEventListener("click", () => {
    stopPlay();
    currentStep = steps.length - 1;
    renderStep();
  });

  playBtn.addEventListener("click", () => {
    if (timer) {
      stopPlay();
      return;
    }
    if (currentStep >= steps.length - 1) {
      currentStep = 0;
      renderStep();
    }
    playBtn.innerHTML = "&#10074;&#10074; Pause";
    timer = setInterval(() => {
      if (currentStep < steps.length - 1) {
        currentStep++;
        renderStep();
      } else {
        stopPlay();
      }
    }, Number(speedEl.value));
  });

  viewBtn.addEventListener("click", () => {
    labEl.classList.toggle("expanded");
    viewBtn.textContent = labEl.classList.contains("expanded") ? "✕ Exit full screen" : "⛶ Full screen";
  });

  initSimulation();
})();
