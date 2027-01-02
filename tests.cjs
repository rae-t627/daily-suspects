const assert = require("node:assert/strict");
require("./puzzle.js");
require("./movies.js");
require("./avatars.js");
require("./store.js");

const { randomFor, generate, solutions, explain, clash, walkthrough, validCounts, typeForDate, TYPES } = globalThis.DailyPuzzle;
const { create, newCase, countsTowardStreak, streaks } = globalThis.DailyStore;
const { movies, rotations, displayNames, movieKey, movieOptions, forDate, forPractice } = globalThis.DailyMovies;
assert.equal(new Set(movies.map(movie => `${movie.title} (${movie.year})`)).size, movies.length);
assert.throws(() => forDate("2027-02-29"), /Invalid movie schedule date/);
assert.deepEqual(displayNames(["Ellie Sattler", "Obi-Wan Kenobi", "Hope van Dyne", "Neo"]),
  ["Ellie", "Obi-Wan", "Hope", "Neo"]);
assert.deepEqual(displayNames(["Sam Gamgee", "Sam Wilson", "Sam", "Pumbaa"]),
  ["Sam Gamgee", "Sam Wilson", "Sam", "Pumbaa"]);
const fullDisplayNames = [
  "The Ancient One", "The Oracle", "Mr. Potato Head", "Agent Smith", "Doc Brown",
  "Major Strasser", "Prince Humperdinck", "Bo Peep", "Ho Yinsen", "Darth Vader", "Silver Surfer"
];
const titledNames = [...fullDisplayNames, "Mrs. Incredible", "Ms. Marvel", "Dr. Doom", "Captain America", "Iron Man"];
assert.deepEqual(displayNames(titledNames), titledNames);
assert.equal(DailyAvatars.category("Harry Potter"), "man");
assert.equal(DailyAvatars.category("Hermione Granger"), "woman");
assert.equal(DailyAvatars.category("Simba"), "lion");
assert.equal(DailyAvatars.category("Nala"), "lioness");
assert.equal(DailyAvatars.category("Pumbaa"), "warthog");
assert.equal(DailyAvatars.category("Rocket"), "raccoon");
assert.equal(DailyAvatars.category("Rex"), "dinosaur");
assert.equal(DailyAvatars.category("Silver Surfer", { year: 2007 }), "man");
assert.equal(DailyAvatars.category("Silver Surfer", { year: 2025 }), "woman");
assert.throws(() => DailyAvatars.category("Unknown character"), /Missing avatar category/);
const newMovie = { categories: { "Nova Circuit": "robot", "Harry Potter": "woman" } };
assert.equal(DailyAvatars.category("Nova Circuit", newMovie), "robot");
assert.match(DailyAvatars.render("Nova Circuit", null, newMovie), /^<svg\b.*<rect x="17" y="18" width="46" height="46".*<\/svg>$/);
assert.equal(DailyAvatars.category("Harry Potter", newMovie), "woman", "movie categories override built-in categories");
assert.equal(DailyAvatars.category("Hermione Granger", newMovie), "woman", "missing movie entries use the legacy lookup");
for (const category of ["wizard", null, undefined]) {
  assert.throws(() => DailyAvatars.category("Harry Potter", { categories: { "Harry Potter": category } }),
    /Invalid avatar category for Harry Potter/);
}
assert.equal(DailyAvatars.profile("Albus Dumbledore").hair, "#b5ada4");
assert.equal(DailyAvatars.profile("Albus Dumbledore").beard, true);
assert.equal(DailyAvatars.profile("Harry Potter").older, false);
assert.equal(DailyAvatars.profile("Hermione Granger").beard, false);
for (const name of ["Harry Potter", "Hermione Granger", "Simba", "Rocket", "Rex"]) {
  for (const [role, expected] of [
    [0, []],
    [1, ["avatar-frown", "avatar-tear", "avatar-tear"]],
    [2, ["avatar-pupils-sly", "avatar-brow-sly"]],
    [null, []]
  ]) {
    const portrait = DailyAvatars.render(name, role);
    const expressionElements = [...portrait.matchAll(/class="(avatar-[\w-]+)/g)].map(match => match[1]);
    assert.deepEqual(expressionElements, expected, `${name}, role ${role}: only the matching expression renders`);
    if (role === 0) {
      assert.notEqual(portrait, DailyAvatars.render(name, null), `${name}: the Innocent smile differs from neutral`);
    } else if (role === null) {
      assert.match(portrait, /<circle cx="31" cy="39"[^>]*><circle cx="49" cy="39"[^>]*>/, `${name}: neutral eyes`);
    }
  }
}
movies.forEach(movie => {
  assert.equal(movie.characters.length, 6);
  assert.equal(new Set(movie.characters).size, 6);
  const names = displayNames(movie.characters);
  assert.equal(new Set(names).size, 6, `${movie.title}: display names are distinct`);
  const portraits = movie.characters.map(name => DailyAvatars.render(name, null, movie));
  assert.equal(new Set(portraits).size, 6, "each character in a case has a distinct portrait");
  movie.characters.forEach(name => assert.deepEqual(DailyAvatars.profile(name, movie), DailyAvatars.profile(name, movie), "portraits are stable for the same name"));
  assert.ok(movie.setup && movie.deed && movie.ending, `${movie.title}: needs a scene, a deed and an ending`);
  assert.ok(!`${movie.setup} ${movie.deed} ${movie.ending}`.includes(movie.title), `${movie.title}: the story must not name the film`);
  assert.notEqual(forPractice(movie, () => 0), movie);
});

const dateAt = index => new Date(Date.UTC(2027, 0, 1 + index)).toISOString().slice(0, 10);
const cast = index => forDate(dateAt(index)).characters;
rotations.forEach(({ order }) => assert.equal(new Set(order).size, order.length, "a film appears once per rotation"));
assert.deepEqual([...rotations.at(-1).order].sort((a, b) => a - b), movies.map((_, index) => index), "the latest rotation includes every film");

// Pinned so a change to the generator, seeds, difficulty or film order can't silently rewrite past cases.
const pinned = {
  "2027-01-01": "tricky 012010 400 021 520 001 011 200 Iron Man 2 (2010)",
  "2027-01-03": "silent 012001 - 311 001 511 100 021 Doctor Strange (2016)",
  "2027-01-07": "gentle 100021 321 511 500 120 220 221 The Princess Bride (1987)",
  "2027-01-08": "tough 001021 320 220 100 200 510 210 Black Panther (2018)",
  "2027-02-14": "silent 001120 300 320 121 511 221 - The Fellowship of the Ring (2001)"
};
const names = ["A", "B", "C", "D", "E", "F"];
const everyLineup = solutions(Array(6).fill(null));
const typesSeen = new Set();
for (let index = 0; index < 365; index++) {
  const date = dateAt(index);
  for (const ahead of [1, 2]) {
    assert.ok(!cast(index).some(name => cast(index + ahead).includes(name)), `${date}: a character returns within two days`);
  }
  const type = typeForDate(date);
  typesSeen.add(type);
  assert.equal(type === "silent", new Date(`${date}T00:00:00Z`).getUTCDay() === 0, "the Silent Suspect is Sunday's case");
  const seed = `daily-v2-${date}`;
  const puzzle = generate(seed, type);
  const { clues, answer } = puzzle;
  if (pinned[date]) {
    const text = clues.map(clue => clue ? `${clue.target}${clue.role}${Number(clue.is)}` : "-").join(" ");
    assert.equal(`${type} ${answer.join("")} ${text} ${movieKey(forDate(date))}`, pinned[date], `${date}: published cases must not change`);
  }
  assert.deepEqual(generate(seed, type), puzzle, "daily cases must be deterministic");
  assert.deepEqual(solutions(clues), [answer], "each case must have exactly one solution");
  assert.ok(validCounts(answer));
  const spoken = clues.filter(Boolean);
  assert.equal(spoken.length, type === "silent" ? 5 : 6);
  assert.equal(new Set(spoken.map(clue => JSON.stringify(clue))).size, spoken.length, `${date}: no repeated statements`);
  clues.forEach((clue, speaker) => assert.notEqual(clue?.target, speaker));
  explain(clues, answer, names).forEach(({ role, truthful, reason }, speaker) => {
    assert.equal(role, answer[speaker]);
    if (!clues[speaker]) return assert.equal(truthful, null);
    const aboutCriminal = answer[clues[speaker].target] === 1;
    assert.equal(truthful, role === 0 || (role === 2 && !aboutCriminal), "the verdict must match the speaker's role");
    assert.equal(reason.includes(" is actually "), !truthful);
  });
  everyLineup.forEach(guess => assert.equal(clash(clues, guess, names) === null, String(guess) === String(answer), "every wrong line-up can be explained"));
  const ideas = walkthrough(clues, names).filter(line => typeof line === "object");
  assert.equal(ideas.length, TYPES[type].whatIfs, `${date}: the walkthrough matches the difficulty tag`);
  assert.ok(ideas.every(({ steps, so }) => steps.length && so));
}
assert.deepEqual([...typesSeen].sort(), Object.keys(TYPES).sort());
assert.equal(clash([{ target: 1, role: 0, is: true }, null], [2, 1], ["Ann", "Bob"]), null, "an accomplice may lie about a criminal");
assert.equal(clash([{ target: 1, role: 1, is: true }, null], [2, 1], ["Ann", "Bob"]),
  "If Ann is an accomplice and Bob is a criminal, Ann's “Bob is a criminal” would be true, but accomplices lie about criminals.");

const explained = explain([
  { target: 1, role: 1, is: true }, { target: 0, role: 0, is: false }, { target: 1, role: 1, is: false }
], [0, 1, 2], ["Bob", "Helen", "Dash"]).map(({ reason }) => reason);
assert.deepEqual(explained, [
  "",
  "Bob is actually innocent.",
  "Helen is actually a criminal."
]);
movies.forEach(movie => {
  for (let seed = 0; seed < 25; seed++) {
    const options = movieOptions(movie, randomFor(`movie-${seed}`));
    assert.deepEqual(movieOptions(movie, randomFor(`movie-${seed}`)), options, "everyone sees the same daily movie options");
    assert.equal(new Set(options.map(movieKey)).size, 4);
    assert.ok(options.includes(movie));
    options.filter(option => option !== movie).forEach(option => {
      const shared = option.characters.filter(name => movie.characters.includes(name));
      assert.ok(shared.length < 2, `${movieKey(option)} is too close to ${movieKey(movie)}`);
    });
  }
});

const page = require("node:fs").readFileSync(`${__dirname}/index.html`, "utf8");
const assets = [...page.matchAll(/(?:src|href)="([\w-]+\.(?:js|css))(?:\?v=(\d+))?"/g)];
assert.equal(assets.length, 6);
assert.ok(assets[0][2] && assets.every(([, , version]) => version === assets[0][2]), "every script and stylesheet link needs the same ?v= number");

function fakeStorage(entries = {}, { full = false } = {}) {
  const data = new Map(Object.entries(entries));
  return {
    data,
    get length() { return data.size; },
    key: index => [...data.keys()][index],
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem(key, value) {
      if (full) throw new Error("full");
      data.set(key, value);
    },
    removeItem: key => data.delete(key)
  };
}
const win = (extra = {}) => ({ seconds: 60, attempts: 0, movie: "X", late: false, ...extra });
{
  const storage = fakeStorage();
  const tabA = create(storage);
  const tabB = create(storage);
  tabA.setCase("2027-01-02", newCase("2027-01-02"));
  tabA.addWin("2027-01-02", win());
  tabB.setCase("2027-01-02", newCase("2027-01-02"));
  tabB.addWin("2027-01-02", win({ attempts: 9 }));
  assert.equal(tabB.getWin("2027-01-02").attempts, 0, "a stale tab can't replace a win");
}
{
  const storage = fakeStorage({
    "daily-suspects-v2:win:2027-01-01": "{oops",
    "daily-suspects-v2:win:2027-01-02": JSON.stringify(win()),
    "daily-suspects-v2:case:2027-01-03": JSON.stringify({ ...newCase("2027-01-03"), notes: 7, tries: [[9]], movieGuesses: null }),
    "daily-suspects-v2:case:2027-01-04": JSON.stringify({ guesses: 5 })
  });
  const store = create(storage);
  assert.deepEqual(Object.keys(store.wins()), ["2027-01-02"], "one damaged win doesn't hide the others");
  assert.equal(storage.data.get("daily-suspects-v2:damaged:win:2027-01-01"), "{oops", "damaged data is kept aside");
  assert.deepEqual(store.getCase("2027-01-03"), newCase("2027-01-03"), "damaged extras fall back to empty");
  assert.equal(store.getCase("2027-01-04"), null);
}
for (const storage of [null, fakeStorage({}, { full: true })]) {
  const store = create(storage);
  store.addWin("2027-01-02", win());
  assert.equal(store.available, false);
  assert.deepEqual(Object.keys(store.wins()), ["2027-01-02"], "play continues in memory when saving fails");
}
{
  const store = create(fakeStorage({ "daily-suspects-v1": JSON.stringify({
    history: { "2026-12-31": { seconds: 5, attempts: 1, movie: "X" }, "2027-01-01": { seconds: 5, attempts: 1 }, bad: null },
    collection: { "Iron Man (2008)": true }
  }) }));
  store.importLegacy("2027-01-01");
  assert.deepEqual(Object.keys(store.wins()), ["2026-12-31"], "today's old case isn't imported, because today's case is new");
  assert.ok(store.hasCard("Iron Man (2008)"));
}
assert.ok(countsTowardStreak("2027-01-31", "2027-01-31", "2027-02-01"), "finishing the next UTC day counts");
assert.ok(!countsTowardStreak("2027-01-31", "2027-01-31", "2027-02-02"));
assert.ok(!countsTowardStreak("2027-01-31", "2027-02-01", "2027-02-01"), "a case first opened late doesn't count");
const run = { "2027-01-01": win(), "2027-01-02": win(), "2027-01-03": win({ late: true }) };
assert.deepEqual(streaks(run, "2027-01-03"), { current: 2, longest: 2 });
assert.deepEqual(streaks(run, "2027-01-04"), { current: 0, longest: 2 }, "a late win doesn't extend a streak");
assert.equal(streaks(run, "2027-01-04", true).current, 2, "the streak waits while yesterday's case can still count");

console.log(`Checked ${movies.length} films, 365 daily cases with unique solutions, miss explanations, walkthroughs, saves and streaks.`);
