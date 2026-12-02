/**
 * LANGUAGE LAB: THE CLOSURE OBSERVATORY
 * Main Application Orchestrator & UI Controller
 * Manages routing, state synchronization, automata operations, simulations, and interactive studios.
 */

(function (window) {
  'use strict';

  const App = {
    currentView: 'home',
    currentResultDFA: null,
    heroVisualizer: null,
    studioVisualizer: null,
    quizEngine: null,
    pumpingConfig: { n: 3, i: 1 },

    init() {
      this.initRouting();
      this.initDashboard();
      this.initHeroDemo();
      this.initStudio();
      this.initQuiz();
      this.initPumpingVisualizer();
      this.loadRLPreset('preset1');
      this.loadCFGPreset('cfg2');
      this.updateStatsUI();

      // Listen for storage events
      window.addEventListener('langlab:stats-updated', () => this.updateStatsUI());
      window.addEventListener('langlab:activity-updated', () => this.renderActivityFeed());
    },

    /* ========================================================
       1. ROUTING & NAVIGATION
       ======================================================== */
    initRouting() {
      // Handle navigation clicks
      document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', e => {
          const view = link.getAttribute('data-view');
          if (view) {
            this.navigateTo(view);
            // Close mobile menu if open
            const menu = document.getElementById('nav-menu');
            if (menu) menu.classList.remove('open');
          }
        });
      });

      // Mobile menu toggle
      const mobileToggle = document.getElementById('mobile-nav-toggle');
      const navMenu = document.getElementById('nav-menu');
      if (mobileToggle && navMenu) {
        mobileToggle.addEventListener('click', () => {
          navMenu.classList.toggle('open');
        });
      }

      // Handle browser back/forward or hash changes
      window.addEventListener('hashchange', () => {
        const hash = window.location.hash.replace('#', '');
        if (hash) this.navigateTo(hash, false);
      });

      // Check initial hash
      const initialHash = window.location.hash.replace('#', '');
      if (initialHash) {
        this.navigateTo(initialHash, false);
      }
    },

    navigateTo(viewId, updateHash = true) {
      const targetSection = document.getElementById(`view-${viewId}`);
      if (!targetSection) return;

      this.currentView = viewId;

      // Update nav link styles
      document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.toggle('active', link.getAttribute('data-view') === viewId);
      });

      // Update sections visibility
      document.querySelectorAll('.view-section').forEach(sec => {
        sec.classList.remove('active-view');
      });
      targetSection.classList.add('active-view');

      if (updateHash) {
        window.location.hash = viewId;
      }

      // Smooth scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // If opening visualizer, trigger re-render
      if (viewId === 'visualizer' && this.studioVisualizer) {
        setTimeout(() => {
          if (this.currentResultDFA) {
            this.studioVisualizer.setAutomaton(this.currentResultDFA, false);
          }
        }, 80);
      }
    },

    /* ========================================================
       2. DASHBOARD & STATS SYNC
       ======================================================== */
    initDashboard() {
      const toggleBtn = document.getElementById('btn-toggle-dashboard');
      const closeBtn = document.getElementById('btn-close-dash');
      const modal = document.getElementById('dashboard-modal');

      if (toggleBtn && modal) {
        toggleBtn.addEventListener('click', () => {
          modal.classList.add('open');
          this.renderActivityFeed();
        });
      }

      if (closeBtn && modal) {
        closeBtn.addEventListener('click', () => {
          modal.classList.remove('open');
        });
      }

      if (modal) {
        modal.addEventListener('click', e => {
          if (e.target === modal) modal.classList.remove('open');
        });
      }
    },

    updateStatsUI() {
      if (!window.StorageManager) return;
      const stats = window.StorageManager.getStats();

      // Top navbar pill
      const navCount = document.getElementById('nav-ops-count');
      if (navCount) navCount.textContent = stats.operationsTotal || 0;

      // Hero stat
      const heroStat = document.getElementById('hero-stat-total');
      if (heroStat) heroStat.textContent = stats.operationsTotal || 0;

      // Modal stats
      const dashTotal = document.getElementById('dash-stat-total');
      if (dashTotal) dashTotal.textContent = stats.operationsTotal || 0;

      const dashRL = document.getElementById('dash-stat-rl');
      if (dashRL) dashRL.textContent = stats.rlOperations || 0;

      const dashCFG = document.getElementById('dash-stat-cfg');
      if (dashCFG) dashCFG.textContent = stats.cfgOperations || 0;

      const dashSims = document.getElementById('dash-stat-sims');
      if (dashSims) {
        dashSims.textContent = `${stats.stringsAccepted || 0} / ${stats.stringsRejected || 0}`;
      }
    },

    renderActivityFeed() {
      const listEl = document.getElementById('activity-feed-list');
      if (!listEl || !window.StorageManager) return;

      const logs = window.StorageManager.getActivity(20);
      if (logs.length === 0) {
        listEl.innerHTML = `<div style="color: var(--text-dim); font-size: 0.85rem; padding: 0.8rem;">No activity logged yet. Perform an operation or string simulation above!</div>`;
        return;
      }

      listEl.innerHTML = logs.map(item => `
        <div class="activity-item">
          <div class="activity-left">
            <span class="result-badge ${item.badge === 'ACCEPTED' ? 'badge-emerald' : item.badge === 'REJECTED' ? 'badge-rose' : item.type === 'CFG' ? 'badge-violet' : 'badge-cyan'}">
              ${item.badge}
            </span>
            <div>
              <div style="font-weight: 600; color: #fff;">${this.escapeHtml(item.title)}</div>
              <div style="font-size: 0.78rem; color: var(--text-dim);">${this.escapeHtml(item.detail)}</div>
            </div>
          </div>
          <span class="activity-time">${item.timestamp}</span>
        </div>
      `).join('');
    },

    clearActivityLog() {
      if (window.StorageManager) {
        window.StorageManager.resetAll();
        this.updateStatsUI();
        this.renderActivityFeed();
      }
    },

    /* ========================================================
       3. HERO PROTOTYPE DEMO
       ======================================================== */
    initHeroDemo() {
      const stage = document.getElementById('hero-interactive-stage');
      if (!stage || !window.AutomataVisualizer) return;

      // Parity DFA: accepts binary strings with even number of '1's
      const parityDFA = new window.Automaton({
        name: 'Even Parity DFA',
        states: ['q0_even', 'q1_odd'],
        alphabet: ['0', '1'],
        startState: 'q0_even',
        finalStates: ['q0_even'],
        transitions: [
          { from: 'q0_even', symbol: '0', to: 'q0_even' },
          { from: 'q0_even', symbol: '1', to: 'q1_odd' },
          { from: 'q1_odd', symbol: '0', to: 'q1_odd' },
          { from: 'q1_odd', symbol: '1', to: 'q0_even' }
        ]
      });

      this.heroVisualizer = new window.AutomataVisualizer('hero-interactive-stage', {
        width: 440,
        height: 250,
        nodeRadius: 26,
        editable: true
      });
      this.heroVisualizer.setAutomaton(parityDFA);

      const simBtn = document.getElementById('btn-hero-sim');
      const inputEl = document.getElementById('hero-test-input');
      const verdictEl = document.getElementById('hero-sim-verdict');

      if (simBtn && inputEl) {
        simBtn.addEventListener('click', () => {
          const text = inputEl.value;
          const result = parityDFA.simulate(text);

          if (result.error) {
            verdictEl.innerHTML = `<span style="color: var(--rose);">Error: ${result.error}</span>`;
            return;
          }

          this.heroVisualizer.loadSimulationTrace(result);
          this.heroVisualizer.playSimulation(700);

          verdictEl.innerHTML = result.accepted
            ? `<span style="color: var(--emerald);">✓ Accepted: "${text}" has an even number of 1s!</span>`
            : `<span style="color: var(--rose);">✗ Rejected: "${text}" has an odd number of 1s!</span>`;

          if (window.StorageManager) {
            window.StorageManager.logSimulation(text, result.accepted, 'Hero Parity DFA');
          }
        });
      }
    },

    /* ========================================================
       4. REGULAR LANGUAGE LAB (MODULE 1)
       ======================================================== */
    loadRLPreset(key) {
      if (!window.AutomataOperations || !window.AutomataOperations.presets[key]) return;
      const p = window.AutomataOperations.presets[key];

      document.getElementById('rl-a-name').value = p.dfaA.name;
      document.getElementById('rl-a-states').value = p.dfaA.statesStr;
      document.getElementById('rl-a-alphabet').value = p.dfaA.alphabetStr;
      document.getElementById('rl-a-start').value = p.dfaA.startStateStr;
      document.getElementById('rl-a-final').value = p.dfaA.finalStatesStr;
      document.getElementById('rl-a-transitions').value = p.dfaA.transitionsStr;

      document.getElementById('rl-b-name').value = p.dfaB.name;
      document.getElementById('rl-b-states').value = p.dfaB.statesStr;
      document.getElementById('rl-b-alphabet').value = p.dfaB.alphabetStr;
      document.getElementById('rl-b-start').value = p.dfaB.startStateStr;
      document.getElementById('rl-b-final').value = p.dfaB.finalStatesStr;
      document.getElementById('rl-b-transitions').value = p.dfaB.transitionsStr;

      if (p.sampleAccepted) {
        document.getElementById('sim-test-string').value = p.sampleAccepted;
      }

      // Hide previous result until an op button is clicked
      const resultCard = document.getElementById('rl-operation-result');
      if (resultCard) resultCard.style.display = 'none';
    },

    parseDFAFromInputs(prefix) {
      const statesStr = document.getElementById(`rl-${prefix}-states`).value;
      const alphabetStr = document.getElementById(`rl-${prefix}-alphabet`).value;
      const startStateStr = document.getElementById(`rl-${prefix}-start`).value;
      const finalStatesStr = document.getElementById(`rl-${prefix}-final`).value;
      const transitionsStr = document.getElementById(`rl-${prefix}-transitions`).value;
      const name = document.getElementById(`rl-${prefix}-name`).value || `DFA_${prefix.toUpperCase()}`;

      return window.DFAParser.parseFromStrings({
        statesStr,
        alphabetStr,
        startStateStr,
        finalStatesStr,
        transitionsStr,
        name
      });
    },

    executeRLOperation(opType) {
      const dfaA = this.parseDFAFromInputs('a');
      const dfaB = this.parseDFAFromInputs('b');

      // Validate DFA A
      const valA = dfaA.validate();
      if (!valA.isValid) {
        alert('Validation error in Language A (M1):\n' + valA.errors.join('\n'));
        return;
      }

      // If binary op, validate DFA B
      if (opType === 'UNION' || opType === 'INTERSECTION' || opType === 'CONCATENATION') {
        const valB = dfaB.validate();
        if (!valB.isValid) {
          alert('Validation error in Language B (M2):\n' + valB.errors.join('\n'));
          return;
        }
      }

      let opResult;
      switch (opType) {
        case 'UNION':
          opResult = window.AutomataOperations.union(dfaA, dfaB);
          break;
        case 'INTERSECTION':
          opResult = window.AutomataOperations.intersection(dfaA, dfaB);
          break;
        case 'CONCATENATION':
          opResult = window.AutomataOperations.concatenation(dfaA, dfaB);
          break;
        case 'COMPLEMENT':
          opResult = window.AutomataOperations.complement(dfaA);
          break;
        case 'KLEENE_STAR':
          opResult = window.AutomataOperations.kleeneStar(dfaA);
          break;
        default:
          return;
      }

      this.currentResultDFA = opResult.resultDFA;

      // Update UI active buttons
      document.querySelectorAll('.op-btn').forEach(b => b.classList.remove('active-op'));
      const activeBtnId = {
        'UNION': 'btn-op-union',
        'INTERSECTION': 'btn-op-intersection',
        'CONCATENATION': 'btn-op-concat',
        'COMPLEMENT': 'btn-op-complement',
        'KLEENE_STAR': 'btn-op-star'
      }[opType];
      if (activeBtnId) {
        const el = document.getElementById(activeBtnId);
        if (el) el.classList.add('active-op');
      }

      // Render Result Card
      this.displayRLResult(opResult);

      // Log in storage
      if (window.StorageManager) {
        window.StorageManager.logOperation('RL', `${opResult.operation} of Automata`, opResult.method, opResult.symbol);
      }
    },

    displayRLResult(opResult) {
      const resultCard = document.getElementById('rl-operation-result');
      if (!resultCard) return;
      resultCard.style.display = 'block';

      document.getElementById('result-op-title').textContent = `${opResult.operation}: ${opResult.resultDFA.name}`;
      document.getElementById('result-explanation-text').innerHTML = `
        <strong>Mathematical Verification & Method:</strong> ${this.escapeHtml(opResult.explanation)}
      `;

      const dfa = opResult.resultDFA;
      document.getElementById('res-tuple-states').textContent = `{ ${Array.from(dfa.states).join(', ')} }`;
      document.getElementById('res-tuple-alphabet').textContent = `{ ${Array.from(dfa.alphabet).join(', ')} }`;
      document.getElementById('res-tuple-start').textContent = dfa.startState || 'None';
      document.getElementById('res-tuple-final').textContent = dfa.finalStates.size > 0
        ? `{ ${Array.from(dfa.finalStates).join(', ')} }`
        : '∅ (No accept states)';

      document.getElementById('res-transitions-list').textContent = dfa.toTransitionList();

      this.clearSimulationTrace();

      // Scroll smoothly to results
      resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },

    runStringSimulation() {
      if (!this.currentResultDFA) {
        alert('Please run a closure operation first to generate the resulting automaton.');
        return;
      }

      const inputStr = document.getElementById('sim-test-string').value;
      const simResult = this.currentResultDFA.simulate(inputStr);

      const verdictBox = document.getElementById('sim-verdict-box');
      const traceWrapper = document.getElementById('sim-trace-wrapper');
      const tbody = document.getElementById('sim-trace-tbody');

      if (simResult.error) {
        verdictBox.style.display = 'block';
        verdictBox.className = 'verdict-banner verdict-rejected';
        verdictBox.innerHTML = `<span>⚠ Error: ${this.escapeHtml(simResult.error)}</span>`;
        traceWrapper.style.display = 'none';
        return;
      }

      verdictBox.style.display = 'flex';
      verdictBox.className = `verdict-banner ${simResult.accepted ? 'verdict-accepted' : 'verdict-rejected'}`;
      verdictBox.innerHTML = `
        <span>${simResult.accepted ? '✓ ACCEPTED' : '✗ REJECTED'}: ${this.escapeHtml(simResult.message)}</span>
        <span style="font-family: var(--font-mono); font-size: 0.8rem;">State: ${simResult.finalState || 'Halted'}</span>
      `;

      // Render step table
      traceWrapper.style.display = 'block';
      tbody.innerHTML = simResult.trace.map(step => `
        <tr class="${step.isFinal ? 'active-trace-row' : ''}">
          <td>${step.step}</td>
          <td>${this.escapeHtml(step.fromState || '-')}</td>
          <td>${this.escapeHtml(step.symbol !== null ? step.symbol : 'ε')}</td>
          <td>${this.escapeHtml(step.toState || 'Dead/Trap')}</td>
          <td>${step.isFinal ? '<span style="color: var(--emerald); font-weight: 700;">Accept</span>' : '<span style="color: var(--text-dim);">Non-accept</span>'}</td>
        </tr>
      `).join('');

      if (window.StorageManager) {
        window.StorageManager.logSimulation(inputStr, simResult.accepted, this.currentResultDFA.name);
      }
    },

    clearSimulationTrace() {
      const verdictBox = document.getElementById('sim-verdict-box');
      const traceWrapper = document.getElementById('sim-trace-wrapper');
      if (verdictBox) verdictBox.style.display = 'none';
      if (traceWrapper) traceWrapper.style.display = 'none';
    },

    openResultInStudio() {
      if (!this.currentResultDFA) {
        alert('Please run a closure operation first.');
        return;
      }
      this.navigateTo('visualizer');
      if (this.studioVisualizer) {
        this.studioVisualizer.setAutomaton(this.currentResultDFA);
        const titleEl = document.getElementById('studio-machine-title');
        if (titleEl) titleEl.textContent = this.currentResultDFA.name;
      }
    },

    /* ========================================================
       5. DFA VISUALIZATION STUDIO (PAGE 3)
       ======================================================== */
    initStudio() {
      const container = document.getElementById('studio-viewport-container');
      if (!container || !window.AutomataVisualizer) return;

      this.studioVisualizer = new window.AutomataVisualizer('studio-viewport-container', {
        width: 820,
        height: 520,
        nodeRadius: 28,
        editable: true
      });

      // Listen to step events to update sidebar
      container.addEventListener('automata:step-changed', e => {
        const { stepIndex, totalSteps, stepData } = e.detail;
        const counterEl = document.getElementById('studio-step-counter');
        const numEl = document.getElementById('studio-step-num');
        const badgeEl = document.getElementById('studio-step-state-badge');
        const descEl = document.getElementById('studio-step-desc');

        if (counterEl) counterEl.textContent = `${stepIndex + 1} / ${totalSteps}`;
        if (numEl) numEl.textContent = stepIndex;
        if (badgeEl) {
          badgeEl.textContent = stepData.toState;
          badgeEl.className = stepData.isFinal ? 'result-badge badge-emerald' : 'result-badge badge-cyan';
        }
        if (descEl) descEl.textContent = stepData.description;
      });

      container.addEventListener('automata:simulation-reset', () => {
        const counterEl = document.getElementById('studio-step-counter');
        const numEl = document.getElementById('studio-step-num');
        const descEl = document.getElementById('studio-step-desc');
        if (counterEl) counterEl.textContent = '0 / 0';
        if (numEl) numEl.textContent = '0';
        if (descEl) descEl.textContent = 'Simulation reset. Ready.';
      });
    },

    studioStartSimulation() {
      if (!this.studioVisualizer || !this.studioVisualizer.automaton) {
        alert('No automaton is loaded in Studio. Generate one in RL Lab first.');
        return;
      }

      const inputStr = document.getElementById('studio-string-input').value;
      const simResult = this.studioVisualizer.automaton.simulate(inputStr);

      if (simResult.error) {
        alert('Simulation error: ' + simResult.error);
        return;
      }

      this.studioVisualizer.loadSimulationTrace(simResult);
    },

    studioTogglePlay() {
      if (!this.studioVisualizer) return;
      const btn = document.getElementById('btn-sim-play');
      if (this.studioVisualizer.isPlaying) {
        this.studioVisualizer.stopSimulation();
        if (btn) btn.textContent = '▶';
      } else {
        this.studioVisualizer.playSimulation(900);
        if (btn) btn.textContent = '⏸';
      }
    },

    studioStepForward() {
      if (this.studioVisualizer) this.studioVisualizer.stepForward();
    },

    studioStepBack() {
      if (this.studioVisualizer) this.studioVisualizer.stepBackward();
    },

    studioReset() {
      if (this.studioVisualizer) {
        this.studioVisualizer.resetSimulation();
        const btn = document.getElementById('btn-sim-play');
        if (btn) btn.textContent = '▶';
      }
    },

    studioRelayout() {
      if (this.studioVisualizer) {
        this.studioVisualizer.computeLayout();
        this.studioVisualizer.render();
      }
    },

    studioExportSVG() {
      if (!this.studioVisualizer) return;
      const dataUri = this.studioVisualizer.exportSVG();
      if (!dataUri) return;

      const a = document.createElement('a');
      a.download = `automaton_${Date.now()}.svg`;
      a.href = dataUri;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    },

    /* ========================================================
       6. CONTEXT-FREE GRAMMAR LAB (MODULE 2)
       ======================================================== */
    loadCFGPreset(key) {
      if (!window.CFGOperations || !window.CFGOperations.presets[key]) return;
      const p = window.CFGOperations.presets[key];

      document.getElementById('cfg-a-text').value = p.cfgA;
      document.getElementById('cfg-b-text').value = p.cfgB;

      const resCard = document.getElementById('cfg-operation-result');
      if (resCard) resCard.style.display = 'none';
    },

    executeCFGOperation(opType) {
      const textA = document.getElementById('cfg-a-text').value;
      const textB = document.getElementById('cfg-b-text').value;

      const cfgA = window.CFGParser.parse(textA, 'G1');
      const cfgB = window.CFGParser.parse(textB, 'G2');

      const resCard = document.getElementById('cfg-operation-result');
      const titleEl = document.getElementById('cfg-result-title');
      const badgeEl = document.getElementById('cfg-result-badge');
      const expBox = document.getElementById('cfg-explanation-box');
      const rulesBox = document.getElementById('cfg-result-rules');
      const rulesContainer = document.getElementById('cfg-constructed-grammar-container');

      resCard.style.display = 'block';

      if (opType === 'UNION') {
        const result = window.CFGOperations.union(cfgA, cfgB);
        titleEl.textContent = `Union of Context-Free Grammars: ${result.resultGrammar.name}`;
        badgeEl.textContent = 'CLOSED';
        badgeEl.className = 'result-badge badge-emerald';

        expBox.innerHTML = `
          <strong>Mathematical Proof & Construction:</strong> ${this.escapeHtml(result.explanation)}
        `;

        rulesContainer.style.display = 'block';
        rulesBox.textContent = result.resultGrammar.toFormattedString();

        if (window.StorageManager) {
          window.StorageManager.logOperation('CFG', 'CFL Union Construction', 'Created fresh start rule S_union → S1 | S2', 'UNION');
        }
      } else if (opType === 'CONCATENATION') {
        const result = window.CFGOperations.concatenation(cfgA, cfgB);
        titleEl.textContent = `Concatenation of Context-Free Grammars: ${result.resultGrammar.name}`;
        badgeEl.textContent = 'CLOSED';
        badgeEl.className = 'result-badge badge-emerald';

        expBox.innerHTML = `
          <strong>Mathematical Proof & Construction:</strong> ${this.escapeHtml(result.explanation)}
        `;

        rulesContainer.style.display = 'block';
        rulesBox.textContent = result.resultGrammar.toFormattedString();

        if (window.StorageManager) {
          window.StorageManager.logOperation('CFG', 'CFL Concatenation Construction', 'Created fresh start rule S_concat → S1 S2', 'CONCAT');
        }
      } else if (opType === 'INTERSECTION') {
        const analysis = window.CFGOperations.intersectionAnalysis(cfgA, cfgB);
        titleEl.textContent = `Intersection Analysis: Context-Free Languages`;
        badgeEl.textContent = 'NOT CLOSED (COUNTEREXAMPLES EXIST)';
        badgeEl.className = 'result-badge badge-rose';

        expBox.innerHTML = `
          <strong>${this.escapeHtml(analysis.criticalTheorem)}</strong>
          <br><br>
          ${this.escapeHtml(analysis.statusHeadline)}
          <br><br>
          <strong>Canonical Counterexample:</strong>
          <br>
          • ${analysis.counterexample.lang1} (${analysis.counterexample.lang1Type})
          <br>
          • ${analysis.counterexample.lang2} (${analysis.counterexample.lang2Type})
          <br>
          • <strong>Intersection:</strong> <span style="color: var(--rose);">${analysis.counterexample.resultLanguage}</span> — ${analysis.counterexample.resultProperty}.
          <br><br>
          <pre style="background: rgba(0,0,0,0.4); padding: 0.8rem; border-radius: 4px; font-family: var(--font-mono); font-size: 0.82rem; color: #cbd5e1;">${this.escapeHtml(analysis.counterexample.pumpingLemmaProof)}</pre>
          <br>
          <strong>Important Exception:</strong> ${this.escapeHtml(analysis.regularExceptionNote)}
          <br><br>
          <em style="color: var(--text-dim);">${this.escapeHtml(analysis.undecidabilityWarning)}</em>
        `;

        rulesContainer.style.display = 'none';

        if (window.StorageManager) {
          window.StorageManager.logOperation('CFG', 'CFL Intersection Theoretical Analysis', 'Disproven via {a^n b^n c^n} counterexample', 'NOT CLOSED');
        }
      } else if (opType === 'COMPLEMENT') {
        const analysis = window.CFGOperations.complementAnalysis(cfgA);
        titleEl.textContent = `Complement Analysis: Context-Free Languages`;
        badgeEl.textContent = 'NOT CLOSED (DE MORGAN DISPROOF)';
        badgeEl.className = 'result-badge badge-rose';

        expBox.innerHTML = `
          <strong>${this.escapeHtml(analysis.criticalTheorem)}</strong>
          <br><br>
          <pre style="background: rgba(0,0,0,0.4); padding: 0.8rem; border-radius: 4px; font-family: var(--font-mono); font-size: 0.82rem; color: #cbd5e1;">${this.escapeHtml(analysis.deMorganProof)}</pre>
          <br>
          <strong>${this.escapeHtml(analysis.secondCounterexample.title)}:</strong>
          <br>
          ${this.escapeHtml(analysis.secondCounterexample.text)}
        `;

        rulesContainer.style.display = 'none';

        if (window.StorageManager) {
          window.StorageManager.logOperation('CFG', 'CFL Complement Theoretical Analysis', 'Indirect proof by contradiction using De Morgan laws', 'NOT CLOSED');
        }
      }

      resCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },

    /* ========================================================
       7. COUNTEREXAMPLE EXPLORER & PUMPING LEMMA SIMULATOR
       ======================================================== */
    initPumpingVisualizer() {
      this.updatePumpingVisualizer();
    },

    setPumpI(val) {
      this.pumpingConfig.i = val;
      [0, 1, 2, 3].forEach(i => {
        const btn = document.getElementById(`btn-pump-${i}`);
        if (btn) btn.classList.toggle('active', i === val);
      });
      this.updatePumpingVisualizer();
    },

    updatePumpingVisualizer() {
      const nInput = document.getElementById('pl-n-val');
      const n = nInput ? Math.max(2, Math.min(6, parseInt(nInput.value, 10) || 3)) : 3;
      const i = this.pumpingConfig.i;

      const container = document.getElementById('pl-tape-container');
      const verdictEl = document.getElementById('pl-verdict-banner');
      if (!container || !verdictEl) return;

      // Base string: a^n b^n c^n
      // Partition: u v x y z
      // Choose standard partition where v is in a's and y is in b's:
      // s = (a^(n-1)) (a) (eps) (b) (b^(n-1) c^n)
      // u = a^(n-1), v = a, x = eps, y = b, z = b^(n-1) c^n
      // When pumped: u v^i x y^i z = a^(n-1 + i) b^(n-1 + i) c^n
      // If i != 1, count of a's and b's is (n - 1 + i) while c's count is n (UNEQUAL!)

      const countA = (n - 1) + 1 * i;
      const countB = (n - 1) + 1 * i;
      const countC = n;

      let cellsHtml = '';

      // u part (a^(n-1))
      for (let k = 0; k < n - 1; k++) {
        cellsHtml += `<div class="tape-cell part-u"><span>a</span><span class="tape-tag">u</span></div>`;
      }
      // v part (a^i)
      for (let k = 0; k < i; k++) {
        cellsHtml += `<div class="tape-cell part-v"><span>a</span><span class="tape-tag">v</span></div>`;
      }
      // x part (center marker / empty)
      cellsHtml += `<div class="tape-cell part-x"><span>ε</span><span class="tape-tag">x</span></div>`;
      // y part (b^i)
      for (let k = 0; k < i; k++) {
        cellsHtml += `<div class="tape-cell part-y"><span>b</span><span class="tape-tag">y</span></div>`;
      }
      // z part (b^(n-1) c^n)
      for (let k = 0; k < n - 1; k++) {
        cellsHtml += `<div class="tape-cell part-z"><span>b</span><span class="tape-tag">z</span></div>`;
      }
      for (let k = 0; k < n; k++) {
        cellsHtml += `<div class="tape-cell part-z"><span>c</span><span class="tape-tag">z</span></div>`;
      }

      container.innerHTML = cellsHtml;

      const isEqual = (countA === countB) && (countB === countC);

      if (isEqual) {
        verdictEl.className = 'verdict-banner verdict-accepted';
        verdictEl.innerHTML = `
          <span>Original String (i = 1): |a| = ${countA}, |b| = ${countB}, |c| = ${countC}. Counts match, but pumping with i ≠ 1 breaks context-freeness!</span>
        `;
      } else {
        verdictEl.className = 'verdict-banner verdict-rejected';
        verdictEl.innerHTML = `
          <span>Pumped String (i = ${i}): |a| = ${countA}, |b| = ${countB}, |c| = ${countC}. Contradiction: |a| = |b| ≠ |c|. String u v^${i} x y^${i} z ∉ { aⁿ bⁿ cⁿ }!</span>
        `;
      }
    },

    /* ========================================================
       8. QUIZ ENGINE
       ======================================================== */
    initQuiz() {
      if (window.QuizEngine) {
        this.quizEngine = new window.QuizEngine('quiz-mount-point');
        this.quizEngine.render();
      }
    },

    escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }
  };

  window.App = App;

  // Initialize on DOM load
  document.addEventListener('DOMContentLoaded', () => {
    App.init();
  });
})(window);

