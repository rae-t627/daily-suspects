const assert = require("node:assert/strict");
require("./puzzle.js");
require("./movies.js");
require("./avatars.js");

const { randomFor, generate, solutions, explain } = globalThis.DailyPuzzle;
const { movies, displayNames, movieKey, movieOptions, forDate, forPractice } = globalThis.DailyMovies;
assert.equal(new Set(movies.map(movie => `${movie.title} (${movie.year})`)).size, movies.length);
assert.equal(forDate("2026-12-30").title, "The Incredibles", "existing daily cases must not change");
assert.equal(forDate("2026-12-31").title, "Avengers: Age of Ultron");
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
  assert.ok(movie.setup, "every movie needs an original scene");
  assert.notEqual(forPractice(movie, () => 0), movie);
});
const legacyDecember = [
  "Pirates of the Caribbean: The Curse of the Black Pearl (2003)", "Toy Story (1995)",
  "Casablanca (1942)", "Knives Out (2019)", "The Lion King (1994)", "The Incredibles (2004)"
];
const expandedCycle = [
  "Avengers: Age of Ultron (2015)", "Avengers: Infinity War (2018)", "Avengers: Endgame (2019)",
  "Iron Man (2008)", "Iron Man 2 (2010)", "Iron Man 3 (2013)", "Fantastic Four (2005)",
  "Fantastic Four: Rise of the Silver Surfer (2007)", "Fantastic Four (2015)", "The Fantastic Four: First Steps (2025)",
  "Thor: Ragnarok (2017)", "Captain America: Civil War (2016)", "Black Panther (2018)", "Guardians of the Galaxy (2014)",
  "Doctor Strange (2016)", "Ant-Man (2015)", "Spider-Man: Homecoming (2017)", "Jurassic Park (1993)",
  "Star Wars: A New Hope (1977)", "The Princess Bride (1987)", "The Matrix (1999)", "The Fellowship of the Ring (2001)",
  "Harry Potter and the Philosopher's Stone (2001)", "The Avengers (2012)", "Back to the Future (1985)", ...legacyDecember
];
for (let index = 0; index < 365; index++) {
  const date = new Date(Date.UTC(2026, 11, 25 + index)).toISOString().slice(0, 10);
  const nextDate = new Date(Date.UTC(2026, 11, 26 + index)).toISOString().slice(0, 10);
  const movie = forDate(date);
  const expectedMovie = index < legacyDecember.length
    ? legacyDecember[index] : expandedCycle[(index - legacyDecember.length) % expandedCycle.length];
  assert.equal(`${movie.title} (${movie.year})`, expectedMovie, `${date}: the daily movie must not change`);
  assert.notEqual(movie, forDate(nextDate), "consecutive days must have different movies");
  const seed = `daily-v1-${date}`;
  const puzzle = generate(seed);
  assert.deepEqual(generate(seed), puzzle, "daily cases must be deterministic");
  assert.deepEqual(solutions(puzzle.clues), [puzzle.answer], "each case must have exactly one solution");
  assert.deepEqual(puzzle.answer.slice().sort((a, b) => a - b), [0, 0, 0, 1, 1, 2]);
  puzzle.clues.forEach((clue, speaker) => assert.notEqual(clue.target, speaker));
  if (index % 30 === 0) {
    explain(puzzle.clues, puzzle.answer).forEach((alternatives, suspect) => {
      assert.equal(alternatives.length, 2);
      alternatives.forEach(({ role, counts }) => {
        assert.notEqual(role, puzzle.answer[suspect]);
        counts.forEach((count, clueCount) => {
          assert.equal(count, solutions(puzzle.clues.slice(0, clueCount)).filter(candidate => candidate[suspect] === role).length);
          if (clueCount < counts.length - 1) assert.ok(count > 0);
        });
        assert.equal(counts[counts.length - 1], 0);
      });
    });
  }
}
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
console.log(`Checked ${movies.length} casts, avatar categories and expressions, and 365 unchanged daily movie selections with unique puzzle solutions and correct role counts.`);
