(function (root) {
  "use strict";

  const ROLES = ["innocent", "criminal", "accomplice"];
  const COUNTS = [3, 2, 1];
  const SUSPECT_COUNT = 6;
  const MAX_DRAWS = 50000;

  // whatIfs is the fewest "suppose X is..." guesses a solver must rule out.
  const TYPES = {
    gentle: { label: "Gentle", whatIfs: 0 },
    tricky: { label: "Tricky", whatIfs: 1 },
    tough: { label: "Tough", whatIfs: 2 },
    silent: { label: "Silent Suspect", whatIfs: 1, silent: true }
  };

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

  function fits(speakerRole, targetRole, clue) {
    const truth = (targetRole === clue.role) === clue.is;
    return truth === (speakerRole === 0 || (speakerRole === 2 && targetRole !== 1));
  }

  function consistent(assignment, speaker, clue) {
    return !clue || fits(assignment[speaker], assignment[clue.target], clue);
  }

  function solutions(clues) {
    return ALL_ASSIGNMENTS.filter(assignment => clues.every((clue, speaker) => consistent(assignment, speaker, clue)));
  }

  function validCounts(assignment) {
    return COUNTS.every((count, role) => assignment.filter(value => value === role).length === count);
  }

  const described = role => ["innocent", "a criminal", "an accomplice"][role];
  const quoted = (clue, names) => `“${names[clue.target]} is ${clue.is ? "" : "not "}${described(clue.role)}”`;

  // Why a wrong line-up fails, using only the player's own roles so the answer stays hidden.
  function clash(clues, guess, names) {
    const speaker = clues.findIndex((clue, index) => !consistent(guess, index, clue));
    if (speaker < 0) return null;
    const clue = clues[speaker];
    return `If ${names[speaker]} is ${described(guess[speaker])} and ${names[clue.target]} is ${described(guess[clue.target])}, ` +
      `${names[speaker]}'s ${quoted(clue, names)} ${brokenRule(guess[speaker], guess[clue.target])}`;
  }

  function brokenRule(speakerRole, targetRole) {
    if (speakerRole === 0) return "would be a lie, but innocents never lie.";
    if (speakerRole === 1) return "would be true, but criminals always lie.";
    return targetRole === 1 ? "would be true, but accomplices lie about criminals."
      : "would be a lie, but accomplices only lie about criminals.";
  }

  function explain(clues, answer, names) {
    return clues.map((clue, speaker) => {
      const role = answer[speaker];
      if (!clue) return { role, truthful: null, reason: "Only one role fits." };
      const targetRole = answer[clue.target];
      const truthful = (targetRole === clue.role) === clue.is;
      const reason = !truthful ? `${names[clue.target]} is actually ${described(targetRole)}.`
        : role === 2 ? `${names[clue.target]} isn't a criminal.` : "";
      return { role, truthful, reason };
    });
  }

  // The solver tracks the roles each suspect could still have as bits: innocent 1, criminal 2, accomplice 4.
  const ANY_ROLE = Array(SUSPECT_COUNT).fill(7);
  const isSettled = mask => (mask & (mask - 1)) === 0;
  const isSolved = domains => domains.every(mask => mask && isSettled(mask));
  const rolesIn = mask => [0, 1, 2].filter(role => mask >> role & 1);
  const sameDomains = (a, b) => a.every((mask, index) => mask === b[index]);

  // Steps 0-5 use that suspect's statement; steps 6-8 use the role counts. Returns null on a contradiction.
  function applyStep(step, domains, clues) {
    const next = domains.slice();
    if (step < SUSPECT_COUNT) {
      const clue = clues[step];
      if (!clue) return next;
      let speakerMask = 0;
      let targetMask = 0;
      for (const speakerRole of rolesIn(domains[step])) {
        for (const targetRole of rolesIn(domains[clue.target])) {
          if ((speakerRole === 2 && targetRole === 2) || !fits(speakerRole, targetRole, clue)) continue;
          speakerMask |= 1 << speakerRole;
          targetMask |= 1 << targetRole;
        }
      }
      next[step] = speakerMask;
      next[clue.target] = targetMask;
      return speakerMask ? next : null;
    }
    const role = step - SUSPECT_COUNT;
    const bit = 1 << role;
    const found = domains.filter(mask => mask === bit).length;
    const possible = domains.filter(mask => mask & bit).length;
    if (found > COUNTS[role] || possible < COUNTS[role]) return null;
    return next.map(mask => {
      if (!(mask & bit) || mask === bit) return mask;
      if (found === COUNTS[role]) return mask & ~bit;
      return possible === COUNTS[role] ? bit : mask;
    });
  }

  function propagate(domains, clues, log = []) {
    let changed = true;
    while (changed) {
      changed = false;
      for (let step = 0; step < SUSPECT_COUNT + ROLES.length; step++) {
        const next = applyStep(step, domains, clues);
        if (!next) {
          log.push(step);
          return null;
        }
        if (!sameDomains(next, domains)) {
          log.push(step);
          domains = next;
          changed = true;
        }
      }
    }
    return domains;
  }

  const without = (domains, suspect, role) => domains.map((mask, index) => index === suspect ? mask & ~(1 << role) : mask);
  const supposing = (domains, suspect, role) => domains.map((mask, index) => index === suspect ? 1 << role : mask);

  function refutations(domains, clues) {
    const found = [];
    domains.forEach((mask, suspect) => {
      if (isSettled(mask)) return;
      rolesIn(mask).forEach(role => {
        const steps = [];
        if (!propagate(supposing(domains, suspect, role), clues, steps)) found.push({ suspect, role, steps });
      });
    });
    return found;
  }

  function whatIfsNeeded(start, clues) {
    let frontier = new Map([[String(start), start]]);
    for (let count = 0; frontier.size; count++) {
      const next = new Map();
      for (const domains of frontier.values()) {
        if (isSolved(domains)) return count;
        for (const { suspect, role } of refutations(domains, clues)) {
          const result = propagate(without(domains, suspect, role), clues);
          next.set(String(result), result);
        }
      }
      frontier = next;
    }
    return Infinity;
  }

  function isVaried(clues) {
    const spoken = clues.filter(Boolean);
    const forms = new Map();
    for (const clue of spoken) {
      const form = `${clue.role}${clue.is}`;
      forms.set(form, (forms.get(form) || 0) + 1);
      if (forms.get(form) > 2) return false;
    }
    return new Set(spoken.map(clue => `${clue.target}${clue.role}${clue.is}`)).size === spoken.length &&
      new Set(spoken.map(clue => clue.target)).size >= 4;
  }

  function neededClues(clues) {
    return clues.filter((clue, speaker) => clue &&
      solutions(clues.map((other, index) => index === speaker ? null : other)).length > 1).length;
  }

  function typeForDate(date) {
    if (new Date(`${date}T00:00:00Z`).getUTCDay() === 0) return "silent";
    return rolledType(randomFor(`level-v2-${date}`)());
  }

  function typeForPractice(random = Math.random) {
    return random() < 1 / 7 ? "silent" : rolledType(random());
  }

  function rolledType(roll) {
    return roll < .3 ? "gentle" : roll < .75 ? "tricky" : "tough";
  }

  function generate(seed, type = "tricky") {
    const { whatIfs, silent } = TYPES[type];
    const random = randomFor(seed);
    const pick = count => Math.floor(random() * count);
    for (let draw = 0; draw < MAX_DRAWS; draw++) {
      const answer = ALL_ASSIGNMENTS[pick(ALL_ASSIGNMENTS.length)];
      const quiet = silent ? pick(SUSPECT_COUNT) : -1;
      const clues = answer.map((speakerRole, speaker) => {
        const target = (speaker + 1 + pick(SUSPECT_COUNT - 1)) % SUSPECT_COUNT;
        const role = pick(ROLES.length);
        const truthful = speakerRole === 0 || (speakerRole === 2 && answer[target] !== 1);
        return speaker === quiet ? null : { target, role, is: (answer[target] === role) === truthful };
      });
      if (!isVaried(clues) || (silent && !clues.some(clue => clue?.target === quiet))) continue;
      if (solutions(clues).length !== 1 || neededClues(clues) < 4) continue;
      const start = propagate(ANY_ROLE, clues);
      if (sameDomains(start, ANY_ROLE) || whatIfsNeeded(start, clues) !== whatIfs) continue;
      return { seed, type, clues, answer: answer.slice() };
    }
    throw new Error("Unable to generate a unique case for this seed.");
  }

  // Runs a proof, calling visit for each step. Returns null if any step doesn't follow.
  function replay(proof, clues, visit = () => {}) {
    let domains = ANY_ROLE;
    for (const step of proof) {
      if (typeof step === "number") {
        const next = applyStep(step, domains, clues);
        if (!next) return null;
        visit({ kind: "step", step, before: domains, after: next });
        domains = next;
        continue;
      }
      const { suspect, role } = step;
      if (!(domains[suspect] >> role & 1) || isSettled(domains[suspect])) return null;
      visit({ kind: "suppose", suspect, role });
      let trial = supposing(domains, suspect, role);
      let refuted = false;
      for (const inner of step.steps) {
        const next = applyStep(inner, trial, clues);
        visit({ kind: next ? "step" : "clash", step: inner, before: trial, after: next, supposed: true });
        if (!next) {
          refuted = true;
          break;
        }
        trial = next;
      }
      if (!refuted) return null;
      domains = without(domains, suspect, role);
      visit({ kind: "refuted", suspect, role, after: domains });
    }
    return domains;
  }

  function proves(proof, clues) {
    const result = replay(proof, clues);
    return Boolean(result) && isSolved(result);
  }

  function shortened(proof, clues) {
    let changed = true;
    while (changed) {
      changed = false;
      for (let index = proof.length - 1; index >= 0; index--) {
        const shorter = proof.filter((_, other) => other !== index);
        if (proves(shorter, clues)) {
          proof = shorter;
          changed = true;
          continue;
        }
        if (typeof proof[index] === "number") continue;
        for (let inner = proof[index].steps.length - 1; inner >= 0; inner--) {
          const trimmed = proof.slice();
          trimmed[index] = { ...proof[index], steps: proof[index].steps.filter((_, other) => other !== inner) };
          if (proves(trimmed, clues)) {
            proof = trimmed;
            changed = true;
          }
        }
      }
    }
    return proof;
  }

  const proofLength = proof => proof.reduce((total, step) => total + (typeof step === "number" ? 1 : 1 + step.steps.length), 0);

  function findProof(clues) {
    let proof = [];
    let domains = propagate(ANY_ROLE, clues, proof);
    while (!isSolved(domains)) {
      const needed = whatIfsNeeded(domains, clues);
      let best;
      for (const idea of refutations(domains, clues)) {
        const after = [];
        const result = propagate(without(domains, idea.suspect, idea.role), clues, after);
        if (whatIfsNeeded(result, clues) !== needed - 1) continue;
        const candidate = [...proof, idea, ...after];
        const length = isSolved(result) ? proofLength(shortened(candidate, clues)) : idea.steps.length;
        if (!best || length < best.length) best = { length, candidate, result };
      }
      proof = best.candidate;
      domains = best.result;
    }
    return shortened(proof, clues);
  }

  const PLURALS = ["innocents", "criminals", "accomplices"];
  const NUMBERS = ["no", "one", "two", "three", "four", "five", "six"];
  const theRole = role => ["innocent", "a criminal", "the accomplice"][role];
  const listed = items => items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

  // Returns sentences, with each "what if" as { suppose, steps, so }.
  function walkthrough(clues, names) {
    const lines = [];
    let idea;
    const learned = (before, after) => listed(after.flatMap((mask, index) => {
      if (mask === before[index]) return [];
      return [isSettled(mask) ? `${names[index]} must be ${theRole(rolesIn(mask)[0])}`
        : `${names[index]} can't be ${listed(rolesIn(before[index] & ~mask).map(theRole)).replace(" and ", " or ")}`];
    }));

    function statementStep(speaker, before, after) {
      const clue = clues[speaker];
      const quote = quoted(clue, names);
      const speakerRole = isSettled(before[speaker]) ? rolesIn(before[speaker])[0] : null;
      const targetRole = isSettled(before[clue.target]) ? rolesIn(before[clue.target])[0] : null;
      const result = learned(before, after);
      if (speakerRole === 0) return `${names[speaker]} is innocent, so ${quote} is true: ${result}.`;
      if (speakerRole === 1) return `${names[speaker]} is a criminal, so ${quote} is a lie: ${result}.`;
      if (speakerRole === 2) return `${names[speaker]} is the accomplice and only lies about criminals. For ${quote} to fit, ${result}.`;
      if (targetRole !== null) {
        const truth = (targetRole === clue.role) === clue.is;
        return `${names[clue.target]} is ${theRole(targetRole)}, so ${names[speaker]}'s ${quote} is ${truth ? "true" : "a lie"}: ${result}.`;
      }
      const speakerChanged = before[speaker] !== after[speaker];
      if (!speakerChanged) return `${names[speaker]} says ${quote}. Either way, ${result}.`;
      if (before[clue.target] === after[clue.target] && !isSettled(after[speaker])) {
        return `${result}: ${quote} wouldn't fit.`;
      }
      return `${names[speaker]} says ${quote}. The only fit: ${result}.`;
    }

    function countStep(role, before, after) {
      const bit = 1 << role;
      const found = before.filter(mask => mask === bit).length;
      if (found === COUNTS[role]) {
        const opening = role === 2 ? "The accomplice is found" : role === 1 ? "Both criminals are found" : "All three innocents are found";
        const settled = after.map((mask, index) => mask !== before[index] && isSettled(mask) ? mask : before[index]);
        const result = sameDomains(settled, before) ? "" : `: ${learned(before, settled)}`;
        return `${opening}${result}.`;
      }
      const possible = names.filter((_, index) => before[index] & bit);
      return role === 2 ? `Only ${possible[0]} can be the accomplice.`
        : `Only ${listed(possible)} can be ${PLURALS[role]}.`;
    }

    function clashStep(step, before) {
      if (step < SUSPECT_COUNT) {
        const clue = clues[step];
        if (isSettled(before[step]) && isSettled(before[clue.target]) && before[step] + before[clue.target] !== 8) {
          return `Then ${names[step]}'s ${quoted(clue, names)} ${brokenRule(rolesIn(before[step])[0], rolesIn(before[clue.target])[0])}`;
        }
        return `But then ${names[step]}'s ${quoted(clue, names)} can't fit, whoever is lying.`;
      }
      const role = step - SUSPECT_COUNT;
      const found = before.filter(mask => mask === 1 << role).length;
      if (found > COUNTS[role]) {
        return `But that makes ${NUMBERS[found]} ${PLURALS[role]}, and there ${COUNTS[role] > 1 ? "are" : "is"} only ${NUMBERS[COUNTS[role]]}.`;
      }
      const possible = before.filter(mask => mask >> role & 1).length;
      return role === 2 ? "But then nobody could be the accomplice."
        : `But that leaves only ${NUMBERS[possible]} possible ${possible === 1 ? ROLES[role] : PLURALS[role]}, and there are ${NUMBERS[COUNTS[role]]}.`;
    }

    replay(findProof(clues), clues, ({ kind, step, suspect, role, before, after, supposed }) => {
      if (kind === "suppose") {
        idea = { suppose: `What if ${names[suspect]} is ${theRole(role)}?`, steps: [] };
        lines.push(idea);
      } else if (kind === "refuted") {
        const left = rolesIn(after[suspect]);
        idea.so = `So ${names[suspect]} isn't ${theRole(role)}${left.length === 1 ? ` and must be ${theRole(left[0])}` : ""}.`;
      } else if (kind === "clash") {
        idea.steps.push(clashStep(step, before));
      } else if (!sameDomains(before, after)) {
        const line = step < SUSPECT_COUNT ? statementStep(step, before, after) : countStep(step - SUSPECT_COUNT, before, after);
        (supposed ? idea.steps : lines).push(line);
      }
    });
    return lines;
  }

  root.DailyPuzzle = {
    ROLES, COUNTS, TYPES, SUSPECT_COUNT, randomFor, generate, solutions, validCounts, explain, clash, walkthrough,
    typeForDate, typeForPractice
  };
})(typeof globalThis === "undefined" ? window : globalThis);
