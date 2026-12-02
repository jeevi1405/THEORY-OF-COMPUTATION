/**
 * LANGUAGE LAB: THE CLOSURE OBSERVATORY
 * DFA Visualization Studio & Interactive SVG Automata Graph Renderer
 * Features: Drag-and-drop nodes, curved multi-transitions, self-loops, double accept circles,
 * animated step-by-step string simulation, zoom/fit, and SVG export.
 */

(function (window) {
  'use strict';

  class AutomataVisualizer {
    constructor(containerId, options = {}) {
      this.container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
      this.options = {
        width: options.width || 800,
        height: options.height || 480,
        nodeRadius: options.nodeRadius || 28,
        onNodeClick: options.onNodeClick || null,
        editable: options.editable !== undefined ? options.editable : true,
        ...options
      };

      this.automaton = null;
      this.nodePositions = new Map(); // stateName -> { x, y }
      this.activeState = null;
      this.activeTransition = null; // { from, to, symbol }
      this.isDragging = false;
      this.draggedNode = null;
      this.dragOffset = { x: 0, y: 0 };

      // Simulation animation state
      this.simulationTrace = [];
      this.currentStepIndex = 0;
      this.isPlaying = false;
      this.playTimer = null;
      this.stepDelayMs = 900;

      this.initSvg();
    }

    initSvg() {
      if (!this.container) return;
      this.container.innerHTML = '';

      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '100%');
      svg.setAttribute('height', '100%');
      svg.setAttribute('viewBox', `0 0 ${this.options.width} ${this.options.height}`);
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svg.classList.add('automata-svg');

      // Defs: Arrowhead markers and glow filters
      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      defs.innerHTML = `
        <!-- Standard Arrow Marker -->
        <marker id="arrow-default" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#38bdf8" />
        </marker>
        <!-- Active / Highlighted Arrow Marker -->
        <marker id="arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#00f0ff" />
        </marker>
        <!-- Start Arrow Marker -->
        <marker id="arrow-start" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 2 L 8 5 L 0 8 z" fill="#a855f7" />
        </marker>
        <!-- Glow Filter for Active State -->
        <filter id="neon-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        <filter id="accept-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      `;
      svg.appendChild(defs);

      // Main groups
      const gEdges = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      gEdges.classList.add('edges-layer');
      svg.appendChild(gEdges);

      const gNodes = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      gNodes.classList.add('nodes-layer');
      svg.appendChild(gNodes);

      this.svg = svg;
      this.gEdges = gEdges;
      this.gNodes = gNodes;
      this.container.appendChild(svg);

      this.attachGlobalDragListeners();
    }

    /**
     * Set the current automaton to visualize and compute layout
     */
    setAutomaton(automaton, resetPositions = true) {
      this.automaton = automaton;
      this.stopSimulation();
      this.simulationTrace = [];
      this.currentStepIndex = 0;
      this.activeState = automaton ? automaton.startState : null;
      this.activeTransition = null;

      if (!automaton || automaton.states.size === 0) {
        this.renderEmpty();
        return;
      }

      if (resetPositions || this.nodePositions.size === 0) {
        this.computeLayout();
      }

      this.render();
    }

    renderEmpty() {
      if (!this.gNodes || !this.gEdges) return;
      this.gEdges.innerHTML = '';
      this.gNodes.innerHTML = `
        <text x="${this.options.width / 2}" y="${this.options.height / 2}" 
              text-anchor="middle" fill="#64748b" font-family="'JetBrains Mono', monospace" font-size="14">
          [ No Automaton Loaded. Select or build an automaton above ]
        </text>
      `;
    }

    /**
     * Compute clean initial circular / grid coordinates for states
     */
    computeLayout() {
      if (!this.automaton) return;
      this.nodePositions.clear();

      const states = Array.from(this.automaton.states);
      const total = states.length;
      const width = this.options.width;
      const height = this.options.height;
      const r = this.options.nodeRadius;

      if (total === 1) {
        this.nodePositions.set(states[0], { x: width / 2, y: height / 2 });
        return;
      }

      if (total <= 6) {
        // Aesthetic horizontal layout with vertical stagger or circular ring
        const startState = this.automaton.startState;
        // Put start state first
        const orderedStates = [startState, ...states.filter(s => s !== startState)];

        const centerX = width / 2;
        const centerY = height / 2;
        const ringRadius = Math.min(width, height) * 0.32;

        orderedStates.forEach((s, idx) => {
          // Arrange in a circle starting from 180 deg (left) clockwise
          const angle = Math.PI + (idx * 2 * Math.PI) / total;
          const x = centerX + ringRadius * Math.cos(angle);
          const y = centerY + ringRadius * Math.sin(angle);
          this.nodePositions.set(s, {
            x: Math.max(r + 40, Math.min(width - r - 40, x)),
            y: Math.max(r + 30, Math.min(height - r - 30, y))
          });
        });
      } else {
        // Multi-ring or grid layout for larger product DFAs
        const cols = Math.ceil(Math.sqrt(total));
        const rows = Math.ceil(total / cols);
        const colWidth = (width - 140) / Math.max(1, cols - 1);
        const rowHeight = (height - 120) / Math.max(1, rows - 1);

        states.forEach((s, idx) => {
          const c = idx % cols;
          const rIdx = Math.floor(idx / cols);
          const x = 70 + c * colWidth;
          const y = 60 + rIdx * rowHeight;
          this.nodePositions.set(s, { x, y });
        });
      }
    }

    /**
     * Render nodes and edges into SVG
     */
    render() {
      if (!this.automaton || !this.svg) return;
      this.gEdges.innerHTML = '';
      this.gNodes.innerHTML = '';

      const groupedTransitions = this.groupTransitions();

      // Render edges first
      groupedTransitions.forEach(transGroup => {
        this.renderTransition(transGroup);
      });

      // Render start arrow
      if (this.automaton.startState && this.nodePositions.has(this.automaton.startState)) {
        this.renderStartArrow(this.automaton.startState);
      }

      // Render nodes
      this.automaton.states.forEach(state => {
        this.renderNode(state);
      });
    }

    /**
     * Groups transitions between same state pairs to merge labels (e.g. 0, 1)
     */
    groupTransitions() {
      const groups = new Map(); // key "from->to" -> { from, to, symbols: [] }

      for (const [from, symMap] of this.automaton.transitions) {
        for (const [sym, targets] of symMap) {
          targets.forEach(to => {
            const key = `${from}-->${to}`;
            if (!groups.has(key)) {
              groups.set(key, { from, to, symbols: [] });
            }
            groups.get(key).symbols.push(sym);
          });
        }
      }

      return Array.from(groups.values());
    }

    /**
     * Render an individual transition edge
     */
    renderTransition(trans) {
      const fromPos = this.nodePositions.get(trans.from);
      const toPos = this.nodePositions.get(trans.to);
      if (!fromPos || !toPos) return;

      const r = this.options.nodeRadius;
      const symbolsStr = trans.symbols.join(', ');
      const isSelfLoop = trans.from === trans.to;
      const isActive = this.activeTransition &&
        this.activeTransition.from === trans.from &&
        this.activeTransition.to === trans.to &&
        trans.symbols.includes(this.activeTransition.symbol);

      const markerId = isActive ? 'arrow-active' : 'arrow-default';
      const strokeColor = isActive ? '#00f0ff' : '#38bdf8';
      const strokeWidth = isActive ? '2.8' : '1.8';

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.classList.add('transition-group');
      if (isActive) g.classList.add('active-edge');

      if (isSelfLoop) {
        // Self-loop: curved bezier arc above node
        const loopHeight = 44;
        const x = fromPos.x;
        const y = fromPos.y;

        const pathData = `
          M ${x - r * 0.5} ${y - r * 0.85}
          C ${x - r * 1.4} ${y - r - loopHeight},
            ${x + r * 1.4} ${y - r - loopHeight},
            ${x + r * 0.5} ${y - r * 0.85}
        `;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData.trim());
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', strokeColor);
        path.setAttribute('stroke-width', strokeWidth);
        path.setAttribute('marker-end', `url(#${markerId})`);
        g.appendChild(path);

        // Label badge above loop
        this.renderBadge(g, x, y - r - loopHeight + 4, symbolsStr, isActive);
      } else {
        // Check if there is also an edge in reverse (to -> from)
        const reverseKey = `${trans.to}-->${trans.from}`;
        const hasReverse = this.automaton.transitions.has(trans.to) &&
          Array.from(this.automaton.transitions.get(trans.to).values()).some(set => set.has(trans.from));

        const dx = toPos.x - fromPos.x;
        const dy = toPos.y - fromPos.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const normX = dx / dist;
        const normY = dy / dist;

        let pathData = '';
        let labelX = 0;
        let labelY = 0;

        if (hasReverse) {
          // Arc curvature to prevent collision
          const perpX = -normY;
          const perpY = normX;
          const curveOffset = Math.min(dist * 0.22, 38);

          const midX = (fromPos.x + toPos.x) / 2 + perpX * curveOffset;
          const midY = (fromPos.y + toPos.y) / 2 + perpY * curveOffset;

          // Start and end points on node boundary
          const startX = fromPos.x + normX * (r * 0.9) + perpX * (r * 0.4);
          const startY = fromPos.y + normY * (r * 0.9) + perpY * (r * 0.4);
          const endX = toPos.x - normX * (r * 1.1) + perpX * (r * 0.3);
          const endY = toPos.y - normY * (r * 1.1) + perpY * (r * 0.3);

          pathData = `M ${startX} ${startY} Q ${midX} ${midY} ${endX} ${endY}`;
          labelX = midX + perpX * 8;
          labelY = midY + perpY * 8;
        } else {
          // Straight line with slight offset for arrow head
          const startX = fromPos.x + normX * r;
          const startY = fromPos.y + normY * r;
          const endX = toPos.x - normX * (r + 4);
          const endY = toPos.y - normY * (r + 4);

          pathData = `M ${startX} ${startY} L ${endX} ${endY}`;
          labelX = (startX + endX) / 2 - normY * 12;
          labelY = (startY + endY) / 2 + normX * 12;
        }

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', strokeColor);
        path.setAttribute('stroke-width', strokeWidth);
        path.setAttribute('marker-end', `url(#${markerId})`);
        g.appendChild(path);

        this.renderBadge(g, labelX, labelY, symbolsStr, isActive);
      }

      this.gEdges.appendChild(g);
    }

    /**
     * Renders a transition symbol pill badge
     */
    renderBadge(group, x, y, text, isActive) {
      const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');

      txt.setAttribute('x', x);
      txt.setAttribute('y', y + 3.5);
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('fill', isActive ? '#00f0ff' : '#94a3b8');
      txt.setAttribute('font-family', "'JetBrains Mono', 'Fira Code', monospace");
      txt.setAttribute('font-size', '11');
      txt.setAttribute('font-weight', '600');
      txt.textContent = text;

      // Estimate badge width
      const width = Math.max(20, text.length * 8 + 8);
      const height = 16;

      bg.setAttribute('x', x - width / 2);
      bg.setAttribute('y', y - height / 2);
      bg.setAttribute('width', width);
      bg.setAttribute('height', height);
      bg.setAttribute('rx', '4');
      bg.setAttribute('fill', '#0f172a');
      bg.setAttribute('stroke', isActive ? '#00f0ff' : '#1e293b');
      bg.setAttribute('stroke-width', '1');

      group.appendChild(bg);
      group.appendChild(txt);
    }

    /**
     * Render the incoming arrow pointing to the initial state
     */
    renderStartArrow(startState) {
      const pos = this.nodePositions.get(startState);
      if (!pos) return;
      const r = this.options.nodeRadius;

      const arrowLength = 36;
      const x1 = pos.x - r - arrowLength;
      const y1 = pos.y;
      const x2 = pos.x - r - 4;
      const y2 = pos.y;

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.classList.add('start-indicator');

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      path.setAttribute('x1', x1);
      path.setAttribute('y1', y1);
      path.setAttribute('x2', x2);
      path.setAttribute('y2', y2);
      path.setAttribute('stroke', '#a855f7');
      path.setAttribute('stroke-width', '2.5');
      path.setAttribute('marker-end', 'url(#arrow-start)');
      g.appendChild(path);

      // Label "start"
      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.setAttribute('x', x1 - 4);
      txt.setAttribute('y', y1 + 3.5);
      txt.setAttribute('text-anchor', 'end');
      txt.setAttribute('fill', '#c084fc');
      txt.setAttribute('font-size', '10');
      txt.setAttribute('font-family', "'JetBrains Mono', monospace");
      txt.setAttribute('font-weight', '700');
      txt.textContent = 'START';
      g.appendChild(txt);

      this.gNodes.appendChild(g);
    }

    /**
     * Render a state node (circle, label, and double circle if final)
     */
    renderNode(state) {
      const pos = this.nodePositions.get(state);
      if (!pos) return;

      const r = this.options.nodeRadius;
      const isFinal = this.automaton.finalStates.has(state);
      const isStart = this.automaton.startState === state;
      const isActive = this.activeState === state;

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.classList.add('automata-node');
      g.setAttribute('data-state', state);
      g.style.cursor = 'grab';

      // Outer glow circle if active
      if (isActive) {
        const glowCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        glowCircle.setAttribute('cx', pos.x);
        glowCircle.setAttribute('cy', pos.y);
        glowCircle.setAttribute('r', r + 6);
        glowCircle.setAttribute('fill', 'none');
        glowCircle.setAttribute('stroke', '#00f0ff');
        glowCircle.setAttribute('stroke-width', '3');
        glowCircle.setAttribute('filter', 'url(#neon-glow)');
        glowCircle.classList.add('pulse-glow');
        g.appendChild(glowCircle);
      }

      // Base circle
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', pos.x);
      circle.setAttribute('cy', pos.y);
      circle.setAttribute('r', r);

      let strokeColor = '#38bdf8';
      let fillColor = '#0f172a';

      if (isFinal) {
        strokeColor = '#10b981'; // Emerald for accept
      }
      if (isActive) {
        strokeColor = '#00f0ff'; // Electric cyan
        fillColor = '#1e293b';
      }
      if (state.toLowerCase().includes('trap') || state.toLowerCase().includes('dead') || state === 'qd') {
        strokeColor = '#f43f5e'; // Crimson for dead state
      }

      circle.setAttribute('fill', fillColor);
      circle.setAttribute('stroke', strokeColor);
      circle.setAttribute('stroke-width', isActive ? '3' : '2');
      g.appendChild(circle);

      // Double ring if accept / final state
      if (isFinal) {
        const innerCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        innerCircle.setAttribute('cx', pos.x);
        innerCircle.setAttribute('cy', pos.y);
        innerCircle.setAttribute('r', r - 5);
        innerCircle.setAttribute('fill', 'none');
        innerCircle.setAttribute('stroke', '#10b981');
        innerCircle.setAttribute('stroke-width', '1.6');
        g.appendChild(innerCircle);
      }

      // State label
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', pos.x);
      text.setAttribute('y', pos.y + 4);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('fill', '#f8fafc');
      text.setAttribute('font-family', "'JetBrains Mono', 'Fira Code', monospace");
      text.setAttribute('font-size', state.length > 5 ? '10' : '13');
      text.setAttribute('font-weight', '700');
      text.setAttribute('pointer-events', 'none');
      text.textContent = state;
      g.appendChild(text);

      // Attach Drag listeners to node
      g.addEventListener('mousedown', e => this.startNodeDrag(e, state));
      g.addEventListener('touchstart', e => this.startNodeTouchDrag(e, state), { passive: false });

      this.gNodes.appendChild(g);
    }

    /**
     * Mouse / Touch drag handling for real-time node repositioning
     */
    startNodeDrag(e, state) {
      if (!this.options.editable) return;
      e.preventDefault();
      this.isDragging = true;
      this.draggedNode = state;

      const pos = this.nodePositions.get(state);
      const svgPoint = this.getSvgCoordinates(e.clientX, e.clientY);
      this.dragOffset.x = svgPoint.x - pos.x;
      this.dragOffset.y = svgPoint.y - pos.y;
    }

    startNodeTouchDrag(e, state) {
      if (!this.options.editable || e.touches.length !== 1) return;
      e.preventDefault();
      const touch = e.touches[0];
      this.startNodeDrag(touch, state);
    }

    attachGlobalDragListeners() {
      window.addEventListener('mousemove', e => {
        if (!this.isDragging || !this.draggedNode) return;
        const svgPoint = this.getSvgCoordinates(e.clientX, e.clientY);
        const r = this.options.nodeRadius;
        const newX = Math.max(r + 10, Math.min(this.options.width - r - 10, svgPoint.x - this.dragOffset.x));
        const newY = Math.max(r + 10, Math.min(this.options.height - r - 10, svgPoint.y - this.dragOffset.y));

        this.nodePositions.set(this.draggedNode, { x: newX, y: newY });
        this.render();
      });

      window.addEventListener('mouseup', () => {
        this.isDragging = false;
        this.draggedNode = null;
      });

      window.addEventListener('touchmove', e => {
        if (!this.isDragging || !this.draggedNode || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const svgPoint = this.getSvgCoordinates(touch.clientX, touch.clientY);
        const r = this.options.nodeRadius;
        const newX = Math.max(r + 10, Math.min(this.options.width - r - 10, svgPoint.x - this.dragOffset.x));
        const newY = Math.max(r + 10, Math.min(this.options.height - r - 10, svgPoint.y - this.dragOffset.y));

        this.nodePositions.set(this.draggedNode, { x: newX, y: newY });
        this.render();
      }, { passive: false });

      window.addEventListener('touchend', () => {
        this.isDragging = false;
        this.draggedNode = null;
      });
    }

    getSvgCoordinates(clientX, clientY) {
      const pt = this.svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      return pt.matrixTransform(this.svg.getScreenCTM().inverse());
    }

    /**
     * Start animation playback of a simulated string trace
     */
    loadSimulationTrace(simulationResult) {
      this.stopSimulation();
      this.simulationResult = simulationResult;
      this.simulationTrace = simulationResult.trace || [];
      this.currentStepIndex = 0;
      this.applyStep(0);
    }

    applyStep(index) {
      if (!this.simulationTrace || this.simulationTrace.length === 0) return;
      const stepIdx = Math.max(0, Math.min(index, this.simulationTrace.length - 1));
      this.currentStepIndex = stepIdx;
      const step = this.simulationTrace[stepIdx];

      this.activeState = step.toState;
      this.activeTransition = step.symbol
        ? { from: step.fromState, to: step.toState, symbol: step.symbol }
        : null;

      this.render();

      // Dispatch step event for UI panels
      if (this.container) {
        this.container.dispatchEvent(new CustomEvent('automata:step-changed', {
          detail: {
            stepIndex: stepIdx,
            totalSteps: this.simulationTrace.length,
            stepData: step,
            isFinished: stepIdx === this.simulationTrace.length - 1
          }
        }));
      }
    }

    stepForward() {
      if (this.currentStepIndex < this.simulationTrace.length - 1) {
        this.applyStep(this.currentStepIndex + 1);
      } else {
        this.stopSimulation();
      }
    }

    stepBackward() {
      if (this.currentStepIndex > 0) {
        this.applyStep(this.currentStepIndex - 1);
      }
    }

    playSimulation(delayMs = 900) {
      this.stepDelayMs = delayMs;
      if (this.currentStepIndex >= this.simulationTrace.length - 1) {
        this.currentStepIndex = 0;
        this.applyStep(0);
      }

      this.isPlaying = true;
      clearInterval(this.playTimer);
      this.playTimer = setInterval(() => {
        if (this.currentStepIndex < this.simulationTrace.length - 1) {
          this.stepForward();
        } else {
          this.stopSimulation();
        }
      }, this.stepDelayMs);
    }

    stopSimulation() {
      this.isPlaying = false;
      if (this.playTimer) {
        clearInterval(this.playTimer);
        this.playTimer = null;
      }
    }

    resetSimulation() {
      this.stopSimulation();
      this.currentStepIndex = 0;
      if (this.automaton) {
        this.activeState = this.automaton.startState;
      }
      this.activeTransition = null;
      this.render();
      if (this.container) {
        this.container.dispatchEvent(new CustomEvent('automata:simulation-reset'));
      }
    }

    exportSVG() {
      if (!this.svg) return null;
      const serializer = new XMLSerializer();
      let source = serializer.serializeToString(this.svg);
      if (!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)) {
        source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
    }
  }

  window.AutomataVisualizer = AutomataVisualizer;
})(window);

