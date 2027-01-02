(function (root) {
  "use strict";

  const movies = [
    { title: "Jurassic Park", year: 1993, setup: "A field journal has vanished just before the park opens.",
      deed: "hid the field journal", ending: "It was under the picnic blanket, pressed flat next to a very large leaf.",
      cast: { "Alan Grant": "man", "Ellie Sattler": "woman", "Ian Malcolm": "man", "John Hammond": "man", "Lex Murphy": "woman", "Tim Murphy": "man" } },
    { title: "Star Wars: A New Hope", year: 1977, setup: "A flight plan goes missing before an interstellar departure.",
      deed: "took the flight plan", ending: "It had been folded into a surprisingly good paper glider.",
      cast: { "Luke Skywalker": "man", "Leia Organa": "woman", "Han Solo": "man", "Obi-Wan Kenobi": "man", "Darth Vader": "man", "C-3PO": "robot" } },
    { title: "The Princess Bride", year: 1987, setup: "A sealed invitation disappears on the eve of a royal gathering.",
      deed: "pocketed the sealed invitation", ending: "The seal was unbroken, but the cake menu had been copied out in full.",
      cast: { "Buttercup": "woman", "Westley": "man", "Inigo Montoya": "man", "Fezzik": "man", "Vizzini": "man", "Prince Humperdinck": "man" } },
    { title: "The Matrix", year: 1999, setup: "An unexpected message arrives, then disappears from the screen.",
      deed: "deleted the message", ending: "It only said that lunch had been moved to one o'clock.",
      cast: { "Neo": "man", "Trinity": "woman", "Morpheus": "man", "Agent Smith": "man", "Cypher": "man", "The Oracle": "woman" } },
    { title: "The Fellowship of the Ring", year: 2001, setup: "A marked trail map is missing from the traveling party's packs.",
      deed: "walked off with the trail map", ending: "It was found wrapped around a wedge of cheese, a few crumbs short of a full route.",
      cast: { "Frodo Baggins": "man", "Sam Gamgee": "man", "Gandalf": "man", "Aragorn": "man", "Legolas": "man", "Gimli": "man" } },
    { title: "Harry Potter and the Philosopher's Stone", year: 2001, setup: "A handwritten library pass has gone missing between classes.",
      deed: "borrowed the library pass", ending: "It turned up as a bookmark, in a book that was already three weeks late.",
      cast: { "Harry Potter": "man", "Hermione Granger": "woman", "Ron Weasley": "man", "Albus Dumbledore": "man", "Severus Snape": "man", "Draco Malfoy": "man" } },
    { title: "The Avengers", year: 2012, setup: "A team briefing starts without its very important guest list.",
      deed: "made off with the guest list", ending: "Two names had been added in pencil, both of them for the snacks table.",
      cast: { "Tony Stark": "man", "Steve Rogers": "man", "Natasha Romanoff": "woman", "Bruce Banner": "man", "Thor": "man", "Loki": "man" } },
    { title: "Back to the Future", year: 1985, setup: "Someone has misplaced the schedule for a very unusual trip.",
      deed: "hid the trip schedule", ending: "It was found right on time, which nobody could quite explain.",
      cast: { "Marty McFly": "man", "Doc Brown": "man", "Lorraine Baines": "woman", "George McFly": "man", "Biff Tannen": "man", "Jennifer Parker": "woman" } },
    { title: "Pirates of the Caribbean: The Curse of the Black Pearl", year: 2003, setup: "A handwritten harbor map has disappeared from the table.",
      deed: "swiped the harbor map", ending: "The X on it turned out to mark the nearest bakery.",
      cast: { "Jack Sparrow": "man", "Elizabeth Swann": "woman", "Will Turner": "man", "Hector Barbossa": "man", "James Norrington": "man", "Joshamee Gibbs": "man" } },
    { title: "Toy Story", year: 1995, setup: "The playroom's favorite game piece is nowhere to be found.",
      deed: "hid the favorite game piece", ending: "It was behind the sofa, guarding a lost sock.",
      cast: { "Woody": "man", "Buzz Lightyear": "man", "Bo Peep": "woman", "Rex": "dinosaur", "Hamm": "pig", "Mr. Potato Head": "potato" } },
    { title: "Casablanca", year: 1942, setup: "A dinner reservation book vanishes during a busy evening.",
      deed: "took the reservation book", ending: "Somebody had quietly given themselves the table by the piano.",
      cast: { "Rick Blaine": "man", "Ilsa Lund": "woman", "Victor Laszlo": "man", "Louis Renault": "man", "Sam": "man", "Major Strasser": "man" } },
    { title: "Knives Out", year: 2019, setup: "A note has disappeared from the drawing room mantelpiece.",
      deed: "removed the note from the mantelpiece", ending: "It was a reminder to dust the mantelpiece.",
      cast: { "Benoit Blanc": "man", "Marta Cabrera": "woman", "Ransom Drysdale": "man", "Linda Drysdale": "woman", "Walt Thrombey": "man", "Meg Thrombey": "woman" } },
    { title: "The Lion King", year: 1994, setup: "The plans for a gathering have disappeared from their hiding place.",
      deed: "dug up the gathering plans", ending: "They were returned slightly chewed, with one very good suggestion added.",
      cast: { "Simba": "lion", "Nala": "lioness", "Mufasa": "lion", "Scar": "lion", "Timon": "meerkat", "Pumbaa": "warthog" } },
    { title: "The Incredibles", year: 2004, setup: "A family game night is missing one very important invitation.",
      deed: "hid the game night invitation", ending: "They only wanted to pick the first game.",
      cast: { "Bob Parr": "man", "Helen Parr": "woman", "Violet Parr": "woman", "Dash Parr": "man", "Frozone": "man", "Edna Mode": "woman" } },
    { title: "Avengers: Age of Ultron", year: 2015, setup: "A training-room access card has vanished before practice.",
      deed: "took the training-room card", ending: "The room was unlocked the whole time.",
      cast: { "Tony Stark": "man", "Steve Rogers": "man", "Natasha Romanoff": "woman", "Wanda Maximoff": "woman", "Pietro Maximoff": "man", "Ultron": "robot" } },
    { title: "Avengers: Infinity War", year: 2018, setup: "A meeting location has been erased from the team calendar.",
      deed: "erased the meeting location", ending: "Everyone met by the coffee machine anyway.",
      cast: { "Tony Stark": "man", "Steve Rogers": "man", "Thor": "man", "Gamora": "woman", "Peter Quill": "man", "Thanos": "man" } },
    { title: "Avengers: Endgame", year: 2019, setup: "A carefully organized team checklist is suddenly incomplete.",
      deed: "tore a strip off the team checklist", ending: "The missing item was 'bring the checklist'.",
      cast: { "Tony Stark": "man", "Steve Rogers": "man", "Natasha Romanoff": "woman", "Clint Barton": "man", "Scott Lang": "man", "Nebula": "woman" } },
    { title: "Iron Man", year: 2008, setup: "A workshop sketch has disappeared from the drafting table.",
      deed: "lifted the workshop sketch", ending: "It came back with a cup holder drawn on, and the idea was kept.",
      cast: { "Tony Stark": "man", "Pepper Potts": "woman", "James Rhodes": "man", "Obadiah Stane": "man", "Ho Yinsen": "man", "J.A.R.V.I.S.": "robot" } },
    { title: "Iron Man 2", year: 2010, setup: "A demonstration schedule has gone missing backstage.",
      deed: "hid the demonstration schedule", ending: "They had hoped to go on second, after the nerves wore off.",
      cast: { "Tony Stark": "man", "Pepper Potts": "woman", "James Rhodes": "man", "Natasha Romanoff": "woman", "Ivan Vanko": "man", "Justin Hammer": "man" } },
    { title: "Iron Man 3", year: 2013, setup: "A package label has vanished from the workshop desk.",
      deed: "peeled off the package label", ending: "It was stuck to a sleeve all along.",
      cast: { "Tony Stark": "man", "Pepper Potts": "woman", "James Rhodes": "man", "Happy Hogan": "man", "Maya Hansen": "woman", "Aldrich Killian": "man" } },
    { title: "Fantastic Four", year: 2005, setup: "An experiment's observation notes have gone missing.",
      deed: "took the observation notes", ending: "The last page read: 'Observed: someone keeps reading my notes.'",
      cast: { "Reed Richards": "man", "Sue Storm": "woman", "Johnny Storm": "man", "Ben Grimm": "man", "Victor Von Doom": "man", "Alicia Masters": "woman" } },
    { title: "Fantastic Four: Rise of the Silver Surfer", year: 2007, setup: "Someone moved the seating plan for a special gathering.",
      deed: "rearranged the seating plan", ending: "Everyone agreed the new table plan was better.",
      cast: { "Reed Richards": "man", "Sue Storm": "woman", "Johnny Storm": "man", "Ben Grimm": "man", "Victor Von Doom": "man", "Silver Surfer": "man" } },
    { title: "Fantastic Four", year: 2015, setup: "A lab notebook disappears just before the team meets.",
      deed: "slipped away with the lab notebook", ending: "It was being used to prop open the lab door.",
      cast: { "Reed Richards": "man", "Sue Storm": "woman", "Johnny Storm": "man", "Ben Grimm": "man", "Victor Von Doom": "man", "Franklin Storm": "man" } },
    { title: "The Fantastic Four: First Steps", year: 2025, setup: "A studio cue card has vanished before the cameras roll.",
      deed: "hid the studio cue card", ending: "The line was improvised, and it got the biggest laugh of the night.",
      cast: { "Reed Richards": "man", "Sue Storm": "woman", "Johnny Storm": "man", "Ben Grimm": "man", "Silver Surfer": "woman", "H.E.R.B.I.E.": "robot" } },
    { title: "Thor: Ragnarok", year: 2017, setup: "A visitor's pass has disappeared from a crowded arena.",
      deed: "palmed the visitor's pass", ending: "They had simply wanted a better seat.",
      cast: { "Thor": "man", "Loki": "man", "Hela": "woman", "Valkyrie": "woman", "Bruce Banner": "man", "Korg": "man" } },
    { title: "Captain America: Civil War", year: 2016, setup: "A meeting agenda has gone missing before the discussion begins.",
      deed: "made the meeting agenda disappear", ending: "The discussion finished an hour early without it.",
      cast: { "Steve Rogers": "man", "Tony Stark": "man", "Bucky Barnes": "man", "Natasha Romanoff": "woman", "T'Challa": "man", "Sam Wilson": "man" } },
    { title: "Black Panther", year: 2018, setup: "The plans for a community celebration are missing a page.",
      deed: "kept a page of the celebration plans", ending: "It was the dance list, and one song had been underlined twice.",
      cast: { "T'Challa": "man", "Shuri": "woman", "Okoye": "woman", "Nakia": "woman", "Erik Killmonger": "man", "M'Baku": "man" } },
    { title: "Guardians of the Galaxy", year: 2014, setup: "A handwritten playlist has disappeared during a long journey.",
      deed: "took the handwritten playlist", ending: "Track seven had been crossed out with real feeling.",
      cast: { "Peter Quill": "man", "Gamora": "woman", "Drax": "man", "Rocket": "raccoon", "Groot": "tree", "Yondu": "man" } },
    { title: "Doctor Strange", year: 2016, setup: "A bookmark has vanished from a well-used library book.",
      deed: "pulled out the bookmark", ending: "Somebody then had to read the whole chapter again, and enjoyed it.",
      cast: { "Stephen Strange": "man", "Wong": "man", "Christine Palmer": "woman", "The Ancient One": "woman", "Mordo": "man", "Kaecilius": "man" } },
    { title: "Ant-Man", year: 2015, setup: "A tiny set of workshop notes has gone missing.",
      deed: "carried off the tiny workshop notes", ending: "They had been in plain sight, for anyone with a magnifying glass.",
      cast: { "Scott Lang": "man", "Hope van Dyne": "woman", "Hank Pym": "man", "Luis": "man", "Darren Cross": "man", "Cassie Lang": "woman" } },
    { title: "Spider-Man: Homecoming", year: 2017, setup: "The sign-up sheet for a school event has disappeared.",
      deed: "took the sign-up sheet", ending: "It came back with six new names for the talent show.",
      cast: { "Peter Parker": "man", "Ned Leeds": "man", "Michelle Jones": "woman", "May Parker": "woman", "Tony Stark": "man", "Adrian Toomes": "man" } },
  ].map(({ cast, ...movie }) => ({ ...movie, characters: Object.keys(cast), categories: cast }));

  const scheduled = {
    // "YYYY-MM-DD": "Movie Title (Year)"
  };
  // Catalog positions, ordered so films that share characters or a genre stay apart.
  // Never edit a published order: add a new one with a future start date instead.
  const rotations = [
    { start: "2027-01-01", order: [18, 1, 28, 25, 3, 27, 2, 26, 19, 5, 10, 14, 29, 4, 23, 13, 16, 20, 11, 30, 21, 12, 15, 9, 8, 6, 0, 22, 17, 7, 24] },
  ];
  const moviesByTitleAndYear = new Map(movies.map(movie => [movieKey(movie), movie]));
  const dayMilliseconds = 86400000;

  const fullNamePrefixes = new Set([
    "a", "an", "the", "mr", "mrs", "ms", "dr", "doc", "agent", "major",
    "prince", "captain", "darth", "iron", "silver", "bo", "ho"
  ]);

  function displayNames(characters) {
    const firstWords = characters.map(name => name.split(/\s+/, 1)[0]);
    const firstWordKeys = firstWords.map(word => word.toLowerCase());
    const counts = new Map();
    for (const key of firstWordKeys) counts.set(key, (counts.get(key) || 0) + 1);
    return characters.map((name, index) => {
      const key = firstWordKeys[index];
      return counts.get(key) === 1 && !fullNamePrefixes.has(key.replace(/\.$/, "")) ? firstWords[index] : name;
    });
  }

  function forDate(date) {
    const time = Date.parse(`${date}T00:00:00Z`);
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) {
      throw new Error("Invalid movie schedule date. Use YYYY-MM-DD.");
    }
    if (Object.hasOwn(scheduled, date)) {
      const movie = moviesByTitleAndYear.get(scheduled[date]);
      if (!movie) throw new Error(`Unknown scheduled movie for ${date}: ${scheduled[date]}.`);
      return movie;
    }

    let era = rotations.length - 1;
    while (era > 0 && date < rotations[era].start) era--;
    const { start, order } = rotations[era];
    const position = (time - Date.parse(`${start}T00:00:00Z`)) / dayMilliseconds;
    return movies[order[((position % order.length) + order.length) % order.length]];
  }

  function forPractice(previous, random = Math.random) {
    const choices = movies.filter(movie => movie !== previous);
    return choices[Math.floor(random() * choices.length)];
  }

  function movieKey(movie) {
    return `${movie.title} (${movie.year})`;
  }

  // Sequels often feature each other's whole cast, so films sharing two or more
  // listed characters are never offered together; one shared face is a fair decoy.
  function movieOptions(answer, random = Math.random) {
    const shuffled = items => items.map(movie => ({ movie, order: random() }))
      .sort((a, b) => a.order - b.order).map(({ movie }) => movie);
    const shared = movie => movie.characters.filter(name => answer.characters.includes(name)).length;
    // Match franchise films with franchise films so the answer isn't the odd one out.
    const inFranchise = movie => movies.some(other => other !== movie && other.characters.some(name => movie.characters.includes(name)));
    const similarity = movie => shared(movie) * 2 + (inFranchise(movie) === inFranchise(answer) ? 1 : 0);
    const decoys = shuffled(movies.filter(movie => movie.title !== answer.title && shared(movie) < 2))
      .sort((a, b) => similarity(b) - similarity(a)).slice(0, 3);
    return shuffled([answer, ...decoys]);
  }

  root.DailyMovies = { movies, rotations, displayNames, movieKey, movieOptions, forDate, forPractice };
})(typeof globalThis === "undefined" ? window : globalThis);
