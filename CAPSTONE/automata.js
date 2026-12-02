/**
 * LANGUAGE LAB: THE CLOSURE OBSERVATORY
 * Automata Algebraic Operations & Powerset Subset Construction Engine
 * Implements Product Construction (Union, Intersection), Complement,
 * and Epsilon-NFA to DFA Subset Construction (Concatenation, Kleene Star).
 */

(function (window) {
  'use strict';

  const AutomataOperations = {
    /**
     * Helper: compute union of alphabets
     */
    mergeAlphabets(dfaA, dfaB) {
      const merged = new Set(dfaA.alphabet);
      if (dfaB) {
        dfaB.alphabet.forEach(s => merged.add(s));
      }
      return Array.from(merged).sort();
    },

    /**
     * Product Construction for Union (A ∪ B)
     */
    union(dfaA, dfaB) {
      return this._productConstruction(dfaA, dfaB, 'UNION');
    },

    /**
     * Product Construction for Intersection (A ∩ B)
     */
    intersection(dfaA, dfaB) {
      return this._productConstruction(dfaA, dfaB, 'INTERSECTION');
    },

    /**
     * Core Product Construction Algorithm
     */
    _productConstruction(dfaA, dfaB, operationType) {
      // 1. Synchronize alphabet
      const commonAlphabet = this.mergeAlphabets(dfaA, dfaB);

      // 2. Ensure both machines are complete on the merged alphabet
      const prepA = dfaA.clone();
      const prepB = dfaB.clone();
      commonAlphabet.forEach(s => {
        prepA.addSymbol(s);
        prepB.addSymbol(s);
      });

      const compA = prepA.completeWithDeadState('qd_A').automaton;
      const compB = prepB.completeWithDeadState('qd_B').automaton;

      const isUnion = operationType === 'UNION';
      const opSymbol = isUnion ? '∪' : '∩';
      const opName = isUnion ? 'Union' : 'Intersection';

      // 3. Explore reachable product states starting from (q0A, q0B)
      const startPair = `[${compA.startState},${compB.startState}]`;
      const pairMap = new Map(); // key: "[sA,sB]" -> { stateA, stateB }
      pairMap.set(startPair, { stateA: compA.startState, stateB: compB.startState });

      const visited = new Set();
      const queue = [startPair];

      const resultTransitions = [];
      const resultFinalStates = new Set();
      const resultStates = new Set();

      while (queue.length > 0) {
        const currentPairKey = queue.shift();
        if (visited.has(currentPairKey)) continue;
        visited.add(currentPairKey);
        resultStates.add(currentPairKey);

        const { stateA, stateB } = pairMap.get(currentPairKey);

        // Check accept condition
        const isAcceptA = compA.finalStates.has(stateA);
        const isAcceptB = compB.finalStates.has(stateB);
        const isAcceptProduct = isUnion ? (isAcceptA || isAcceptB) : (isAcceptA && isAcceptB);

        if (isAcceptProduct) {
          resultFinalStates.add(currentPairKey);
        }

        // Transitions for all symbols
        for (const sym of commonAlphabet) {
          const nextA = compA.getDeterministicTarget(stateA, sym) || compA.startState;
          const nextB = compB.getDeterministicTarget(stateB, sym) || compB.startState;
          const nextPairKey = `[${nextA},${nextB}]`;

          if (!pairMap.has(nextPairKey)) {
            pairMap.set(nextPairKey, { stateA: nextA, stateB: nextB });
          }

          resultTransitions.push({
            from: currentPairKey,
            symbol: sym,
            to: nextPairKey
          });

          if (!visited.has(nextPairKey)) {
            queue.push(nextPairKey);
          }
        }
      }

      const resultDFA = new Automaton({
        name: `${dfaA.name} ${opSymbol} ${dfaB.name}`,
        description: `${opName} of ${dfaA.name} and ${dfaB.name} via Product Construction`,
        states: Array.from(resultStates),
        alphabet: commonAlphabet,
        startState: startPair,
        finalStates: Array.from(resultFinalStates),
        transitions: resultTransitions
      });

      const explanation = isUnion
        ? `Product Construction: State pairs (q_A, q_B) where at least one state is an accept state (q_A ∈ F_A OR q_B ∈ F_B). The class of Regular Languages is closed under union.`
        : `Product Construction: State pairs (q_A, q_B) where both states are accept states (q_A ∈ F_A AND q_B ∈ F_B). The class of Regular Languages is closed under intersection.`;

      return {
        resultDFA,
        operation: opName,
        symbol: opSymbol,
        isRegular: true,
        method: 'Product Construction (M1 × M2)',
        explanation,
        statesCount: resultStates.size,
        finalCount: resultFinalStates.size,
        alphabet: commonAlphabet
      };
    },

    /**
     * Complement (A' or L̄)
     */
    complement(dfa) {
      // Step 1: Complete DFA (ensure every (state, symbol) has a transition)
      const completionResult = dfa.completeWithDeadState('qd');
      const completeDFA = completionResult.automaton;

      // Step 2: Invert accept states F_new = Q \ F_old
      const newFinalStates = new Set();
      completeDFA.states.forEach(state => {
        if (!completeDFA.finalStates.has(state)) {
          newFinalStates.add(state);
        }
      });

      const resultDFA = new Automaton({
        name: `Complement(${dfa.name})`,
        description: `Complement of ${dfa.name} (Inverted Final States after Completing DFA)`,
        states: Array.from(completeDFA.states),
        alphabet: Array.from(completeDFA.alphabet),
        startState: completeDFA.startState,
        finalStates: Array.from(newFinalStates)
      });

      // Copy transitions
      for (const [from, symMap] of completeDFA.transitions) {
        for (const [sym, targets] of symMap) {
          targets.forEach(to => resultDFA.addTransition(from, sym, to));
        }
      }

      const deadNote = completionResult.addedDeadState
        ? `Added dead/trap state '${completionResult.deadState}' to complete missing transitions before inverting.`
        : 'Automaton was already complete; no dead state required.';

      const explanation = `Complement Algorithm: 1) Verify that the DFA is fully specified (total transition function). 2) Swap accept and non-accept states: F' = Q \\ F. ${deadNote} The class of Regular Languages is closed under complement.`;

      return {
        resultDFA,
        operation: 'Complement',
        symbol: "A'",
        isRegular: true,
        method: 'DFA Completion & State Inversion',
        explanation,
        addedDeadState: completionResult.addedDeadState,
        deadStateName: completionResult.deadState || null,
        statesCount: resultDFA.states.size,
        finalCount: newFinalStates.size
      };
    },

    /**
     * Concatenation (A · B)
     * Builds an ε-NFA and converts to a deterministic DFA via Powerset Construction
     */
    concatenation(dfaA, dfaB) {
      const commonAlphabet = this.mergeAlphabets(dfaA, dfaB);

      // Create intermediate ε-NFA
      // Disambiguate state names
      const nfa = new Automaton({
        isDFA: false,
        name: `NFA_${dfaA.name}·${dfaB.name}`
      });
      commonAlphabet.forEach(s => nfa.addSymbol(s));

      const prefixA = 'A_';
      const prefixB = 'B_';

      // Add states & transitions from A
      dfaA.states.forEach(s => nfa.addState(prefixA + s));
      for (const [from, symMap] of dfaA.transitions) {
        for (const [sym, targets] of symMap) {
          targets.forEach(t => nfa.addTransition(prefixA + from, sym, prefixA + t));
        }
      }

      // Add states & transitions from B
      dfaB.states.forEach(s => nfa.addState(prefixB + s));
      for (const [from, symMap] of dfaB.transitions) {
        for (const [sym, targets] of symMap) {
          targets.forEach(t => nfa.addTransition(prefixB + from, sym, prefixB + t));
        }
      }

      const startState = prefixA + dfaA.startState;
      nfa.setStartState(startState);

      // Add ε-transitions from every final state of A to the start state of B
      const startB = prefixB + dfaB.startState;
      dfaA.finalStates.forEach(fA => {
        nfa.addTransition(prefixA + fA, 'ε', startB);
      });

      // Accept states are strictly final states of B
      // (Also include final states of A if start state of B is accepting, i.e., ε ∈ L(B))
      dfaB.finalStates.forEach(fB => {
        nfa.addFinalState(prefixB + fB);
      });

      if (dfaB.finalStates.has(dfaB.startState)) {
        dfaA.finalStates.forEach(fA => {
          nfa.addFinalState(prefixA + fA);
        });
      }

      // Convert ε-NFA to equivalent clean DFA
      const resultDFA = this.nfaToDfa(nfa, `${dfaA.name} · ${dfaB.name}`);

      return {
        resultDFA,
        intermediateNFA: nfa,
        operation: 'Concatenation',
        symbol: '·',
        isRegular: true,
        method: 'ε-NFA Construction & Powerset Subset Determinization',
        explanation: `Concatenation Algorithm: 1) Construct ε-NFA linking each accept state of M1 to the start state of M2 with an ε-transition. 2) Convert the resulting ε-NFA to an equivalent DFA using Powerset (Subset) Construction. Regular Languages are closed under concatenation.`
      };
    },

    /**
     * Kleene Star (A*)
     * Builds an ε-NFA and converts to a deterministic DFA via Powerset Construction
     */
    kleeneStar(dfaA) {
      const commonAlphabet = Array.from(dfaA.alphabet).sort();

      const nfa = new Automaton({
        isDFA: false,
        name: `NFA_(${dfaA.name})*`
      });
      commonAlphabet.forEach(s => nfa.addSymbol(s));

      const prefix = 'S_';
      dfaA.states.forEach(s => nfa.addState(prefix + s));

      for (const [from, symMap] of dfaA.transitions) {
        for (const [sym, targets] of symMap) {
          targets.forEach(t => nfa.addTransition(prefix + from, sym, prefix + t));
        }
      }

      // Add a fresh start state that is also an accept state (to accept ε)
      const freshStart = 'q_star0';
      nfa.setStartState(freshStart);
      nfa.addFinalState(freshStart);

      // ε-transition from fresh start to original start
      nfa.addTransition(freshStart, 'ε', prefix + dfaA.startState);

      // ε-transitions from all original final states back to fresh start
      dfaA.finalStates.forEach(f => {
        nfa.addFinalState(prefix + f);
        nfa.addTransition(prefix + f, 'ε', freshStart);
      });

      // Convert to DFA
      const resultDFA = this.nfaToDfa(nfa, `(${dfaA.name})*`);

      return {
        resultDFA,
        intermediateNFA: nfa,
        operation: 'Kleene Star',
        symbol: '*',
        isRegular: true,
        method: 'Fresh Start ε-Looping & Powerset Subset Construction',
        explanation: `Kleene Star Algorithm: 1) Add new start state q_star0 (accepting, to match ε). 2) Add ε-transition from q_star0 to M1 start. 3) Add ε-transitions from all accept states back to q_star0. 4) Convert ε-NFA to DFA via Powerset Construction. Regular Languages are closed under Kleene Star.`
      };
    },

    /**
     * General Powerset (Subset) Construction: converts an ε-NFA to a DFA
     */
    nfaToDfa(nfa, dfaName = 'Determinized_DFA') {
      const alphabet = Array.from(nfa.alphabet).filter(s => s !== 'ε' && s !== 'eps').sort();

      // Helper: compute ε-closure of a set of states
      const epsilonClosure = stateSet => {
        const closure = new Set(stateSet);
        const stack = Array.from(stateSet);

        while (stack.length > 0) {
          const s = stack.pop();
          const epsTargets = [...nfa.getTransitionsFrom(s, 'ε'), ...nfa.getTransitionsFrom(s, 'eps')];
          epsTargets.forEach(target => {
            if (!closure.has(target)) {
              closure.add(target);
              stack.push(target);
            }
          });
        }
        return closure;
      };

      // Helper: set to canonical sorted string key
      const setKey = set => {
        if (set.size === 0) return '∅';
        return '{' + Array.from(set).sort().join(',') + '}';
      };

      // Initial state
      const startClosure = epsilonClosure([nfa.startState]);
      const startKey = setKey(startClosure);

      const dfaStatesMap = new Map(); // key -> Set of states
      dfaStatesMap.set(startKey, startClosure);

      const dfaNameMap = new Map(); // key -> friendly name e.g. p0, p1, ...
      let stateCounter = 0;
      const getFriendlyName = key => {
        if (key === '∅') return 'qd_dead';
        if (!dfaNameMap.has(key)) {
          dfaNameMap.set(key, `p${stateCounter++}`);
        }
        return dfaNameMap.get(key);
      };

      getFriendlyName(startKey);

      const queue = [startKey];
      const visited = new Set();
      const transitions = [];
      const finalStates = new Set();

      while (queue.length > 0) {
        const currentKey = queue.shift();
        if (visited.has(currentKey)) continue;
        visited.add(currentKey);

        const currentStates = dfaStatesMap.get(currentKey);
        const friendlyCurrent = getFriendlyName(currentKey);

        // Check if any state in set is an accept state of NFA
        let isAccept = false;
        for (const s of currentStates) {
          if (nfa.finalStates.has(s)) {
            isAccept = true;
            break;
          }
        }
        if (isAccept) {
          finalStates.add(friendlyCurrent);
        }

        // Compute transitions for each symbol
        for (const sym of alphabet) {
          const moveSet = new Set();
          for (const s of currentStates) {
            const targets = nfa.getTransitionsFrom(s, sym);
            targets.forEach(t => moveSet.add(t));
          }

          const targetClosure = epsilonClosure(moveSet);
          const targetKey = setKey(targetClosure);
          const friendlyTarget = getFriendlyName(targetKey);

          if (!dfaStatesMap.has(targetKey)) {
            dfaStatesMap.set(targetKey, targetClosure);
          }

          transitions.push({
            from: friendlyCurrent,
            symbol: sym,
            to: friendlyTarget
          });

          if (!visited.has(targetKey)) {
            queue.push(targetKey);
          }
        }
      }

      const allStates = Array.from(visited).map(k => getFriendlyName(k));

      return new Automaton({
        name: dfaName,
        states: allStates,
        alphabet,
        startState: getFriendlyName(startKey),
        finalStates: Array.from(finalStates),
        transitions
      });
    },

    /**
     * Built-in Presets for instant demonstration
     */
    presets: {
      preset1: {
        title: 'Even 0s vs Ends with 1',
        description: 'L1: Strings with an even count of 0s. L2: Strings ending in 1.',
        dfaA: {
          name: 'L1 (Even 0s)',
          statesStr: 'q0, q1',
          alphabetStr: '0, 1',
          startStateStr: 'q0',
          finalStatesStr: 'q0',
          transitionsStr: `q0, 0 -> q1\nq0, 1 -> q0\nq1, 0 -> q0\nq1, 1 -> q1`
        },
        dfaB: {
          name: 'L2 (Ends in 1)',
          statesStr: 's0, s1',
          alphabetStr: '0, 1',
          startStateStr: 's0',
          finalStatesStr: 's1',
          transitionsStr: `s0, 0 -> s0\ns0, 1 -> s1\ns1, 0 -> s0\ns1, 1 -> s1`
        },
        sampleAccepted: '1001',
        sampleRejected: '0010'
      },
      preset2: {
        title: 'Divisible by 2 vs Divisible by 3',
        description: 'Binary numbers divisible by 2 vs binary numbers divisible by 3.',
        dfaA: {
          name: 'L1 (Div by 2 in binary)',
          statesStr: 'e0, e1',
          alphabetStr: '0, 1',
          startStateStr: 'e0',
          finalStatesStr: 'e0',
          transitionsStr: `e0, 0 -> e0\ne0, 1 -> e1\ne1, 0 -> e0\ne1, 1 -> e1`
        },
        dfaB: {
          name: 'L2 (Div by 3 in binary)',
          statesStr: 'r0, r1, r2',
          alphabetStr: '0, 1',
          startStateStr: 'r0',
          finalStatesStr: 'r0',
          transitionsStr: `r0, 0 -> r0\nr0, 1 -> r1\nr1, 0 -> r2\nr1, 1 -> r0\nr2, 0 -> r1\nr2, 1 -> r2`
        },
        sampleAccepted: '110', // 6 in decimal: divisible by 2 and 3!
        sampleRejected: '101' // 5 in decimal
      },
      preset3: {
        title: 'Starts with "a" vs Ends with "b"',
        description: 'L1: Strings starting with symbol a. L2: Strings ending with symbol b.',
        dfaA: {
          name: 'L1 (Starts with a)',
          statesStr: 'a0, a1, aTrap',
          alphabetStr: 'a, b',
          startStateStr: 'a0',
          finalStatesStr: 'a1',
          transitionsStr: `a0, a -> a1\na0, b -> aTrap\na1, a -> a1\na1, b -> a1\naTrap, a -> aTrap\naTrap, b -> aTrap`
        },
        dfaB: {
          name: 'L2 (Ends with b)',
          statesStr: 'b0, b1',
          alphabetStr: 'a, b',
          startStateStr: 'b0',
          finalStatesStr: 'b1',
          transitionsStr: `b0, a -> b0\nb0, b -> b1\nb1, a -> b0\nb1, b -> b1`
        },
        sampleAccepted: 'ab',
        sampleRejected: 'ba'
      },
      preset4: {
        title: 'Contains "01" vs Odd Length',
        description: 'L1: Strings containing substring "01". L2: Strings of odd total length.',
        dfaA: {
          name: 'L1 (Contains 01)',
          statesStr: 'c0, c1, c2',
          alphabetStr: '0, 1',
          startStateStr: 'c0',
          finalStatesStr: 'c2',
          transitionsStr: `c0, 0 -> c1\nc0, 1 -> c0\nc1, 0 -> c1\nc1, 1 -> c2\nc2, 0 -> c2\nc2, 1 -> c2`
        },
        dfaB: {
          name: 'L2 (Odd Length)',
          statesStr: 'len0, len1',
          alphabetStr: '0, 1',
          startStateStr: 'len0',
          finalStatesStr: 'len1',
          transitionsStr: `len0, 0 -> len1\nlen0, 1 -> len1\nlen1, 0 -> len0\nlen1, 1 -> len0`
        },
        sampleAccepted: '010',
        sampleRejected: '01'
      }
    }
  };

  window.AutomataOperations = AutomataOperations;
})(window);

