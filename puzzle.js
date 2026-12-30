(function (root) {
  "use strict";

  const ROLES = ["innocent", "criminal", "accomplice"];
  const COUNTS = [3, 2, 1];
  const SUSPECT_COUNT = 6;

  function assignments() {
    const results = [];
    function visit(current, counts) {
      if (current.length === SUSPECT_COUNT) {
        results.push(current);
        return;
      }
      counts.forEach((count, role) => {
        if (count) {
          const next = counts.slice();
          next[role]--;
          visit(current.concat(role), next);
        }
      });
    }
    visit([], COUNTS);
    return results;
  }
  const ALL_ASSIGNMENTS = assignments();

  function randomFor(seed) {
    let state = 2166136261;
    for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
    return function () {
      state = (state + 0x6d2b79f5) | 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(items, random) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function consistent(assignment, speaker, clue) {
    const truth = (assignment[clue.target] === clue.role) === clue.is;
    const speakerRole = assignment[speaker];
    return truth === (speakerRole === 0 || (speakerRole === 2 && assignment[clue.target] !== 1));
  }

  function solutions(clues) {
    return ALL_ASSIGNMENTS.filter(assignment => clues.every((clue, speaker) => consistent(assignment, speaker, clue)));
  }

  function explain(clues, answer) {
    return answer.map((correctRole, suspect) => ROLES.map((_, role) => {
      if (role === correctRole) return null;
      const counts = [];
      for (let count = 0; count <= clues.length; count++) {
        counts.push(solutions(clues.slice(0, count)).filter(assignment => assignment[suspect] === role).length);
        if (counts[count] === 0) return { role, counts };
      }
      throw new Error("Cannot explain a case that has multiple solutions.");
    }).filter(Boolean));
  }

  function generate(seed) {
    const random = randomFor(seed);
    for (let attempt = 0; attempt < 1000; attempt++) {
      const answer = ALL_ASSIGNMENTS[Math.floor(random() * ALL_ASSIGNMENTS.length)];
      const clues = Array(SUSPECT_COUNT);
      let remaining = ALL_ASSIGNMENTS;
      for (const speaker of shuffle([0, 1, 2, 3, 4, 5], random)) {
        const options = [];
        for (let target = 0; target < SUSPECT_COUNT; target++) {
          if (target === speaker) continue;
          for (let role = 0; role < ROLES.length; role++) {
            for (const is of [true, false]) {
              const clue = { target, role, is };
              if (consistent(answer, speaker, clue)) {
                options.push({ clue, remaining: remaining.filter(candidate => consistent(candidate, speaker, clue)) });
              }
            }
          }
        }
        const shuffled = shuffle(options, random);
        shuffled.sort((a, b) => a.remaining.length - b.remaining.length);
        const best = shuffled[0];
        clues[speaker] = best.clue;
        remaining = best.remaining;
      }
      if (remaining.length === 1) return { seed, clues, answer: answer.slice() };
    }
    throw new Error("Unable to generate a unique case for this seed.");
  }

  root.DailyPuzzle = { ROLES, SUSPECT_COUNT, randomFor, generate, solutions, explain };
})(typeof globalThis === "undefined" ? window : globalThis);
