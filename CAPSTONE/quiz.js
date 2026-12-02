/**
 * LANGUAGE LAB: THE CLOSURE OBSERVATORY
 * Formal Languages & Automata Theory Assessment Module
 * 10 Rigorous Multiple-Choice Questions with Instant Explanations and Analytics Logging
 */

(function (window) {
  'use strict';

  const QUIZ_QUESTIONS = [
    {
      id: 1,
      topic: 'Regular Languages — Complement',
      question: 'To compute the complement of a Regular Language recognized by a DFA M = (Q, Σ, δ, q₀, F), which crucial preliminary step must be completed before swapping accept and non-accept states (F\' = Q \\ F)?',
      options: [
        'Convert the DFA into an ε-NFA with reversed arrows',
        'Verify that the transition function δ is total (add a Dead/Trap state for any missing transitions)',
        'Ensure the start state q₀ is already an accept state',
        'Remove all self-loop transitions from every state'
      ],
      correctIndex: 1,
      explanation: 'In order for the simple inversion of final states (F\' = Q \\ F) to correctly recognize the complement language L̄ = Σ* \\ L, the DFA transition function δ MUST be completely defined (total). If an incomplete DFA omits a transition for some symbol, strings taking that transition are implicitly rejected. Simply inverting states on an incomplete automaton would fail to accept those missing paths. Completing the DFA with a trap/dead state ensures all rejected paths reach an explicit non-accept state that becomes accepting.'
    },
    {
      id: 2,
      topic: 'Regular Languages — Product Construction',
      question: 'When performing the Product Construction M = M₁ × M₂ for the UNION (L₁ ∪ L₂) of two DFAs, which condition defines the accept state set F?',
      options: [
        'F = { (q₁, q₂) | q₁ ∈ F₁ AND q₂ ∈ F₂ }',
        'F = { (q₁, q₂) | q₁ ∈ F₁ OR q₂ ∈ F₂ }',
        'F = { (q₁, q₂) | q₁ ∉ F₁ AND q₂ ∉ F₂ }',
        'F = { (q₁, q₂) | q₁ = q₂ }'
      ],
      correctIndex: 1,
      explanation: 'By definition of set union, a string w belongs to L₁ ∪ L₂ if w ∈ L₁ or w ∈ L₂ (or both). In the product automaton M, state (q₁, q₂) reflects the simultaneous configurations of M₁ and M₂ after reading w. Therefore, (q₁, q₂) is accepting if and only if q₁ ∈ F₁ or q₂ ∈ F₂. (Intersection would require both q₁ ∈ F₁ AND q₂ ∈ F₂).'
    },
    {
      id: 3,
      topic: 'Automata Complexity — Product State Space',
      question: 'If DFA M₁ has m states and DFA M₂ has n states, what is the maximum number of states in the minimal product automaton M₁ × M₂ before reachability pruning?',
      options: [
        'm + n',
        'm · n',
        '2^(m + n)',
        'm^n'
      ],
      correctIndex: 1,
      explanation: 'The Cartesian product of state sets Q₁ and Q₂ contains exactly |Q₁| × |Q₂| = m · n state pairs. During construction, some of these state pairs may be unreachable from the initial pair (q₀₁, q₀₂) and can be pruned, but the theoretical upper bound of the product state space is m · n.'
    },
    {
      id: 4,
      topic: 'Context-Free Languages — Union Construction',
      question: 'Given two CFGs G₁ = (V₁, Σ₁, R₁, S₁) and G₂ = (V₂, Σ₂, R₂, S₂) with disjoint variable sets (V₁ ∩ V₂ = ∅), how is the grammar for the Union L(G₁) ∪ L(G₂) formally constructed?',
      options: [
        'Add production S_new → S₁ S₂',
        'Add productions S_new → S₁ | S₂ with fresh start variable S_new',
        'Swap terminals and non-terminals between G₁ and G₂',
        'CFLs are not closed under union, so no such CFG exists'
      ],
      correctIndex: 1,
      explanation: 'Context-Free Languages are closed under union. By creating a new start variable S_new ∉ (V₁ ∪ V₂) and introducing productions S_new → S₁ | S₂, any derivation immediately chooses whether to generate a string from G₁ (S_new ⇒ S₁ ⇒* w₁) or from G₂ (S_new ⇒ S₂ ⇒* w₂).'
    },
    {
      id: 5,
      topic: 'Context-Free Languages — Non-Closure under Intersection',
      question: 'Which of the following classic language pairs provides the canonical counterexample proving that Context-Free Languages are NOT closed under intersection?',
      options: [
        'L₁ = { aⁱ bⁱ | i ≥ 0 } and L₂ = { bʲ aʲ | j ≥ 0 }',
        'L₁ = { aⁱ bⁱ cʲ | i, j ≥ 0 } and L₂ = { aⁱ bʲ cʲ | i, j ≥ 0 }',
        'L₁ = { 0ⁿ 1ⁿ | n ≥ 0 } and L₂ = (0 + 1)*',
        'L₁ = { w wᴿ | w ∈ {a,b}* } and L₂ = { a* b* }'
      ],
      correctIndex: 1,
      explanation: 'Both L₁ and L₂ are context-free because a single PDA stack can count one pair of symbols while ignoring the third. However, their intersection is L₁ ∩ L₂ = { aⁿ bⁿ cⁿ | n ≥ 0 }. By the CFL Pumping Lemma, { aⁿ bⁿ cⁿ } is provably non-context-free because a single LIFO pushdown stack cannot verify equality across three independent counts simultaneously!'
    },
    {
      id: 6,
      topic: 'Context-Free Languages — De Morgan Contradiction',
      question: 'Why does the non-closure of CFLs under intersection logically imply that CFLs CANNOT be closed under complement?',
      options: [
        'Because Context-Free Grammars can never produce empty string ε',
        'By De Morgan\'s Law L₁ ∩ L₂ = (L̄₁ ∪ L̄₂)̄; since CFLs are closed under union, closure under complement would force closure under intersection',
        'Because Pushdown Automata cannot have multiple accept states',
        'Because all regular languages are context-free'
      ],
      correctIndex: 1,
      explanation: 'By De Morgan\'s Law: L₁ ∩ L₂ = Complement( Complement(L₁) ∪ Complement(L₂) ). If CFLs were closed under complement, then since they are already known to be closed under union, computing complement, then union, then complement would always result in a CFL—which would falsely imply CFLs are closed under intersection. Since intersection is NOT closed, complement CANNOT be closed.'
    },
    {
      id: 7,
      topic: 'CFL & Regular Interaction — Special Intersection',
      question: 'What is the closure property of the intersection between a Context-Free Language L_cfl and a Regular Language L_reg (i.e., L_cfl ∩ L_reg)?',
      options: [
        'It is NOT closed; it can produce an arbitrary non-context-free language',
        'It is ALWAYS Context-Free (closed)',
        'It is always Regular',
        'It is undecidable whether it belongs to any Chomsky hierarchy class'
      ],
      correctIndex: 1,
      explanation: 'Remarkably, CFLs ARE closed under intersection with Regular Languages! We can construct a cross-product between the Pushdown Automaton (PDA) for L_cfl and the DFA for L_reg. Because the DFA requires no stack memory and only updates its finite state control, the combined machine still only requires a single pushdown stack, making it a valid PDA.'
    },
    {
      id: 8,
      topic: 'Pumping Lemma for CFLs — Partition Constraints',
      question: 'According to the Pumping Lemma for Context-Free Languages, any sufficiently long string s ∈ L (|s| ≥ p) can be partitioned into s = uvxyz satisfying which condition?',
      options: [
        '|vxy| ≤ p and |vy| ≥ 1, such that u vⁱ x yⁱ z ∈ L for all i ≥ 0',
        '|uv| ≤ p and |v| ≥ 1, such that u vⁱ z ∈ L for all i ≥ 0',
        '|xyz| ≤ p and |x| = |y|',
        '|v| = |y| and |u| = |z|'
      ],
      correctIndex: 0,
      explanation: 'The CFL Pumping Lemma (derived from repetitive non-terminals in a deep parse tree) states that s = uvxyz with: 1) |vxy| ≤ p (the bounded tree branch), 2) |vy| ≥ 1 (at least one pumped piece is non-empty), and 3) u vⁱ x yⁱ z ∈ L for all i ≥ 0. Note that |uv| ≤ p applies to Regular languages, whereas CFL pumping pumps two coordinated substrings v and y simultaneously!'
    },
    {
      id: 9,
      topic: 'Computability & Undecidability of CFG',
      question: 'Why does LANGUAGE LAB provide rigorous theoretical explanations and counterexamples for general CFG intersection rather than attempting an arbitrary automated algorithmic equivalence test?',
      options: [
        'Because JavaScript cannot parse strings longer than 100 characters',
        'Because determining whether L(G₁) ∩ L(G₂) = ∅ or whether L(G₁) = L(G₂) for arbitrary CFGs is mathematically UNDECIDABLE',
        'Because CFGs do not have formal mathematical definitions',
        'Because no computer can simulate non-deterministic machines'
      ],
      correctIndex: 1,
      explanation: 'By Rice\'s Theorem and reduction from the Post Correspondence Problem (PCP), determining whether two arbitrary CFGs share any common string (L(G₁) ∩ L(G₂) = ∅) or whether their intersection is context-free is provably undecidable. Any tool claiming to decide this for arbitrary CFGs would violate fundamental computability limits. Language Lab adheres to rigorous CS principles by demonstrating verified constructive algorithms and canonical counterexamples.'
    },
    {
      id: 10,
      topic: 'Kleene Star Construction on Automata',
      question: 'When constructing the automaton for Kleene Star (L*) from a DFA M recognizing L, why is a fresh start state q_star0 introduced rather than simply making the original start state an accept state?',
      options: [
        'Because a DFA can only have one accept state',
        'To correctly accept the empty string ε without inadvertently accepting undesired strings if the original start state has incoming loop transitions',
        'Because Kleene star is not regular',
        'To invert the alphabet symbols'
      ],
      correctIndex: 1,
      explanation: 'If the original start state q₀ has incoming transitions from other states, merely making q₀ an accept state could cause the machine to erroneously accept strings not in L*. Introducing a fresh start state q_star0 (which is an accept state and has an ε-transition to q₀) guarantees that the empty string ε is accepted without altering the acceptance condition of paths that loop back to q₀.'
    }
  ];

  class QuizEngine {
    constructor(containerId) {
      this.container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
      this.questions = QUIZ_QUESTIONS;
      this.userAnswers = new Map(); // questionId -> selectedIndex
      this.isSubmitted = false;
    }

    render() {
      if (!this.container) return;
      this.container.innerHTML = '';

      const wrapper = document.createElement('div');
      wrapper.className = 'quiz-wrapper';

      // Header summary
      const header = document.createElement('div');
      header.className = 'quiz-header-card';
      header.innerHTML = `
        <div class="quiz-header-info">
          <span class="quiz-badge">10 Rigorous Questions</span>
          <h3 class="quiz-title">Automata & Closure Theory Assessment</h3>
          <p class="quiz-subtitle">Test your mastery of Regular Language algorithms, CFL closure proofs, Product Construction, and Pumping Lemma counterexamples.</p>
        </div>
        <div class="quiz-score-pill" id="quiz-live-score">
          <span class="score-label">Answered</span>
          <span class="score-value">${this.userAnswers.size} / ${this.questions.length}</span>
        </div>
      `;
      wrapper.appendChild(header);

      // Question list
      const qList = document.createElement('div');
      qList.className = 'quiz-questions-list';

      this.questions.forEach((q, qIndex) => {
        const qCard = document.createElement('div');
        qCard.className = 'quiz-question-card';
        qCard.id = `quiz-q-${q.id}`;

        const isAnswered = this.userAnswers.has(q.id);
        const selectedIdx = isAnswered ? this.userAnswers.get(q.id) : null;
        const isCorrect = selectedIdx === q.correctIndex;

        if (this.isSubmitted) {
          qCard.classList.add(isCorrect ? 'q-correct' : 'q-incorrect');
        }

        let optionsHtml = '';
        q.options.forEach((opt, optIdx) => {
          let optClass = 'quiz-option';
          if (selectedIdx === optIdx) optClass += ' selected';
          if (this.isSubmitted) {
            if (optIdx === q.correctIndex) optClass += ' correct-option';
            else if (selectedIdx === optIdx) optClass += ' wrong-option';
          }

          optionsHtml += `
            <button type="button" class="${optClass}" data-qid="${q.id}" data-oidx="${optIdx}" ${this.isSubmitted ? 'disabled' : ''}>
              <span class="opt-indicator">${String.fromCharCode(65 + optIdx)}</span>
              <span class="opt-text">${this.escapeHtml(opt)}</span>
            </button>
          `;
        });

        let explanationHtml = '';
        if (this.isSubmitted || isAnswered) {
          explanationHtml = `
            <div class="quiz-explanation ${isCorrect ? 'exp-correct' : 'exp-wrong'}" style="${this.isSubmitted || isAnswered ? 'display: block;' : 'display: none;'}">
              <div class="exp-header">
                <span class="exp-icon">${isCorrect ? '✓ Correct' : '✗ Incorrect (Explanation Below)'}</span>
              </div>
              <p class="exp-text">${this.escapeHtml(q.explanation)}</p>
            </div>
          `;
        }

        qCard.innerHTML = `
          <div class="q-meta">
            <span class="q-number">Question ${qIndex + 1} of ${this.questions.length}</span>
            <span class="q-topic">${this.escapeHtml(q.topic)}</span>
          </div>
          <h4 class="q-prompt">${this.escapeHtml(q.question)}</h4>
          <div class="quiz-options-grid">
            ${optionsHtml}
          </div>
          ${explanationHtml}
        `;

        qList.appendChild(qCard);
      });

      wrapper.appendChild(qList);

      // Quiz Action Bar
      const actions = document.createElement('div');
      actions.className = 'quiz-actions-bar';
      actions.innerHTML = `
        <button type="button" class="btn btn-outline" id="btn-quiz-reset">
          <span class="btn-icon">↺</span> Reset Quiz
        </button>
        <button type="button" class="btn btn-primary" id="btn-quiz-submit" ${this.isSubmitted ? 'disabled' : ''}>
          <span class="btn-icon">✓</span> Submit Assessment
        </button>
      `;
      wrapper.appendChild(actions);

      this.container.appendChild(wrapper);
      this.attachEventListeners();
    }

    attachEventListeners() {
      // Option clicks
      this.container.querySelectorAll('.quiz-option').forEach(btn => {
        btn.addEventListener('click', e => {
          if (this.isSubmitted) return;
          const target = e.currentTarget;
          const qid = parseInt(target.getAttribute('data-qid'), 10);
          const oidx = parseInt(target.getAttribute('data-oidx'), 10);

          this.userAnswers.set(qid, oidx);
          this.render();
        });
      });

      // Submit
      const submitBtn = this.container.querySelector('#btn-quiz-submit');
      if (submitBtn) {
        submitBtn.addEventListener('click', () => {
          this.submitQuiz();
        });
      }

      // Reset
      const resetBtn = this.container.querySelector('#btn-quiz-reset');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          this.resetQuiz();
        });
      }
    }

    submitQuiz() {
      this.isSubmitted = true;
      let score = 0;
      this.questions.forEach(q => {
        if (this.userAnswers.get(q.id) === q.correctIndex) {
          score++;
        }
      });

      if (window.StorageManager) {
        window.StorageManager.saveQuizResult(score, this.questions.length);
      }

      this.render();
      this.showResultModal(score);
    }

    resetQuiz() {
      this.userAnswers.clear();
      this.isSubmitted = false;
      this.render();
    }

    showResultModal(score) {
      const percentage = Math.round((score / this.questions.length) * 100);
      let grade = 'Formal Languages Scholar';
      let badgeClass = 'badge-cyan';
      let message = 'Outstanding theoretical mastery! You demonstrated deep comprehension of automata and closure.';

      if (percentage >= 90) {
        grade = 'Master Automatonist (Distinction)';
        badgeClass = 'badge-emerald';
      } else if (percentage >= 70) {
        grade = 'Proficient Theory Analyst';
        badgeClass = 'badge-cyan';
      } else if (percentage >= 50) {
        grade = 'Apprentice Researcher';
        badgeClass = 'badge-amber';
        message = 'Good effort! Review the in-depth explanations for questions you missed to reinforce your concepts.';
      } else {
        grade = 'Theory Explorer';
        badgeClass = 'badge-rose';
        message = 'Closure proofs and pumping lemmas can be subtle. Review the Learning Center modules and try again!';
      }

      const modalHtml = `
        <div class="result-banner">
          <div class="result-score-circle">
            <span class="score-num">${score}</span>
            <span class="score-den">/${this.questions.length}</span>
          </div>
          <div class="result-content">
            <span class="result-badge ${badgeClass}">${grade}</span>
            <h3 class="result-pct">${percentage}% Score Achieved</h3>
            <p class="result-msg">${message}</p>
          </div>
        </div>
      `;

      const liveScoreEl = document.getElementById('quiz-live-score');
      if (liveScoreEl) {
        liveScoreEl.innerHTML = `<span class="score-label">Final Score</span><span class="score-value">${score} / ${this.questions.length} (${percentage}%)</span>`;
      }

      // Scroll smoothly to top of quiz
      this.container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }
  }

  window.QuizEngine = QuizEngine;
  window.QUIZ_QUESTIONS = QUIZ_QUESTIONS;
})(window);

