/**
 * Node.js Algorithm Verification Test Suite for Language Lab
 */

// Mock browser window
global.window = global;

require('./dfa.js');
require('./automata.js');
require('./cfg.js');
require('./quiz.js');

let passCount = 0;
let failCount = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`[PASS] ${testName}`);
    passCount++;
  } else {
    console.error(`[FAIL] ${testName}`);
    failCount++;
  }
}

console.log('--- 1. Testing DFA Parsing & String Simulation ---');
const dfaA = window.DFAParser.parseFromStrings({
  statesStr: 'q0, q1',
  alphabetStr: '0, 1',
  startStateStr: 'q0',
  finalStatesStr: 'q0',
  transitionsStr: 'q0, 0 -> q1\nq0, 1 -> q0\nq1, 0 -> q0\nq1, 1 -> q1',
  name: 'EvenZeros'
});

assert(dfaA.states.size === 2, 'DFA A has 2 states');
assert(dfaA.alphabet.size === 2, 'DFA A has alphabet {0, 1}');
assert(dfaA.simulate('11').accepted === true, 'Simulate "11" on EvenZeros: accepted');
assert(dfaA.simulate('0').accepted === false, 'Simulate "0" on EvenZeros: rejected');
assert(dfaA.simulate('00').accepted === true, 'Simulate "00" on EvenZeros: accepted');
assert(dfaA.simulate('10101').accepted === true, 'Simulate "10101" on EvenZeros: accepted');

console.log('\n--- 2. Testing Automata Completeness & Dead State Insertion ---');
const partialDFA = window.DFAParser.parseFromStrings({
  statesStr: 'p0, p1',
  alphabetStr: 'a, b',
  startStateStr: 'p0',
  finalStatesStr: 'p1',
  transitionsStr: 'p0, a -> p1', // missing p0 on b, and all p1 transitions
  name: 'PartialDFA'
});

assert(partialDFA.isComplete() === false, 'Detects incomplete DFA');
const completed = partialDFA.completeWithDeadState('qd');
assert(completed.addedDeadState === true, 'Dead state was added');
assert(completed.automaton.isComplete() === true, 'Completed automaton is now fully defined');

console.log('\n--- 3. Testing Product Construction: Union (A ∪ B) ---');
const dfaB = window.DFAParser.parseFromStrings({
  statesStr: 's0, s1',
  alphabetStr: '0, 1',
  startStateStr: 's0',
  finalStatesStr: 's1',
  transitionsStr: 's0, 0 -> s0\ns0, 1 -> s1\ns1, 0 -> s0\ns1, 1 -> s1',
  name: 'EndsWithOne'
});

const unionRes = window.AutomataOperations.union(dfaA, dfaB);
const unionDFA = unionRes.resultDFA;

assert(unionRes.isRegular === true, 'Union is regular');
// Even zeros OR ends with 1
// "100" has even zeros (accepted)
// "01" has odd zeros but ends with 1 (accepted)
// "0" has odd zeros and ends with 0 (rejected)
assert(unionDFA.simulate('100').accepted === true, 'Union accepts "100" (even 0s)');
assert(unionDFA.simulate('01').accepted === true, 'Union accepts "01" (ends with 1)');
assert(unionDFA.simulate('0').accepted === false, 'Union rejects "0" (neither)');

console.log('\n--- 4. Testing Product Construction: Intersection (A ∩ B) ---');
const interRes = window.AutomataOperations.intersection(dfaA, dfaB);
const interDFA = interRes.resultDFA;

assert(interRes.isRegular === true, 'Intersection is regular');
// Even zeros AND ends with 1
assert(interDFA.simulate('1001').accepted === true, 'Intersection accepts "1001" (even zeros AND ends with 1)');
assert(interDFA.simulate('100').accepted === false, 'Intersection rejects "100" (even zeros but ends with 0)');
assert(interDFA.simulate('01').accepted === false, 'Intersection rejects "01" (ends with 1 but odd zeros)');

