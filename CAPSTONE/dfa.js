/**
 * LANGUAGE LAB: THE CLOSURE OBSERVATORY
 * DFA / NFA Engine (Core Automata Definition, Parser & Simulator)
 * Implements formal automata structures, validation, trap-state completion, and string execution.
 */

(function (window) {
  'use strict';

  class Automaton {
    constructor(config = {}) {
      this.states = new Set(config.states || []);
      this.alphabet = new Set(config.alphabet || []);
      this.startState = config.startState || null;
      this.finalStates = new Set(config.finalStates || []);
      // transitions: Map<fromState, Map<symbol, Set<toState>>>
      this.transitions = new Map();
      this.isDFA = config.isDFA !== undefined ? config.isDFA : true;
      this.name = config.name || 'Automaton';
      this.description = config.description || '';

      if (config.transitions) {
        this.loadTransitions(config.transitions);
      }
    }

    /**
     * Load transitions from object or array
     * Format 1: { "q0": { "0": ["q0"], "1": ["q1"] } }
     * Format 2: [ { from: "q0", symbol: "0", to: "q0" } ]
     */
    loadTransitions(data) {
      this.transitions.clear();
      if (Array.isArray(data)) {
        data.forEach(t => {
          this.addTransition(t.from, t.symbol, t.to);
        });
      } else if (typeof data === 'object') {
        for (const [from, symbolMap] of Object.entries(data)) {
          for (const [symbol, targets] of Object.entries(symbolMap)) {
            if (Array.isArray(targets)) {
              targets.forEach(to => this.addTransition(from, symbol, to));
            } else if (typeof targets === 'string') {
              this.addTransition(from, symbol, targets);
            }
          }
        }
      }
    }

    addState(state) {
      if (!state) return;
      this.states.add(String(state).trim());
    }

    setStartState(state) {
      const s = String(state).trim();
      this.addState(s);
      this.startState = s;
    }

    addFinalState(state) {
      const s = String(state).trim();
      this.addState(s);
      this.finalStates.add(s);
    }

    addSymbol(symbol) {
      if (symbol !== undefined && symbol !== null) {
        this.alphabet.add(String(symbol).trim());
      }
    }

    addTransition(from, symbol, to) {
      const f = String(from).trim();
      const s = String(symbol).trim();
      const t = String(to).trim();

      this.addState(f);
      if (s !== 'ε' && s !== 'eps' && s !== '') {
        this.addSymbol(s);
      }
      this.addState(t);

      if (!this.transitions.has(f)) {
        this.transitions.set(f, new Map());
      }
      const symMap = this.transitions.get(f);
      if (!symMap.has(s)) {
        symMap.set(s, new Set());
      }
      symMap.get(s).add(t);
    }

    getTransitionsFrom(state, symbol) {
      const f = String(state).trim();
      const s = String(symbol).trim();
      if (!this.transitions.has(f)) return [];
      const symMap = this.transitions.get(f);
      if (!symMap.has(s)) return [];
      return Array.from(symMap.get(s));
    }

    /**
     * Returns the single deterministic target state for (state, symbol), or null if none
     */
    getDeterministicTarget(state, symbol) {
      const targets = this.getTransitionsFrom(state, symbol);
      return targets.length > 0 ? targets[0] : null;
    }

    /**
     * Checks if this automaton is completely defined (no missing transitions for any symbol in alphabet)
     */
    isComplete() {
      for (const state of this.states) {
        for (const sym of this.alphabet) {
          const targets = this.getTransitionsFrom(state, sym);
          if (!targets || targets.length !== 1) {
            return false;
          }
        }
      }
      return true;
    }

    /**
     * Find any missing transitions across (state, symbol)
     */
    getMissingTransitions() {
      const missing = [];
      for (const state of this.states) {
        for (const sym of this.alphabet) {
          const targets = this.getTransitionsFrom(state, sym);
          if (!targets || targets.length === 0) {
            missing.push({ state, symbol: sym });
          }
        }
      }
      return missing;
    }

    /**
     * Automatically completes DFA with a Trap / Dead State 'qd' if any transitions are missing.
     * Returns a new complete Automaton.
     */
    completeWithDeadState(deadStateName = 'qd') {
      const clone = this.clone();
      const missing = clone.getMissingTransitions();

      if (missing.length === 0) {
        return { automaton: clone, addedDeadState: false, missingCount: 0 };
      }

      // Ensure dead state name doesn't collide
      let actualDead = deadStateName;
      let counter = 1;
      while (clone.states.has(actualDead)) {
        actualDead = `${deadStateName}_${counter++}`;
      }

      clone.addState(actualDead);

      // Point all missing transitions to dead state
      missing.forEach(({ state, symbol }) => {
        clone.addTransition(state, symbol, actualDead);
      });

      // Dead state self-loops on all symbols
      clone.alphabet.forEach(sym => {
        clone.addTransition(actualDead, sym, actualDead);
      });

      return {
        automaton: clone,
        addedDeadState: true,
        deadState: actualDead,
        missingCount: missing.length
      };
    }

    /**
     * Simulates an input string step by step
     */
    simulate(inputString) {
      const input = (inputString || '').trim();
      const steps = [];

      if (!this.startState) {
        return {
          accepted: false,
          error: 'Automaton has no initial start state defined.',
          trace: []
        };
      }

      let currentState = this.startState;
      steps.push({
        step: 0,
        symbol: null,
        fromState: null,
        toState: currentState,
        isFinal: this.finalStates.has(currentState),
        description: `Start at initial state ${currentState}`
      });

      // If empty string ε
      if (input === '' || input === 'ε' || input === 'eps') {
        const isAccepted = this.finalStates.has(currentState);
        return {
          accepted: isAccepted,
          finalState: currentState,
          trace: steps,
          input: 'ε',
          message: isAccepted
            ? `Empty string ε accepted because start state ${currentState} is an accept state.`
            : `Empty string ε rejected because start state ${currentState} is not an accept state.`
        };
      }

      // Step through symbols
      for (let i = 0; i < input.length; i++) {
        const char = input[i];

        if (!this.alphabet.has(char)) {
          return {
            accepted: false,
            error: `Symbol '${char}' at index ${i} is not in the alphabet Σ = {${Array.from(this.alphabet).join(', ')}}.`,
            trace: steps,
            input
          };
        }

        const nextState = this.getDeterministicTarget(currentState, char);

        if (!nextState) {
          steps.push({
            step: i + 1,
            symbol: char,
            fromState: currentState,
            toState: null,
            isFinal: false,
            stuck: true,
            description: `No transition from ${currentState} on '${char}' (Automaton halts/rejects).`
          });

          return {
            accepted: false,
            finalState: null,
            trace: steps,
            input,
            message: `Rejected: No transition defined from state ${currentState} on symbol '${char}'.`
          };
        }

        const isFinal = this.finalStates.has(nextState);
        steps.push({
          step: i + 1,
          symbol: char,
          fromState: currentState,
          toState: nextState,
          isFinal,
          description: `δ(${currentState}, '${char}') → ${nextState}${isFinal ? ' [Accept]' : ''}`
        });

        currentState = nextState;
      }

      const isAccepted = this.finalStates.has(currentState);
      return {
        accepted: isAccepted,
        finalState: currentState,
        trace: steps,
        input,
        message: isAccepted
          ? `Accepted: String ends in final state ${currentState}.`
          : `Rejected: String ends in non-accept state ${currentState}.`
      };
    }

    /**
     * Validates automaton configuration and returns diagnostic report
     */
    validate() {
      const errors = [];
      const warnings = [];

      if (!this.startState) {
        errors.push('No start state (q0) is specified.');
      } else if (!this.states.has(this.startState)) {
        errors.push(`Start state '${this.startState}' is not listed in the set of states Q.`);
      }

      if (this.states.size === 0) {
        errors.push('State set Q cannot be empty.');
      }

      if (this.alphabet.size === 0) {
        errors.push('Alphabet Σ cannot be empty.');
      }

      this.finalStates.forEach(f => {
        if (!this.states.has(f)) {
          errors.push(`Final state '${f}' is not listed in the set of states Q.`);
        }
      });

      // Check transitions validity
      for (const [from, symMap] of this.transitions) {
        if (!this.states.has(from)) {
          errors.push(`Transition defined from state '${from}', but '${from}' is not in Q.`);
        }
        for (const [sym, targets] of symMap) {
          if (sym !== 'ε' && sym !== 'eps' && !this.alphabet.has(sym)) {
            warnings.push(`Symbol '${sym}' used in transition is not declared in alphabet Σ.`);
          }
          targets.forEach(t => {
            if (!this.states.has(t)) {
              errors.push(`Transition target '${t}' from (${from}, ${sym}) is not in Q.`);
            }
          });
        }
      }

      // Completeness check
      const missing = this.getMissingTransitions();
      if (missing.length > 0) {
        warnings.push(`DFA is incomplete: ${missing.length} missing transition(s). Completing with a dead state is recommended.`);
      }

      return {
        isValid: errors.length === 0,
        errors,
        warnings,
        isComplete: missing.length === 0,
        missingTransitions: missing
      };
    }

    clone() {
      const copy = new Automaton({
        states: Array.from(this.states),
        alphabet: Array.from(this.alphabet),
        startState: this.startState,
        finalStates: Array.from(this.finalStates),
        isDFA: this.isDFA,
        name: this.name,
        description: this.description
      });

      for (const [from, symMap] of this.transitions) {
        for (const [sym, targets] of symMap) {
          targets.forEach(to => copy.addTransition(from, sym, to));
        }
      }

      return copy;
    }

    /**
     * Exports transitions as structured lines:
     * q0, 0 -> q0
     * q0, 1 -> q1
     */
    toTransitionList() {
      const lines = [];
      const sortedStates = Array.from(this.states).sort();
      const sortedAlphabet = Array.from(this.alphabet).sort();

      sortedStates.forEach(s => {
        sortedAlphabet.forEach(sym => {
          const targets = this.getTransitionsFrom(s, sym);
          if (targets.length > 0) {
            targets.forEach(t => lines.push(`${s}, ${sym} -> ${t}`));
          }
        });
      });
      return lines.join('\n');
    }

    /**
     * Converts to JSON summary
     */
    toJSON() {
      const transitionsObj = {};
      for (const [from, symMap] of this.transitions) {
        transitionsObj[from] = {};
        for (const [sym, targets] of symMap) {
          transitionsObj[from][sym] = Array.from(targets);
        }
      }
      return {
        name: this.name,
        description: this.description,
        states: Array.from(this.states),
        alphabet: Array.from(this.alphabet),
        startState: this.startState,
        finalStates: Array.from(this.finalStates),
        isDFA: this.isDFA,
        transitions: transitionsObj
      };
    }
  }

  /**
   * Parser to build an Automaton from user inputs or forms
   */
  const DFAParser = {
    /**
     * Parse raw form inputs into an Automaton
     * @param {Object} input
     * @param {string} input.statesStr - e.g. "q0, q1, q2"
     * @param {string} input.alphabetStr - e.g. "0, 1"
     * @param {string} input.startStateStr - e.g. "q0"
     * @param {string} input.finalStatesStr - e.g. "q1, q2"
     * @param {string} input.transitionsStr - text lines e.g. "q0, 0 -> q0" or table rows
     * @param {string} input.name
     */
    parseFromStrings({ statesStr, alphabetStr, startStateStr, finalStatesStr, transitionsStr, name = 'UserDFA' }) {
      const states = (statesStr || '')
        .split(/[,;\s]+/)
        .map(s => s.trim())
        .filter(Boolean);

      const alphabet = (alphabetStr || '')
        .split(/[,;\s]+/)
        .map(s => s.trim())
        .filter(Boolean);

      const startState = (startStateStr || '').trim();

      const finalStates = (finalStatesStr || '')
        .split(/[,;\s]+/)
        .map(s => s.trim())
        .filter(Boolean);

      const dfa = new Automaton({
        states,
        alphabet,
        startState,
        finalStates,
        name
      });

      // Parse transitions string
      if (transitionsStr) {
        const lines = transitionsStr.split('\n');
        for (let line of lines) {
          line = line.trim();
          if (!line || line.startsWith('#') || line.startsWith('//')) continue;

          // Check standard format: from, sym -> to
          // or from, sym = to
          // or from sym to
          let match = line.match(/^([^,]+)[,\s]+([^->=\s]+)\s*(?:->|=)\s*(.+)$/);
          if (match) {
            const from = match[1].trim();
            const sym = match[2].trim();
            const to = match[3].trim();
            dfa.addTransition(from, sym, to);
            continue;
          }

          // Check table format with pipes: state | target_for_sym0 | target_for_sym1
          if (line.includes('|')) {
            const parts = line.split('|').map(p => p.trim()).filter(Boolean);
            if (parts.length >= 2) {
              const from = parts[0];
              // Map subsequent columns to alphabet items in order
              alphabet.forEach((sym, idx) => {
                const target = parts[idx + 1];
                if (target && target !== '-' && target !== 'none') {
                  dfa.addTransition(from, sym, target);
                }
              });
              continue;
            }
          }

          // Fallback: 3 space-separated tokens "q0 0 q1"
          const tokens = line.split(/\s+/);
          if (tokens.length >= 3) {
            dfa.addTransition(tokens[0], tokens[1], tokens[2]);
          }
        }
      }

      return dfa;
    }
  };

  window.Automaton = Automaton;
  window.DFAParser = DFAParser;
})(window);

