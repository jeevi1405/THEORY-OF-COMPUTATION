/**
 * LANGUAGE LAB: THE CLOSURE OBSERVATORY
 * Context-Free Grammar (CFG) Engine & CFL Closure Property Verifier
 * Implements CFG parsing, actual grammar constructions (Union, Concatenation),
 * undecidability-safe theoretical verification, and rigorous Counterexample analysis.
 */

(function (window) {
  'use strict';

  class ContextFreeGrammar {
    constructor(config = {}) {
      this.name = config.name || 'Grammar';
      this.variables = new Set(config.variables || []);
      this.terminals = new Set(config.terminals || []);
      this.startSymbol = config.startSymbol || 'S';
      // productions: Map<variable, Array<string>> where each production is a sequence of symbols
      this.productions = new Map();
      this.description = config.description || '';

      if (config.productions) {
        this.loadProductions(config.productions);
      }
    }

    loadProductions(data) {
      this.productions.clear();
      if (typeof data === 'object' && !Array.isArray(data)) {
        for (const [v, prods] of Object.entries(data)) {
          this.variables.add(v);
          if (!this.productions.has(v)) this.productions.set(v, []);
          const list = Array.isArray(prods) ? prods : [prods];
          list.forEach(p => this.productions.get(v).push(String(p).trim()));
        }
      }
    }

    addProduction(variable, derivation) {
      const v = String(variable).trim();
      const d = String(derivation).trim();
      this.variables.add(v);
      if (!this.productions.has(v)) {
        this.productions.set(v, []);
      }
      this.productions.get(v).push(d);

      // Infer terminals from derivation
      for (const ch of d) {
        if (/[a-z0-9+#*()]/.test(ch) && ch !== 'ε' && ch !== 'e') {
          this.terminals.add(ch);
        }
      }
    }

    getProductionsList() {
      const list = [];
      for (const [v, prods] of this.productions) {
        const uniqueProds = Array.from(new Set(prods));
        list.push(`${v} → ${uniqueProds.join(' | ')}`);
      }
      return list;
    }

    clone(prefix = '') {
      const copy = new ContextFreeGrammar({
        name: this.name,
        description: this.description,
        startSymbol: prefix ? prefix + this.startSymbol : this.startSymbol,
        variables: Array.from(this.variables).map(v => prefix ? prefix + v : v),
        terminals: Array.from(this.terminals)
      });

      for (const [v, prods] of this.productions) {
        const newV = prefix ? prefix + v : v;
        prods.forEach(p => {
          let newP = p;
          if (prefix) {
            // Replace variable references with prefixed variable
            this.variables.forEach(origV => {
              const regex = new RegExp(`\\b${origV}\\b|(?<![a-zA-Z])${origV}(?![a-zA-Z])`, 'g');
              newP = newP.replace(regex, prefix + origV);
            });
          }
          copy.addProduction(newV, newP);
        });
      }

      return copy;
    }

    toFormattedString() {
      return this.getProductionsList().join('\n');
    }
  }

  const CFGParser = {
    /**
     * Parses rules in formats like:
     * S -> a S b | ε
     * A -> 0 A 1 | 0 1
     */
    parse(text, name = 'Grammar') {
      const lines = (text || '').split('\n');
      const grammar = new ContextFreeGrammar({ name });
      let firstVar = null;

      lines.forEach(line => {
        let l = line.trim();
        if (!l || l.startsWith('#') || l.startsWith('//')) return;

        // Matches: LHS -> RHS or LHS := RHS
        const match = l.match(/^([A-Za-z0-9_']+)\s*(?:->|→|:=|=)\s*(.+)$/);
        if (match) {
          const lhs = match[1].trim();
          const rhs = match[2].trim();
          if (!firstVar) firstVar = lhs;

          // Split RHS by pipe |
          const alts = rhs.split('|').map(a => a.trim()).filter(Boolean);
          alts.forEach(alt => {
            const cleanAlt = (alt === 'ε' || alt === 'eps' || alt === 'lambda' || alt === "''" || alt === '""') ? 'ε' : alt;
            grammar.addProduction(lhs, cleanAlt);
          });
        }
      });

      if (firstVar) {
        grammar.startSymbol = firstVar;
      }

      return grammar;
    }
  };

  const CFGOperations = {
    /**
     * CFL Closure Property Reference Table
     */
    closureTable: [
      {
        operation: 'Union (L1 ∪ L2)',
        isClosed: true,
        statusBadge: 'CLOSED',
        badgeClass: 'badge-closed',
        constructionType: 'Constructive Algorithm',
        brief: 'Always closed. Construct new start symbol S_new → S1 | S2.'
      },
      {
        operation: 'Concatenation (L1 · L2)',
        isClosed: true,
        statusBadge: 'CLOSED',
        badgeClass: 'badge-closed',
        constructionType: 'Constructive Algorithm',
        brief: 'Always closed. Construct new start symbol S_new → S1 S2.'
      },
      {
        operation: 'Kleene Star (L*)',
        isClosed: true,
        statusBadge: 'CLOSED',
        badgeClass: 'badge-closed',
        constructionType: 'Constructive Algorithm',
        brief: 'Always closed. Construct new start symbol S_new → S_new S1 | ε.'
      },
      {
        operation: 'Intersection (L1 ∩ L2)',
        isClosed: false,
        statusBadge: 'NOT CLOSED',
        badgeClass: 'badge-not-closed',
        constructionType: 'Counterexample Disproof',
        brief: 'NOT closed in general. E.g., {aⁱbⁱcʲ} ∩ {aⁱbʲcʲ} = {aⁿbⁿcⁿ} (Non-CFL).'
      },
      {
        operation: 'Complement (L̄)',
        isClosed: false,
        statusBadge: 'NOT CLOSED',
        badgeClass: 'badge-not-closed',
        constructionType: 'De Morgan Contradiction',
        brief: 'NOT closed in general. If closed, L1 ∩ L2 = (L1̄ ∪ L2̄)̄ would force intersection closure!'
      },
      {
        operation: 'Intersection with Regular Language (L_cfl ∩ L_reg)',
        isClosed: true,
        statusBadge: 'CLOSED (Special)',
        badgeClass: 'badge-special',
        constructionType: 'PDA × DFA Product Machine',
        brief: 'CFLs ARE closed under intersection with Regular Languages via Pushdown × DFA cross-product.'
      }
    ],

    /**
     * CFL Union Construction
     * S_new -> S1 | S2
     */
    union(cfgA, cfgB) {
      // Disambiguate variable names in B by adding suffix or prefix
      const safeA = cfgA.clone('A_');
      const safeB = cfgB.clone('B_');

      const startSymbol = 'S_union';
      const resultGrammar = new ContextFreeGrammar({
        name: `${cfgA.name} ∪ ${cfgB.name}`,
        description: `Union of Context-Free Grammars via fresh start rule`,
        startSymbol
      });

      // Add fresh start rule: S_union -> S1 | S2
      resultGrammar.addProduction(startSymbol, safeA.startSymbol);
      resultGrammar.addProduction(startSymbol, safeB.startSymbol);

      // Copy all productions from A
      for (const [v, prods] of safeA.productions) {
        prods.forEach(p => resultGrammar.addProduction(v, p));
      }

      // Copy all productions from B
      for (const [v, prods] of safeB.productions) {
        prods.forEach(p => resultGrammar.addProduction(v, p));
      }

      return {
        resultGrammar,
        operation: 'Union',
        symbol: '∪',
        isClosed: true,
        proofType: 'Constructive Mathematical Proof',
        explanation: `Let G1 = (V1, Σ1, R1, S1) and G2 = (V2, Σ2, R2, S2). Rename variables such that V1 ∩ V2 = ∅. Introduce a fresh start symbol S_union ∉ V1 ∪ V2. Define productions R = R1 ∪ R2 ∪ { S_union → S1 | S2 }. Any string generated by G1 starts with S_union ⇒ S1 ⇒* w, and any string generated by G2 starts with S_union ⇒ S2 ⇒* w. Hence, L(G_union) = L(G1) ∪ L(G2). Context-Free Languages are strictly closed under union.`,
        addedRules: [`${startSymbol} → ${safeA.startSymbol} | ${safeB.startSymbol}`]
      };
    },

    /**
     * CFL Concatenation Construction
     * S_new -> S1 S2
     */
    concatenation(cfgA, cfgB) {
      const safeA = cfgA.clone('A_');
      const safeB = cfgB.clone('B_');

      const startSymbol = 'S_concat';
      const resultGrammar = new ContextFreeGrammar({
        name: `${cfgA.name} · ${cfgB.name}`,
        description: `Concatenation of Context-Free Grammars via fresh start rule`,
        startSymbol
      });

      // Add fresh start rule: S_concat -> S1 S2
      resultGrammar.addProduction(startSymbol, `${safeA.startSymbol} ${safeB.startSymbol}`);

      for (const [v, prods] of safeA.productions) {
        prods.forEach(p => resultGrammar.addProduction(v, p));
      }
      for (const [v, prods] of safeB.productions) {
        prods.forEach(p => resultGrammar.addProduction(v, p));
      }

      return {
        resultGrammar,
        operation: 'Concatenation',
        symbol: '·',
        isClosed: true,
        proofType: 'Constructive Mathematical Proof',
        explanation: `Let G1 and G2 be CFGs with disjoint variable sets. Introduce a fresh start symbol S_concat and add the production S_concat → S1 S2. A derivation yields S_concat ⇒ S1 S2 ⇒* w1 w2 where w1 ∈ L(G1) and w2 ∈ L(G2). Hence, L(G_concat) = L(G1) · L(G2). Context-Free Languages are strictly closed under concatenation.`,
        addedRules: [`${startSymbol} → ${safeA.startSymbol} ${safeB.startSymbol}`]
      };
    },

    /**
     * CFL Intersection Analysis (Theoretical Verification & Counterexample)
     * Why general CFL intersection is NOT closed and why decision is undecidable.
     */
    intersectionAnalysis(cfgA, cfgB) {
      return {
        operation: 'Intersection',
        symbol: '∩',
        isClosed: false,
        proofType: 'Pumping Lemma Counterexample Disproof & Undecidability Theorem',
        statusHeadline: 'Context-Free Languages are NOT closed under intersection.',
        criticalTheorem: 'Theorem: The intersection of two Context-Free Languages is not necessarily context-free.',
        counterexample: {
          lang1: 'L₁ = { aⁱ bⁱ cʲ | i, j ≥ 0 }',
          lang1Grammar: 'S₁ → AB\nA → aAb | ε\nB → cB | ε',
          lang1Type: 'Context-Free (PDA matches number of a\'s with b\'s, ignores c\'s)',
          lang2: 'L₂ = { aⁱ bʲ cʲ | i, j ≥ 0 }',
          lang2Grammar: 'S₂ → CD\nC → aC | ε\nD → bDc | ε',
          lang2Type: 'Context-Free (PDA ignores a\'s, matches number of b\'s with c\'s)',
          resultLanguage: 'L₁ ∩ L₂ = { aⁿ bⁿ cⁿ | n ≥ 0 }',
          resultProperty: 'NON Context-Free (Requires coordinating 3 independent counters: impossible with a single LIFO stack)',
          pumpingLemmaProof: `Using the Pumping Lemma for Context-Free Languages:
1. Assume L = { aⁿ bⁿ cⁿ | n ≥ 0 } is context-free with pumping length p.
2. Select string s = aᵖ bᵖ cᵖ ∈ L, where |s| = 3p ≥ p.
3. By the lemma, s can be partitioned into uvxyz such that:
   - |vxy| ≤ p
   - |vy| ≥ 1
   - u vⁱ x yⁱ z ∈ L for all i ≥ 0.
4. Because |vxy| ≤ p, the substring vxy cannot contain all three symbols (a, b, and c) simultaneously.
5. Pumping v and y (e.g. i = 2 or i = 0) will change the counts of at most two symbols while leaving the third unchanged.
6. Thus, u v² x y² z ∉ L, establishing a contradiction.
7. Therefore, L₁ ∩ L₂ is not context-free.`
        },
        regularExceptionNote: 'Crucial Exception: If one of the languages is Regular (RL), the intersection L_cfl ∩ L_reg IS ALWAYS Context-Free. This is proven by constructing the product of a Pushdown Automaton (PDA) and a Deterministic Finite Automaton (DFA).',
        undecidabilityWarning: 'Architectural Note: Determining whether the intersection of two arbitrary CFGs is empty (L(G₁) ∩ L(G₂) = ∅) or context-free is mathematically UNDECIDABLE (proven via reduction from the Post Correspondence Problem). Therefore, formal systems exhibit theoretical counterexamples rather than attempting impossible algorithmic equivalence tests.'
      };
    },

    /**
     * CFL Complement Analysis (Theoretical Verification & De Morgan Disproof)
     */
    complementAnalysis(cfgA) {
      return {
        operation: 'Complement',
        symbol: "L̄",
        isClosed: false,
        proofType: 'De Morgan Indirect Proof by Contradiction',
        statusHeadline: 'Context-Free Languages are NOT closed under complement.',
        criticalTheorem: 'Theorem: The complement of a Context-Free Language is not necessarily context-free.',
        deMorganProof: `Proof by Contradiction via De Morgan's Laws:
1. We know CFLs are closed under UNION (L₁ ∪ L₂ is always CFL).
2. De Morgan's Law states:
   L₁ ∩ L₂ = (L₁̄ ∪ L₂̄)̄
3. If CFLs were closed under complement:
   - Since L₁ and L₂ are CFLs, their complements L₁̄ and L₂̄ would be CFLs.
   - Since CFLs are closed under union, (L₁̄ ∪ L₂̄) would be a CFL.
   - Taking the complement again, (L₁̄ ∪ L₂̄)̄ would also have to be a CFL!
4. However, that would imply CFLs are closed under INTERSECTION.
5. But we have already proven that CFLs are NOT closed under intersection (e.g. {aⁿbⁿcⁿ}).
6. Contradiction! Hence, Context-Free Languages cannot be closed under complement.`,
        secondCounterexample: {
          title: 'Direct Non-Context-Free Complement Example',
          text: 'Consider the language of duplicate words: L_dup = { w w | w ∈ {a, b}* }. L_dup is famously NON-context-free (cannot match the first half with the second half using a single pushdown stack). Surprisingly, its complement L_dup̄ = { w | w is not of the form uu } IS Context-Free! Conversely, the complement of L_dup̄ (which is L_dup) is not context-free, proving non-closure.'
        }
      };
    },

    /**
     * Built-in CFG Presets
     */
    presets: {
      cfg1: {
        title: 'Classic {aⁿbⁿ} and {cᵐdᵐ}',
        description: 'L1: Equal a\'s and b\'s. L2: Equal c\'s and d\'s.',
        cfgA: `S -> a S b | ε`,
        cfgB: `T -> c T d | ε`
      },
      cfg2: {
        title: 'Classic Counterexample {aⁱbⁱcʲ} and {aⁱbʲcʲ}',
        description: 'Two CFLs whose intersection produces {aⁿbⁿcⁿ} (Non-CFL).',
        cfgA: `S -> A B\nA -> a A b | ε\nB -> c B | ε`,
        cfgB: `S -> C D\nC -> a C | ε\nD -> b D c | ε`
      },
      cfg3: {
        title: 'Palindromes and Even Length Strings',
        description: 'L1: Palindromes over {0, 1}. L2: Strings of even length.',
        cfgA: `S -> 0 S 0 | 1 S 1 | 0 | 1 | ε`,
        cfgB: `S -> 0 0 S | 0 1 S | 1 0 S | 1 1 S | ε`
      },
      cfg4: {
        title: 'Balanced Parentheses & Expressions',
        description: 'Dyck language of well-nested parentheses.',
        cfgA: `S -> ( S ) | S S | ε`,
        cfgB: `T -> [ T ] | T T | ε`
      }
    }
  };

  window.ContextFreeGrammar = ContextFreeGrammar;
  window.CFGParser = CFGParser;
  window.CFGOperations = CFGOperations;
})(window);