console.log('\n--- 5. Testing Complement (A\') ---');
const compRes = window.AutomataOperations.complement(dfaA);
const compDFA = compRes.resultDFA;

assert(compRes.isRegular === true, 'Complement is regular');
// Original accepted even 0s, complement must accept odd 0s!
assert(compDFA.simulate('0').accepted === true, 'Complement accepts "0" (odd zeros)');
assert(compDFA.simulate('000').accepted === true, 'Complement accepts "000" (odd zeros)');
assert(compDFA.simulate('00').accepted === false, 'Complement rejects "00" (even zeros)');
assert(compDFA.simulate('111').accepted === false, 'Complement rejects "111" (0 zeros is even)');

console.log('\n--- 6. Testing Concatenation (A · B) ---');
const concatRes = window.AutomataOperations.concatenation(dfaA, dfaB);
const concatDFA = concatRes.resultDFA;

assert(concatRes.isRegular === true, 'Concatenation is regular');
// dfaA = even zeros, dfaB = ends in 1
// "001" = "00" (even 0s) + "1" (ends with 1) -> accepted
assert(concatDFA.simulate('001').accepted === true, 'Concatenation accepts "001"');
// "0" cannot be split into even zeros + ends with 1
assert(concatDFA.simulate('0').accepted === false, 'Concatenation rejects "0"');

console.log('\n--- 7. Testing Kleene Star (A*) ---');
const starRes = window.AutomataOperations.kleeneStar(dfaA);
const starDFA = starRes.resultDFA;

assert(starRes.isRegular === true, 'Kleene star is regular');
assert(starDFA.simulate('').accepted === true, 'Kleene star accepts empty string ε');

console.log('\n--- 8. Testing CFG Operations & Counterexamples ---');
const cfgA = window.CFGParser.parse('S -> a S b | ε', 'G1_AnBn');
const cfgB = window.CFGParser.parse('T -> c T d | ε', 'G2_CnDn');

const cfgUnion = window.CFGOperations.union(cfgA, cfgB);
assert(cfgUnion.isClosed === true, 'CFG union is closed');
assert(cfgUnion.resultGrammar.startSymbol === 'S_union', 'CFG union creates S_union');

const cfgConcat = window.CFGOperations.concatenation(cfgA, cfgB);
assert(cfgConcat.isClosed === true, 'CFG concatenation is closed');
assert(cfgConcat.resultGrammar.startSymbol === 'S_concat', 'CFG concatenation creates S_concat');

const cfgInter = window.CFGOperations.intersectionAnalysis(cfgA, cfgB);
assert(cfgInter.isClosed === false, 'CFG intersection is NOT closed in general');
assert(cfgInter.counterexample.resultLanguage.includes('aⁿ bⁿ cⁿ'), 'Counterexample includes a^n b^n c^n');

const cfgComp = window.CFGOperations.complementAnalysis(cfgA);
assert(cfgComp.isClosed === false, 'CFG complement is NOT closed in general');

console.log('\n--- 9. Testing Quiz Questions ---');
assert(window.QUIZ_QUESTIONS.length === 10, 'Quiz contains exactly 10 questions');
window.QUIZ_QUESTIONS.forEach((q, i) => {
  assert(q.options.length === 4, `Question ${i + 1} has 4 options`);
  assert(q.correctIndex >= 0 && q.correctIndex < 4, `Question ${i + 1} has valid correctIndex`);
  assert(typeof q.explanation === 'string' && q.explanation.length > 20, `Question ${i + 1} has detailed explanation`);
});

console.log(`\n========================================`);
console.log(`TOTAL TESTS: ${passCount + failCount}`);
console.log(`PASSED: ${passCount}`);
console.log(`FAILED: ${failCount}`);
console.log(`========================================`);

if (failCount > 0) process.exit(1);

