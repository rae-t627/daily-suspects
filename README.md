# Daily Suspects

A dependency-free, mobile-friendly daily deduction game. Open `index.html` in a browser, or serve this folder with any static web server.

## How it plays

Six movie characters each make a statement. Three are innocent (always tell the truth), two are criminals (always lie) and one is the accomplice (lies only when the statement is about a criminal). Every case has exactly one solution, and no movie knowledge is needed.

- **Daily case:** everyone gets the same case each UTC day, with a new one at 00:00 UTC. Films rotate in an order that keeps shared characters and superhero films apart.
- **Difficulty tag:** each day is randomly Gentle (solvable step by step), Tricky (needs one "what if?") or Tough (needs two). The tag measures logic steps, not how hard a case feels. Every Sunday is a Silent Suspect case: one person says nothing, so six roles come from five statements.
- **Warm-up:** first-time players are offered a guided three-person case. It can be skipped, and replayed from How to play.
- **Tips:** a player's first case highlights each control in turn with a short explanation. How to play can replay them while a case is open.
- **Tools:** mark statements true or false with Theory, and press and hold a role (or right-click it, or press X) to cross it off. Submit unlocks only when the line-up has the right role counts.
- **Misses:** the first miss in a case explains one contradiction in the player's own line-up. Later misses offer this through "Why?". Repeating a line-up doesn't count again.
- **Results:** a first-try solve is an "Airtight case". The copied result shows one row per try, with green squares for how many roles were right (not which ones), and a link to that exact case. It never includes the film title or a local file path.
- **After solving:** the answer shows who did it, whether each statement was true, and a step-by-step way to work it out. Guessing the film is an optional side quest.

Time counts only while the case is on screen. Past cases can be opened from Stats or with `?case=YYYY-MM-DD`; future dates can't. An open case is never replaced at midnight. A case counts toward the streak if it was opened on its own UTC day and solved by the end of the next one. Practice doesn't affect statistics, but does unlock cards.

Progress is saved in browser local storage, with a separate entry for each case, win and card, so one damaged entry or an old tab can't erase the rest. Clearing site data or changing browsers clears or separates progress. Clipboard access may need HTTPS or localhost.

Avatars are original illustrations, not film or actor likenesses. Roles, statements and stories are invented for the game.

## Files

- `puzzle.js`: case generator, difficulty, miss explanations and walkthroughs
- `movies.js`: film catalog and daily order
- `store.js`: saved progress and streak rules
- `avatars.js`, `app.js`, `index.html`, `styles.css`: the interface

When you publish a change to any script or the stylesheet, raise the `?v=` number on all six links in `index.html`. Otherwise browsers can mix old cached files with new ones, which can stop the game from loading.

Changing the generator, its seeds, the difficulty roll or a published film order changes past cases. The tests pin sample cases to catch this. Once the game has players, add a new version that starts on a future date instead.

## Adding a new movie

1. In `movies.js`, append a movie with its `title`, `year`, an original `setup`, a `deed` that follows the criminals' names ("hid the field journal"), a one-line `ending`, and a `cast` mapping six distinct full names to avatar categories in display order. The story must not name the film. Use `man`, `woman`, `robot`, `tree`, `pig`, `potato`, `lion`, `lioness`, `warthog`, `dinosaur`, `raccoon`, or `meerkat`. No `avatars.js` edit is needed.
2. Append a `rotations` entry with a future UTC `start` and an `order` listing every catalog position once. Keep films that share characters at least three days apart. Never reorder the catalog or edit a published order. Optionally add a future `"YYYY-MM-DD": "Movie Title (Year)"` entry to `scheduled` for a one-day pick.
3. Raise the `?v=` numbers in `index.html`, run `node tests.cjs`, then commit and push to your connected static host. Publish the project root without a build step.
