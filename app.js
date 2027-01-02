(function () {
  "use strict";

  const { ROLES, COUNTS, TYPES, generate, explain, clash, walkthrough, validCounts, typeForDate, typeForPractice, randomFor } = DailyPuzzle;
  const { movieKey } = DailyMovies;
  const { newCase, isDate, shiftDate, countsTowardStreak, streaks } = DailyStore;
  const FIRST_CASE = DailyMovies.rotations[0].start;
  const ARCHIVE_DAYS = 30;
  const SHARE_ROWS = 6;
  const HOLD_MS = 450;
  const PLURALS = ["innocents", "criminals", "accomplices"];
  const THEORY_VALUES = ["unknown", "true", "false"];
  const ANIMATION_CLASSES = {
    "card-enter": "is-entering",
    "theory-pop": "is-popping",
    "gentle-shake": "is-shaking"
  };
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = id => document.getElementById(id);
  const today = () => new Date().toISOString().slice(0, 10);
  const formatDay = date => new Intl.DateTimeFormat("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC"
  }).format(new Date(`${date}T00:00:00Z`));
  const formatTime = seconds => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
  const browserStorage = (() => {
    try {
      return window.localStorage;
    } catch (error) {
      return null;
    }
  })();
  const store = DailyStore.create(browserStorage);
  store.importLegacy(today());

  let mode = "daily";
  let puzzle;
  let movie;
  let movieChoices;
  let suspectNames;
  let progress;
  let win = null;
  let puzzleDate;
  let practiceNumber = 0;
  let homeDate;
  let homeNotice = "";
  let lastMiss = null;
  let lastTick = Date.now();
  let lastClockSave = Date.now();

  const winFor = date => {
    const result = store.getWin(date);
    return result && !result.legacy ? result : null;
  };
  const boardOf = ({ activeMs, ...board }) => JSON.stringify(board);

  // Takes in anything another tab saved for this case, so an old tab never writes over newer work.
  function sync() {
    if (mode !== "daily" || !progress) return;
    const stored = store.getCase(puzzleDate);
    const storedWin = winFor(puzzleDate);
    const changed = (stored && boardOf(stored) !== boardOf(progress)) || (storedWin && !win);
    if (stored) progress = { ...stored, activeMs: Math.max(stored.activeMs, progress.activeMs) };
    if (storedWin) win = storedWin;
    if (changed) renderCase();
  }

  function save() {
    if (mode === "daily") store.setCase(puzzleDate, progress);
  }

  function saveClock() {
    lastClockSave = Date.now();
    if (mode !== "daily" || !progress || win) return;
    sync();
    if (!win) save();
  }

  // Counts only time with the case on screen. The cap drops gaps such as a sleeping laptop.
  function tickClock() {
    const now = Date.now();
    const running = progress && !win && !$("game-screen").hidden && !$("tips-dialog").open && document.visibilityState === "visible";
    if (running) progress.activeMs += Math.min(Math.max(now - lastTick, 0), 2000);
    lastTick = now;
  }

  function showFeedback(message, type, why) {
    const warning = store.available ? "" : " Progress can't be saved in this browser.";
    $("feedback").textContent = `${message}${warning}`.trim();
    $("feedback").className = `feedback ${type || ""}`;
    lastMiss = why || null;
    $("why-button").hidden = !why;
  }

  function canStillCount(date) {
    const stored = !store.getWin(date) && store.getCase(date);
    return Boolean(stored) && countsTowardStreak(date, stored.openedOn, today());
  }

  function currentStreaks() {
    return streaks(store.wins(), today(), canStillCount(shiftDate(today(), -1)));
  }

  function airtightLine() {
    const results = Object.values(store.wins());
    return `Airtight: ${results.filter(result => !result.attempts).length} of ${results.length}`;
  }

  function movieGuessed(entry, film) {
    return Boolean(entry?.movieGuesses?.includes(movieKey(film)));
  }

  function isMystery(film) {
    const date = today();
    return (film === DailyMovies.forDate(date) && !movieGuessed(store.getCase(date), film)) ||
      (film === movie && !movieGuessed(progress, film));
  }

  function historyDates(wins) {
    const dates = new Set(Object.keys(wins));
    for (let days = 0; days <= ARCHIVE_DAYS; days++) {
      const date = shiftDate(today(), -days);
      if (date >= FIRST_CASE) dates.add(date);
    }
    return [...dates].sort().reverse();
  }

  function historyRow(date, result) {
    const legacy = Boolean(result?.legacy);
    const row = document.createElement(legacy ? "div" : "button");
    row.className = "history-row";
    const label = document.createElement("strong");
    const details = document.createElement("span");
    const facts = [];
    let title = legacy ? result.movie : "";
    let stored = null;
    if (!legacy) {
      row.type = "button";
      row.dataset.date = date;
      stored = store.getCase(date);
      const film = DailyMovies.forDate(date);
      if (movieGuessed(stored, film) || (result && date !== today())) title = movieKey(film);
      facts.push(TYPES[typeForDate(date)].label);
    }
    if (result) {
      facts.push(formatTime(result.seconds), result.attempts ? plural(result.attempts, "miss", "misses") : "Airtight");
      if (result.late) facts.push("Solved late");
    } else {
      facts.push(stored ? "In progress" : "Not played");
    }
    label.textContent = title ? `${formatDay(date)} · ${title}` : formatDay(date);
    details.textContent = facts.join(" · ");
    row.append(label, details);
    return row;
  }

  function updateStats() {
    const streak = currentStreaks();
    const wins = store.wins();
    const results = Object.values(wins);
    $("header-streak").textContent = streak.current;
    $("stat-played").textContent = results.length;
    $("stat-airtight").textContent = results.filter(result => !result.attempts).length;
    $("stat-current").textContent = streak.current;
    $("stat-longest").textContent = streak.longest;
    $("history-list").replaceChildren(...historyDates(wins).map(date => historyRow(date, wins[date])));
  }

  function updateCollection() {
    const collected = DailyMovies.movies.filter(film => store.hasCard(movieKey(film)));
    const total = `${collected.length} of ${DailyMovies.movies.length} films`;
    $("home-collection-count").textContent = total;
    $("collection-count").textContent = total;
    const list = $("collection-list");
    list.replaceChildren();
    if (!collected.length) {
      list.textContent = "Solve a case to collect its cast.";
      return;
    }
    collected.forEach(film => {
      const group = document.createElement("section");
      group.className = "collection-group";
      const heading = document.createElement("h3");
      heading.textContent = isMystery(film) ? "Mystery movie" : movieKey(film);
      const cards = document.createElement("div");
      cards.className = "collection-grid";
      film.characters.forEach((name, index) => {
        const card = document.createElement("div");
        card.className = `collection-character person-${index + 1}`;
        const image = document.createElement("div");
        image.className = "avatar";
        image.innerHTML = DailyAvatars.render(name, null, film);
        const label = document.createElement("span");
        label.textContent = name;
        card.append(image, label);
        cards.append(card);
      });
      group.append(heading, cards);
      list.append(group);
    });
  }

  function collectMovie() {
    const key = movieKey(movie);
    if (!store.hasCard(key)) store.addCard(key);
    updateCollection();
  }

  function clueText(clue) {
    const role = ["innocent", "a criminal", "an accomplice"][clue.role];
    return `${suspectNames[clue.target]} is ${clue.is ? "" : "not "}${role}.`;
  }

  function theoryName(index, note) {
    return `${suspectNames[index]}'s statement: ${note === "unknown" ? "not marked" : `marked ${note}`}`;
  }

  function renderCards(entering = false) {
    const grid = $("suspect-grid");
    grid.replaceChildren();
    suspectNames.forEach((name, index) => {
      const card = document.createElement("article");
      card.className = `suspect-card person-${index + 1}`;
      if (entering && !motion.matches) card.classList.add("is-entering");
      card.id = `suspect-${index}`;
      card.tabIndex = -1;
      card.setAttribute("aria-labelledby", `suspect-name-${index}`);
      const note = progress.notes[index] || "unknown";
      const noteLabel = note === "unknown" ? "Theory" : note === "true" ? "True" : "False";
      const clue = puzzle.clues[index];
      card.classList.toggle("is-silent", !clue);
      const statement = clue ? `<span class="quote-mark">“</span><p>${clueText(clue)}</p>` : "<p>Says nothing.</p>";
      const theory = clue ? `<div class="theory-area"><button type="button" class="theory-button" data-note-index="${index}" data-note-value="${note}" aria-label="${theoryName(index, note)}">✎ <span>${noteLabel}</span></button></div>` : "";
      card.innerHTML = `<div class="suspect-identity"><div class="avatar"></div><h3 id="suspect-name-${index}">${name}</h3></div><div class="statement">${statement}</div>${theory}<div class="card-bottom"><div class="role-buttons" role="group" aria-label="Assign ${name}'s role" aria-describedby="role-hint">${ROLES.map((role, roleIndex) => `<button type="button" class="role-choice ${role}" data-suspect="${index}" data-role="${roleIndex}" ${win ? "disabled" : ""}>${role}</button>`).join("")}</div></div>`;
      renderAssignment(card, index);
      grid.append(card);
    });
    updateAssignmentSummary();
  }

  function renderAssignment(card, index, react = false) {
    const selected = progress.guesses[index];
    const assigned = selected !== null;
    const avatar = card.querySelector(".avatar");
    card.classList.toggle("is-assigned", assigned);
    avatar.className = assigned ? `avatar role-${ROLES[selected]}` : "avatar";
    avatar.innerHTML = DailyAvatars.render(movie.characters[index], selected, movie);
    card.querySelectorAll(".role-choice").forEach((button, role) => {
      const pressed = role === selected;
      button.classList.toggle("selected", pressed);
      button.classList.toggle(`role-${ROLES[role]}`, pressed);
      button.classList.toggle("is-reacting", react && pressed);
      button.setAttribute("aria-pressed", pressed);
      const crossedOut = progress.ruledOut[index].includes(role);
      button.classList.toggle("is-ruled-out", crossedOut);
      if (crossedOut) button.setAttribute("aria-label", `${ROLES[role]}, ruled out`);
      else button.removeAttribute("aria-label");
    });
    avatar.classList.toggle("is-reacting", react && assigned);
  }

  function countProblem(counts) {
    const missing = counts.flatMap((count, role) => count < COUNTS[role]
      ? [`${COUNTS[role] - count} more ${COUNTS[role] - count === 1 ? ROLES[role] : PLURALS[role]}`] : []);
    return `Need ${missing.join(" and ")}`;
  }

  function updateAssignmentSummary() {
    const counts = ROLES.map((_, role) => progress.guesses.filter(value => value === role).length);
    const assigned = counts.reduce((total, count) => total + count, 0);
    const mismatch = assigned === 6 && !validCounts(progress.guesses);
    counts.forEach((count, role) => {
      const pill = $(`count-${ROLES[role]}`);
      const mark = count === COUNTS[role] ? " ✓" : count > COUNTS[role] ? " !" : "";
      pill.classList.toggle("is-full", count === COUNTS[role]);
      pill.classList.toggle("is-over", count > COUNTS[role]);
      pill.querySelector("b").textContent = `${count}/${COUNTS[role]}${mark}`;
    });
    $("assigned-count").textContent = mismatch ? countProblem(counts) : `${assigned}/6 assigned`;
    $("assigned-count").classList.toggle("is-mismatch", mismatch);
    $("submit-button").disabled = Boolean(win) || !validCounts(progress.guesses);
    $("submit-button").textContent = win ? "Solved ✓" : "Submit";
    $("case-status").textContent = win ? "Solved" : "";
  }

  function renderQuest(latestGuess) {
    const guessed = movieGuessed(progress, movie);
    const tries = progress.movieGuesses.length;
    document.querySelectorAll(".movie-quest").forEach(quest => {
      quest.hidden = !win;
      const label = document.createElement("span");
      label.className = "movie-label";
      label.textContent = guessed ? (tries === 1 ? "FIRST TRY!" : `${tries} TRIES`) : "BONUS";
      const title = document.createElement("strong");
      title.className = "quest-title";
      title.tabIndex = -1;
      title.textContent = guessed ? `🎬 ${movieKey(movie)}` : "Which movie is this?";
      quest.classList.toggle("is-complete", guessed);
      quest.classList.toggle("is-celebrating", guessed && Boolean(latestGuess));
      quest.replaceChildren(label, title);
      if (guessed) return;
      const options = document.createElement("div");
      options.className = "quest-options";
      movieChoices.forEach(film => {
        const key = movieKey(film);
        const wrong = progress.movieGuesses.includes(key);
        const button = document.createElement("button");
        button.type = "button";
        button.className = `quest-option${wrong ? " is-wrong" : ""}${key === latestGuess ? " is-latest" : ""}`;
        button.dataset.movie = key;
        button.disabled = wrong;
        button.textContent = key;
        if (wrong) button.setAttribute("aria-label", `${key}, not this one`);
        options.append(button);
      });
      quest.append(options);
      const status = document.createElement("p");
      status.className = "quest-status";
      status.setAttribute("role", "status");
      status.textContent = tries ? "Not that one." : "";
      quest.append(status);
    });
  }

  function questShareLine() {
    if (!movieGuessed(progress, movie)) return [];
    const tries = progress.movieGuesses.length;
    return [`🎬 Movie: ${tries === 1 ? "first try!" : `${tries} tries`}`];
  }

  function shareRows() {
    const rows = progress.tries.map(guess => {
      const right = guess.filter((role, index) => role === puzzle.answer[index]).length;
      return "🟩".repeat(right) + "⬜".repeat(6 - right);
    });
    const shown = rows.length > SHARE_ROWS ? [...rows.slice(0, SHARE_ROWS), `+${rows.length - SHARE_ROWS} more`] : rows;
    return [...shown, `🟩🟩🟩🟩🟩🟩 ${win.attempts ? `${win.attempts + 1} tries` : "Airtight!"}`];
  }

  function shareText() {
    const lines = [
      `🔎 Daily Suspects · ${mode === "daily" ? formatDay(puzzleDate) : "Practice"} · ${TYPES[puzzle.type].label}`,
      ...shareRows(),
      `⏱ ${formatTime(win.seconds)}`,
      ...questShareLine()
    ];
    const { protocol, origin, pathname } = window.location;
    if (protocol === "https:" || protocol === "http:") {
      lines.push(`Play → ${origin}${pathname}${mode === "daily" ? `?case=${puzzleDate}` : ""}`);
    }
    return lines.join("\n");
  }

  function caseStory() {
    const named = role => suspectNames.filter((_, index) => puzzle.answer[index] === role);
    return `${named(1).join(" and ")} ${movie.deed}. ${named(2)[0]} covered for them. ${movie.ending}`;
  }

  function progressLines() {
    if (mode !== "daily") return [];
    const lines = [win.late ? "Solved late, no streak" : `🔥 ${currentStreaks().current}-day streak`, airtightLine()];
    if (puzzleDate === today()) lines.push(`Tomorrow: ${TYPES[typeForDate(shiftDate(puzzleDate, 1))].label}`);
    return lines;
  }

  function renderResultMovie() {
    const guessed = movieGuessed(progress, movie);
    $("result-movie").textContent = guessed ? movieKey(movie) : "Mystery movie";
    $("share-preview").value = shareText();
  }

  function renderWalkthrough() {
    const list = $("walkthrough-list");
    if (list.childElementCount) return;
    walkthrough(puzzle.clues, suspectNames).forEach(line => {
      const item = document.createElement("li");
      if (typeof line === "string") {
        item.textContent = line;
      } else {
        const idea = document.createElement("strong");
        idea.textContent = line.suppose;
        const steps = document.createElement("ul");
        steps.append(...line.steps.map(step => {
          const inner = document.createElement("li");
          inner.textContent = step;
          return inner;
        }));
        const conclusion = document.createElement("strong");
        conclusion.textContent = line.so;
        item.append(idea, steps, conclusion);
      }
      list.append(item);
    });
  }

  function renderOutcome() {
    renderQuest();
    $("result-card").hidden = !win;
    $("explanation").hidden = !win;
    $("share-status").textContent = "";
    $("explanation-list").replaceChildren();
    $("walkthrough").open = false;
    $("walkthrough-list").replaceChildren();
    if (!win) return;
    $("result-date").textContent = mode === "daily" ? formatDay(puzzleDate) : "Practice";
    $("result-verdict").textContent = win.attempts ? "Case closed" : "Airtight case";
    $("completion-title").textContent = win.attempts ? "Case closed!" : "Airtight case!";
    $("completion-note").textContent = win.attempts ? "" : "Solved first try.";
    $("result-time").textContent = formatTime(win.seconds);
    $("result-attempts").textContent = win.attempts;
    $("completion-time").textContent = formatTime(win.seconds);
    $("completion-attempts").textContent = win.attempts;
    $("completion-story").textContent = caseStory();
    $("explanation-story").textContent = caseStory();
    $("completion-progress").replaceChildren(...progressLines().map(line => {
      const item = document.createElement("span");
      item.textContent = line;
      return item;
    }));
    renderResultMovie();
    explain(puzzle.clues, puzzle.answer, suspectNames).forEach(({ role, truthful, reason }, index) => {
      const row = document.createElement("li");
      row.className = "explanation-person";
      const avatar = document.createElement("div");
      avatar.className = `avatar role-${ROLES[role]}`;
      avatar.innerHTML = DailyAvatars.render(movie.characters[index], role, movie);
      const text = document.createElement("div");
      const name = document.createElement("h4");
      name.textContent = suspectNames[index];
      const roleTag = document.createElement("span");
      roleTag.className = `explanation-role ${ROLES[role]}`;
      roleTag.textContent = ROLES[role];
      name.append(" ", roleTag);
      const quote = document.createElement("p");
      quote.className = "explanation-quote";
      quote.textContent = puzzle.clues[index] ? `“${clueText(puzzle.clues[index])}”` : "…";
      const why = document.createElement("p");
      const verdict = document.createElement("strong");
      verdict.className = truthful === null ? "" : truthful ? "is-truth" : "is-lie";
      verdict.textContent = truthful === null ? "Said nothing." : truthful ? "✓ Truth." : "✗ Lie.";
      why.append(verdict, reason ? ` ${reason}` : "");
      text.append(name, quote, why);
      row.append(avatar, text);
      $("explanation-list").append(row);
    });
  }

  function renderTime() {
    $("timer").textContent = formatTime(win ? win.seconds : Math.floor(progress.activeMs / 1000));
  }

  function renderLevel(element, type) {
    element.textContent = TYPES[type].label;
    element.className = `level-tag ${type}`;
  }

  function renderCaseHeader() {
    const isToday = puzzleDate === today();
    const title = mode === "practice" ? "Practice" : isToday ? "Today's suspects" : "Past case";
    const stop = document.createElement("span");
    stop.textContent = ".";
    $("case-title").replaceChildren(title, stop);
    $("case-number").textContent = mode === "daily" ? formatDay(puzzleDate) : "";
    renderLevel($("case-level"), puzzle.type);
    $("case-notice").hidden = mode !== "daily" || isToday;
    $("case-notice-text").textContent = win ? "Solved." : canStillCount(puzzleDate)
      ? "Finish it today (UTC) to keep your streak." : "Won't affect your streak.";
  }

  function updateHome() {
    homeDate = today();
    const daily = store.getCase(homeDate);
    const solved = Boolean(winFor(homeDate));
    $("date-label").textContent = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${homeDate}T00:00:00Z`)).toUpperCase() + " · UTC";
    renderLevel($("home-level"), typeForDate(homeDate));
    $("resume-yesterday").hidden = !canStillCount(shiftDate(homeDate, -1));
    const film = DailyMovies.forDate(homeDate);
    $("home-movie-title").textContent = movieGuessed(daily, film) ? movieKey(film) :
      solved ? "Which movie?" : "Today's suspects";
    $("home-cast").replaceChildren(...DailyMovies.displayNames(film.characters).map((name, index) => {
      const member = document.createElement("div");
      const avatar = document.createElement("div");
      avatar.className = "avatar";
      avatar.innerHTML = DailyAvatars.render(film.characters[index], null, film);
      const label = document.createElement("span");
      label.textContent = name;
      member.append(avatar, label);
      return member;
    }));
    $("daily-mode").textContent = solved ? "View case →" : daily ? "Continue →" : "Play →";
    $("practice-mode").textContent = mode === "practice" && progress && !win ? "Continue practice" : "Practice";
    $("home-feedback").textContent = store.available ? homeNotice : "Progress can't be saved in this browser.";
  }

  function showHome() {
    tickClock();
    saveClock();
    if (window.location.search && window.location.protocol !== "file:") {
      window.history.replaceState(null, "", window.location.pathname);
    }
    if ($("completion-dialog").open) $("completion-dialog").close();
    $("game-screen").hidden = true;
    $("home-screen").hidden = false;
    updateHome();
    updateStats();
    updateCollection();
    window.scrollTo(0, 0);
    $("daily-mode").focus();
  }

  function showGame() {
    homeNotice = "";
    lastTick = Date.now();
    $("home-screen").hidden = true;
    $("game-screen").hidden = false;
    window.scrollTo(0, 0);
    $("case-title").focus();
    if (!win && !store.hasSeen("tips-2")) openTips();
  }

  // Shown once, on a player's first case. How to play can replay them.
  const TIPS = [
    { target: ".role-buttons", title: "Choose a role", text: "Tap to choose. Tap again to clear." },
    { target: ".role-choice.accomplice", title: "Cross one off", text: window.matchMedia("(pointer: fine)").matches
      ? "Hold or right-click a role you know is wrong." : "Hold a role you know is wrong." },
    { target: ".theory-button", title: "Keep notes", text: "Mark a statement true or false. It's just for you." },
    { target: ".role-counts", title: "Match the numbers", text: "Use exactly this many of each role, then submit." }
  ];
  let tipIndex = 0;
  let tipsActive = false;

  const tipTarget = () => $("game-screen").querySelector(TIPS[tipIndex].target);

  function placeTip() {
    const gap = 12;
    const rect = tipTarget().getBoundingClientRect();
    const box = $("tip-box");
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    Object.assign($("tip-spotlight").style, {
      left: `${rect.left - 6}px`, top: `${rect.top - 6}px`, width: `${rect.width + 12}px`, height: `${rect.height + 12}px`
    });
    const below = rect.bottom + gap + 6;
    const top = below + box.offsetHeight + gap <= height ? below : rect.top - box.offsetHeight - gap - 6;
    const left = rect.left + rect.width / 2 - box.offsetWidth / 2;
    box.style.top = `${Math.max(gap, Math.min(top, height - box.offsetHeight - gap))}px`;
    box.style.left = `${Math.max(gap, Math.min(left, width - box.offsetWidth - gap))}px`;
  }

  function renderTip() {
    const tip = TIPS[tipIndex];
    const last = tipIndex === TIPS.length - 1;
    $("tip-count").textContent = `${tipIndex + 1}/${TIPS.length}`;
    $("tip-title").textContent = tip.title;
    $("tip-text").textContent = tip.text;
    $("tip-next").textContent = last ? "Start" : "Next";
    $("tip-skip").hidden = last;
    tipTarget().scrollIntoView({ block: "center" });
    placeTip();
  }

  function openTips() {
    tipIndex = 0;
    tipsActive = true;
    // Cards slide in when a case opens, which would put the highlight in the wrong place.
    document.querySelectorAll(".suspect-card.is-entering").forEach(card => card.classList.remove("is-entering"));
    $("tips-dialog").showModal();
    renderTip();
    $("tip-next").focus({ preventScroll: true });
    window.addEventListener("resize", placeTip);
    window.addEventListener("scroll", placeTip);
  }

  // Covers Escape and, through the close event, other ways a browser can dismiss a dialog.
  function onDismiss(dialog, finish) {
    dialog.addEventListener("keydown", event => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      finish();
    });
    dialog.addEventListener("close", () => {
      if (!dialog.open) finish();
    });
  }

  function closeTips() {
    if (!tipsActive) return;
    tipsActive = false;
    store.markSeen("tips-2");
    window.removeEventListener("resize", placeTip);
    window.removeEventListener("scroll", placeTip);
    $("tips-dialog").close();
    lastTick = Date.now();
    window.scrollTo(0, 0);
    $("case-title").focus({ preventScroll: true });
  }

  function showCompletion() {
    $("share-status").textContent = "";
    $("completion-dialog").showModal();
    $("completion-title").focus();
  }

  function showOpening() {
    const returning = store.hasSeen("intro") || Object.keys(store.wins()).length > 0;
    store.markSeen("intro");
    if (returning || motion.matches) return;
    const opening = $("opening");
    const skip = $("opening-skip");
    const pageSections = document.querySelectorAll("body > header, body > main, body > footer");
    const rect = document.querySelector("#home-screen h1").getBoundingClientRect();
    opening.style.setProperty("--title-lift", `${Math.round(rect.top + rect.height / 2 - window.innerHeight / 2)}px`);
    const timers = [];

    function unlock() {
      if (skip.hidden) return;
      const restoreFocus = document.activeElement === skip;
      pageSections.forEach(section => { section.inert = false; });
      opening.style.pointerEvents = "none";
      skip.hidden = true;
      if (restoreFocus) $("daily-mode").focus({ preventScroll: true });
    }
    function finish() {
      if (opening.hidden) return;
      unlock();
      opening.hidden = true;
      timers.forEach(clearTimeout);
      opening.removeEventListener("animationend", onOpeningEnd);
      opening.removeEventListener("click", dismiss);
      document.removeEventListener("keydown", onKey);
      motion.removeEventListener("change", onMotionChange);
    }
    function dismiss() {
      finish();
      document.body.classList.remove("is-revealing");
    }
    function onKey(event) {
      if (event.key === "Escape") dismiss();
    }
    function onMotionChange(event) {
      if (event.matches) dismiss();
    }
    function onOpeningEnd(event) {
      if (event.target === opening && event.animationName === "opening-done") finish();
    }
    opening.addEventListener("animationend", onOpeningEnd);
    opening.addEventListener("click", dismiss);
    document.addEventListener("keydown", onKey);
    motion.addEventListener("change", onMotionChange);
    pageSections.forEach(section => { section.inert = true; });
    opening.hidden = false;
    timers.push(setTimeout(() => {
      document.body.classList.add("is-revealing");
      const animations = $("home-screen").getAnimations({ subtree: true });
      Promise.allSettled(animations.filter(animation => animation.animationName === "home-stagger-in")
        .map(animation => animation.finished)).then(() => document.body.classList.remove("is-revealing"));
    }, 4200), setTimeout(unlock, 4950), setTimeout(finish, 5800));
    skip.focus();
  }

  const WARMUP_PEOPLE = [
    { name: "Amy", category: "woman", says: "Ben is a criminal." },
    { name: "Ben", category: "man", says: "Amy is an accomplice." },
    { name: "Cara", category: "woman", says: "Ben is innocent." }
  ];
  const WARMUP_STEPS = [
    { title: "Who's innocent?", role: 0, lines: [
      "Say Ben is innocent. Then Amy is the accomplice, and she's lying about an innocent. Accomplices never do that.",
      "So Ben isn't innocent, and Cara is lying. That leaves Amy."
    ] },
    { title: "Now trust Amy", role: 1, lines: ["Amy tells the truth, so Ben is the criminal."] },
    { title: "One role left", role: 2, lines: ["Cara lied because Ben is a criminal. She's the accomplice."] }
  ];
  let warmupStep = -1;
  let afterWarmup = null;
  let warmupActive = false;

  function renderWarmup(hint) {
    const step = WARMUP_STEPS[warmupStep];
    const done = warmupStep >= WARMUP_STEPS.length;
    $("warmup-title").textContent = step ? step.title : done ? "You've got it!" : "New here?";
    const lines = step ? step.lines : done
      ? ["Real cases have six suspects: 3 innocents, 2 criminals and 1 accomplice."]
      : ["Try a quick case with three people. The innocent tells the truth, the criminal lies, and the accomplice lies only about criminals."];
    $("warmup-text").replaceChildren(...[...(hint ? [hint] : []), ...lines].map(line => {
      const paragraph = document.createElement("p");
      paragraph.textContent = line;
      return paragraph;
    }));
    $("warmup-next").hidden = Boolean(step);
    $("warmup-next").textContent = !done ? "Start" : afterWarmup ? "Play →" : "Done";
    $("warmup-skip").hidden = done;
    $("warmup-skip").textContent = afterWarmup ? "Skip" : "Close";
    $("warmup-people").hidden = warmupStep < 0;
    $("warmup-people").replaceChildren(...WARMUP_PEOPLE.map(({ name, category, says }, suspect) => {
      const current = suspect === warmupStep;
      const role = suspect < warmupStep ? WARMUP_STEPS[suspect].role : null;
      const card = document.createElement("div");
      card.className = `warmup-card person-${suspect + 1}${current ? " is-current" : ""}`;
      card.innerHTML = `<div class="avatar${role === null ? "" : ` role-${ROLES[role]}`}">${DailyAvatars.render(name, role, { categories: { [name]: category } })}</div><div><h3>${name}</h3><p>“${says}”</p></div><div class="role-buttons" role="group" aria-label="Assign ${name}'s role">${ROLES.map((label, index) => `<button type="button" class="role-choice ${label}${index === role ? " selected" : ""}" data-role="${index}" aria-pressed="${index === role}" ${current ? "" : "disabled"}>${label}</button>`).join("")}</div>`;
      return card;
    }));
  }

  function openWarmup(next) {
    afterWarmup = next;
    warmupActive = true;
    warmupStep = -1;
    renderWarmup();
    $("warmup-dialog").showModal();
    $("warmup-next").focus();
  }

  function closeWarmup() {
    if (!warmupActive) return;
    warmupActive = false;
    store.markSeen("warmup");
    $("warmup-dialog").close();
    const next = afterWarmup;
    afterWarmup = null;
    if (next) next();
  }

  function openRules() {
    $("replay-tips").hidden = $("game-screen").hidden || Boolean(win);
    $("rules-dialog").showModal();
  }

  // First-time players are offered the warm-up before whichever case they chose.
  function play(next) {
    if (store.hasSeen("warmup") || Object.keys(store.wins()).length) next();
    else openWarmup(next);
  }

  function renderCase(entering = false) {
    renderCaseHeader();
    renderCards(entering);
    renderTime();
    renderOutcome();
  }

  function start(nextMode, date = today()) {
    tickClock();
    saveClock();
    mode = nextMode;
    puzzleDate = mode === "daily" ? date : null;
    movie = mode === "daily" ? DailyMovies.forDate(date) : DailyMovies.forPractice(movie);
    suspectNames = DailyMovies.displayNames(movie.characters);
    const seed = mode === "daily" ? `daily-v2-${date}` : `practice-${Date.now()}-${++practiceNumber}-${Math.random()}`;
    puzzle = generate(seed, mode === "daily" ? typeForDate(date) : typeForPractice());
    movieChoices = DailyMovies.movieOptions(movie, randomFor(`movie-${seed}`));
    win = mode === "daily" ? winFor(date) : null;
    progress = (mode === "daily" && store.getCase(date)) || newCase(today());
    save();
    if (win) collectMovie();
    $("new-practice").hidden = mode !== "practice";
    $("movie-setup").textContent = movie.setup;
    $("silent-note").hidden = !puzzle.clues.includes(null);
    showFeedback("");
    $("submit-button").classList.remove("is-shaking");
    renderCase(true);
    updateStats();
    updateCollection();
  }

  function openDaily(date) {
    start("daily", date);
    showGame();
  }

  function restartAnimation(className, ...elements) {
    if (motion.matches) return;
    elements.forEach(element => element.classList.remove(className));
    // Flush the removal so rapid repeat taps restart the CSS animation.
    void elements[0].offsetWidth;
    elements.forEach(element => element.classList.add(className));
  }

  $("suspect-grid").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.noteIndex !== undefined) {
      const index = Number(button.dataset.noteIndex);
      const value = THEORY_VALUES[(THEORY_VALUES.indexOf(button.dataset.noteValue) + 1) % THEORY_VALUES.length];
      sync();
      progress.notes[index] = value === "unknown" ? null : value;
      save();
      const current = $(`suspect-${index}`).querySelector(".theory-button");
      current.dataset.noteValue = value;
      current.setAttribute("aria-label", theoryName(index, value));
      current.lastElementChild.textContent = value === "unknown" ? "Theory" : value === "true" ? "True" : "False";
      restartAnimation("is-popping", current);
    } else if (button.dataset.role !== undefined && !win) {
      if (heldRole) {
        heldRole = false;
        return;
      }
      const index = Number(button.dataset.suspect);
      const role = Number(button.dataset.role);
      const wasSelected = progress.guesses[index] === role;
      changeRole(index, () => {
        progress.guesses[index] = wasSelected ? null : role;
        if (!wasSelected) progress.ruledOut[index] = progress.ruledOut[index].filter(value => value !== role);
      }, !motion.matches);
    }
  });

  function changeRole(index, change, react = false) {
    sync();
    if (win) return;
    change();
    save();
    renderAssignment($(`suspect-${index}`), index, react);
    updateAssignmentSummary();
  }

  function toggleRuledOut(button) {
    const index = Number(button.dataset.suspect);
    const role = Number(button.dataset.role);
    const wasCrossedOut = progress.ruledOut[index].includes(role);
    changeRole(index, () => {
      const others = progress.ruledOut[index].filter(value => value !== role);
      progress.ruledOut[index] = wasCrossedOut ? others : [...others, role].sort();
      if (!wasCrossedOut && progress.guesses[index] === role) progress.guesses[index] = null;
    });
  }

  // Press and hold (or right-click, or X) crosses a role off. A plain tap chooses it.
  let hold = null;
  let heldRole = false;

  function cancelHold() {
    if (!hold) return;
    clearTimeout(hold.timer);
    hold.button.classList.remove("is-holding");
    hold = null;
  }

  function finishHold() {
    const { button } = hold;
    cancelHold();
    heldRole = true;
    toggleRuledOut(button);
    navigator.vibrate?.(15);
  }

  $("suspect-grid").addEventListener("pointerdown", event => {
    cancelHold();
    heldRole = false;
    const button = event.target.closest(".role-choice:not(:disabled)");
    if (!button || !event.isPrimary) return;
    if (event.button === 2) {
      toggleRuledOut(button);
      return;
    }
    if (event.button !== 0) return;
    button.classList.add("is-holding");
    hold = { button, x: event.clientX, y: event.clientY, start: performance.now(), timer: setTimeout(finishHold, HOLD_MS) };
  });
  window.addEventListener("pointermove", event => {
    if (hold && Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 10) cancelHold();
  });
  window.addEventListener("pointerup", () => {
    // A busy device can run the timer late, so check the real time too.
    if (hold && performance.now() - hold.start >= HOLD_MS) finishHold();
    else cancelHold();
  });
  ["pointercancel", "blur"].forEach(type => window.addEventListener(type, cancelHold));
  $("suspect-grid").addEventListener("contextmenu", event => {
    if (event.target.closest(".role-choice")) event.preventDefault();
  });
  $("suspect-grid").addEventListener("keydown", event => {
    heldRole = false;
    const button = event.target.closest(".role-choice:not(:disabled)");
    if (!button || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.key.toLowerCase() !== "x") return;
    toggleRuledOut(button);
  });

  $("warmup-people").addEventListener("click", event => {
    const button = event.target.closest("button");
    const step = WARMUP_STEPS[warmupStep];
    if (!button || !step) return;
    const role = Number(button.dataset.role);
    if (role === step.role) warmupStep++;
    renderWarmup(role === step.role ? null : "Not quite.");
    ($("warmup-people").querySelector("button:not(:disabled)") || $("warmup-next")).focus();
  });
  $("warmup-next").addEventListener("click", () => {
    if (warmupStep >= 0) {
      closeWarmup();
      return;
    }
    warmupStep = 0;
    renderWarmup();
    $("warmup-people").querySelector("button:not(:disabled)").focus();
  });
  $("warmup-skip").addEventListener("click", closeWarmup);
  onDismiss($("warmup-dialog"), closeWarmup);
  $("tip-next").addEventListener("click", () => {
    if (tipIndex === TIPS.length - 1) {
      closeTips();
      return;
    }
    tipIndex++;
    renderTip();
  });
  $("tip-skip").addEventListener("click", closeTips);
  onDismiss($("tips-dialog"), closeTips);
  $("replay-tips").addEventListener("click", () => {
    $("rules-dialog").close();
    openTips();
  });
  $("open-warmup").addEventListener("click", () => {
    $("rules-dialog").close();
    openWarmup(null);
  });

  document.querySelectorAll(".movie-quest").forEach(quest => quest.addEventListener("click", event => {
    const button = event.target.closest(".quest-option");
    if (!button || !win) return;
    sync();
    if (movieGuessed(progress, movie) || progress.movieGuesses.includes(button.dataset.movie)) return;
    progress.movieGuesses.push(button.dataset.movie);
    save();
    renderQuest(button.dataset.movie);
    renderResultMovie();
    updateStats();
    updateCollection();
    // Re-rendering removes the tapped button, so keep keyboard focus inside the quest.
    (quest.querySelector(".quest-option:not(:disabled)") || quest.querySelector(".quest-title")).focus({ preventScroll: true });
  }));

  function clearAnimation({ target, animationName, type }) {
    const className = ANIMATION_CLASSES[animationName];
    if (className) {
      if (type !== "animationcancel" || !target.getAnimations().some(animation => animation.animationName === animationName)) {
        target.classList.remove(className);
      }
    } else if (target.matches(".avatar.is-reacting, .role-choice.is-reacting") &&
        !target.getAnimations().some(animation => animation.animationName)) {
      target.classList.remove("is-reacting");
    }
  }
  ["suspect-grid", "submit-button", "feedback"].forEach(id => {
    $(id).addEventListener("animationend", clearAnimation);
    $(id).addEventListener("animationcancel", clearAnimation);
  });

  $("submit-button").addEventListener("click", () => {
    tickClock();
    sync();
    if (win || !validCounts(progress.guesses)) return;
    const guess = progress.guesses.slice();
    if (guess.every((value, index) => value === puzzle.answer[index])) {
      win = { seconds: Math.floor(progress.activeMs / 1000), attempts: progress.tries.length, movie: movieKey(movie) };
      if (mode === "daily") {
        win = store.addWin(puzzleDate, { ...win, late: !countsTowardStreak(puzzleDate, progress.openedOn, today()) });
        save();
      }
      collectMovie();
      showFeedback("");
      $("submit-button").classList.remove("is-shaking");
      renderCase();
      updateStats();
      $("open-result").focus({ preventScroll: true });
      showCompletion();
      return;
    }
    const why = clash(puzzle.clues, guess, suspectNames);
    if (progress.tries.some(tried => tried.every((value, index) => value === guess[index]))) {
      showFeedback("Already tried, so no extra miss.", "error", why);
    } else {
      progress.tries.push(guess);
      save();
      if (progress.tries.length === 1) showFeedback(`Not quite. ${why}`, "error");
      else showFeedback("Not quite.", "error", why);
    }
    restartAnimation("is-shaking", $("submit-button"), $("feedback"));
  });

  $("why-button").addEventListener("click", () => {
    showFeedback(lastMiss, "error");
    $("feedback").focus();
  });
  $("walkthrough").addEventListener("toggle", () => {
    if ($("walkthrough").open) renderWalkthrough();
  });

  $("share-button").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("share-preview").value);
      $("share-status").textContent = "Copied ✓";
    } catch (error) {
      $("share-status").textContent = "Couldn't copy. Select the text above.";
    }
  });

  $("daily-mode").addEventListener("click", () => play(() => openDaily(today())));
  $("resume-yesterday").addEventListener("click", () => openDaily(shiftDate(today(), -1)));
  $("open-today").addEventListener("click", () => openDaily(today()));
  $("practice-mode").addEventListener("click", () => play(() => {
    if (mode !== "practice" || !progress || win) start("practice");
    showGame();
  }));
  $("new-practice").addEventListener("click", () => { start("practice"); showGame(); });
  $("history-list").addEventListener("click", event => {
    const row = event.target.closest("button");
    if (!row) return;
    $("stats-dialog").close();
    openDaily(row.dataset.date);
  });
  $("back-home").addEventListener("click", showHome);
  $("home-link").addEventListener("click", event => { event.preventDefault(); showHome(); });
  $("result-home").addEventListener("click", showHome);
  $("open-result").addEventListener("click", showCompletion);
  $("view-deductions").addEventListener("click", () => {
    $("completion-dialog").close();
    const heading = $("explanation").querySelector("h3");
    heading.tabIndex = -1;
    heading.focus();
  });
  $("how-button").addEventListener("click", openRules);
  $("home-rules").addEventListener("click", openRules);
  $("stats-button").addEventListener("click", () => { updateStats(); $("stats-dialog").showModal(); });
  $("home-collection").addEventListener("click", () => { updateCollection(); $("collection-dialog").showModal(); });
  document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => $(button.dataset.close).close()));

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveClock();
    else lastTick = Date.now();
  });
  window.addEventListener("pagehide", () => {
    tickClock();
    saveClock();
  });
  window.addEventListener("storage", event => {
    if (!store.isOwnKey(event.key)) return;
    sync();
    updateHome();
    if (event.key?.includes(":case:")) return;
    updateStats();
    updateCollection();
  });
  setInterval(() => {
    tickClock();
    if (homeDate !== today()) {
      updateHome();
      updateStats();
      updateCollection();
      if (progress) renderCaseHeader();
    }
    if (progress) renderTime();
    if (!$("game-screen").hidden && Date.now() - lastClockSave > 10000) saveClock();
  }, 1000);

  const linkedCase = new URLSearchParams(window.location.search).get("case");
  const canOpenLink = linkedCase !== null && isDate(linkedCase) && linkedCase >= FIRST_CASE && linkedCase <= today();
  if (linkedCase !== null && !canOpenLink) {
    homeNotice = isDate(linkedCase) && linkedCase > today() ? "That case isn't out yet." : "Case not found.";
  }
  updateHome();
  updateStats();
  updateCollection();
  if (canOpenLink) play(() => openDaily(linkedCase));
  else showOpening();
})();
