(function () {
  "use strict";

  const { ROLES, generate, explain, randomFor } = DailyPuzzle;
  const { movieKey } = DailyMovies;
  const STORAGE_KEY = "daily-suspects-v1";
  const THEORY_VALUES = ["unknown", "true", "false"];
  const ANIMATION_CLASSES = {
    "card-enter": "is-entering",
    "theory-pop": "is-popping",
    "gentle-shake": "is-shaking"
  };
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = id => document.getElementById(id);
  const today = () => new Date().toISOString().slice(0, 10);
  const dateShift = (date, days) => {
    const value = new Date(`${date}T00:00:00Z`);
    value.setUTCDate(value.getUTCDate() + days);
    return value.toISOString().slice(0, 10);
  };
  const formatTime = seconds => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  let storageAvailable = true;
  let data;
  try {
    data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || { daily: {}, history: {} };
    if (!data.daily || !data.history) throw new Error("Invalid saved data");
  } catch (error) {
    data = { daily: {}, history: {} };
    storageAvailable = false;
  }
  if (!data.collection) data.collection = {};
  let mode = "daily";
  let puzzle;
  let movie;
  let movieChoices;
  let suspectNames;
  let progress;
  let puzzleDate;
  let practiceNumber = 0;
  let homeDate;

  function save() {
    if (!storageAvailable) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      storageAvailable = false;
      showFeedback("", "error");
    }
  }

  function showFeedback(message, type) {
    const warning = storageAvailable ? "" : " Your browser couldn't save progress; it may be lost.";
    $("feedback").textContent = `${message}${warning}`.trim();
    $("feedback").className = `feedback ${type || ""}`;
  }

  function streaks() {
    const dates = Object.keys(data.history).sort();
    let longest = 0;
    let run = 0;
    dates.forEach((date, index) => {
      run = index && dateShift(dates[index - 1], 1) === date ? run + 1 : 1;
      longest = Math.max(longest, run);
    });
    const latest = dates[dates.length - 1];
    return { current: latest === today() || latest === dateShift(today(), -1) ? run : 0, longest };
  }

  function movieGuessed(entry, film) {
    return Boolean(entry?.movieGuesses?.includes(movieKey(film)));
  }

  function isMystery(film) {
    const date = today();
    return (film === DailyMovies.forDate(date) && !movieGuessed(data.daily[date], film)) ||
      (film === movie && !movieGuessed(progress, film));
  }

  function updateStats() {
    const streak = streaks();
    const entries = Object.entries(data.history).sort(([a], [b]) => b.localeCompare(a));
    $("header-streak").textContent = streak.current;
    $("stat-played").textContent = entries.length;
    $("stat-current").textContent = streak.current;
    $("stat-longest").textContent = streak.longest;
    $("history-list").replaceChildren();
    if (!entries.length) {
      $("history-list").textContent = "No solved cases yet. Your first one awaits!";
    } else {
      entries.forEach(([date, result]) => {
        const row = document.createElement("div");
        row.className = "history-row";
        const label = document.createElement("strong");
        const film = date === today() && isMystery(DailyMovies.forDate(date)) ? "Mystery movie" : result.movie;
        label.textContent = film ? `${date} · ${film}` : date;
        const details = document.createElement("span");
        details.textContent = `${formatTime(result.seconds)} · ${result.attempts} incorrect ${result.attempts === 1 ? "attempt" : "attempts"}`;
        row.append(label, details);
        $("history-list").append(row);
      });
    }
  }

  function updateCollection() {
    const collected = DailyMovies.movies.filter(film => data.collection[movieKey(film)]);
    $("home-collection-count").textContent = `${collected.length * 6} cards`;
    const list = $("collection-list");
    list.replaceChildren();
    if (!collected.length) {
      list.textContent = "Your first cast is waiting. Solve a case to collect its cards!";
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
    if (!data.collection[key]) {
      data.collection[key] = true;
      save();
    }
    updateCollection();
  }

  function clueText(clue) {
    const article = clue.role === 0 || clue.role === 2 ? "an" : "a";
    return `${suspectNames[clue.target]} is ${clue.is ? "" : "not "}${article} ${ROLES[clue.role]}.`;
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
      const noteLabel = note === "unknown" ? "Unsure" : note === "true" ? "True" : "False";
      card.innerHTML = `<div class="card-top"><span>SUSPECT <b>0${index + 1}</b></span><span class="card-id">#0${index + 1}</span></div><div class="suspect-identity"><div class="avatar"></div><div><h3 id="suspect-name-${index}">${name}</h3><span class="identity-label"></span></div></div><div class="statement"><span class="quote-mark">“</span><p>${clueText(puzzle.clues[index])}</p></div><div class="theory-area"><div><span class="theory-label" id="theory-label-${index}">✎ MY THEORY</span><small id="theory-hint-${index}">Tap to change</small></div><button type="button" class="theory-button" data-note-index="${index}" data-note-value="${note}" aria-labelledby="suspect-name-${index} theory-label-${index} theory-value-${index}" aria-describedby="theory-hint-${index}"><span id="theory-value-${index}">${noteLabel}</span></button></div><div class="card-bottom"><span>ASSIGN A ROLE</span><div class="role-buttons" role="group" aria-label="Assign ${name}'s role">${ROLES.map((role, roleIndex) => `<button type="button" class="role-choice ${role}" data-suspect="${index}" data-role="${roleIndex}" ${progress.solved ? "disabled" : ""}>${role}</button>`).join("")}</div></div>`;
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
    card.querySelector(".identity-label").textContent = assigned ? ROLES[selected].toUpperCase() : "ROLE UNKNOWN";
    card.querySelectorAll(".role-choice").forEach((button, role) => {
      const pressed = role === selected;
      button.classList.toggle("selected", pressed);
      button.classList.toggle(`role-${ROLES[role]}`, pressed);
      button.classList.toggle("is-reacting", react && pressed);
      button.setAttribute("aria-pressed", pressed);
    });
    avatar.classList.toggle("is-reacting", react && assigned);
  }

  function updateAssignmentSummary() {
    const count = progress.guesses.filter(value => value !== null).length;
    $("assigned-count").textContent = `${count} of 6 suspects assigned`;
    $("submit-button").disabled = count !== 6 || progress.solved;
    $("submit-button").innerHTML = progress.solved ? 'Case closed <span>✓</span>' : 'Submit investigation <span>↗</span>';
    $("case-status").textContent = progress.solved ? "CASE CLOSED" : "CASE IN PROGRESS";
  }

  function renderQuest(latestGuess) {
    const guessed = movieGuessed(progress, movie);
    const tries = progress.movieGuesses.length;
    document.querySelectorAll(".movie-quest").forEach(quest => {
      quest.hidden = !progress.solved;
      const label = document.createElement("span");
      label.className = "movie-label";
      label.textContent = guessed ? `SIDE QUEST COMPLETE · ${tries === 1 ? "FIRST TRY!" : `${tries} TRIES`}` : "SIDE QUEST · OPTIONAL";
      const title = document.createElement("strong");
      title.className = "quest-title";
      title.tabIndex = -1;
      title.textContent = guessed ? `🎬 ${movieKey(movie)}` : "Which movie are these suspects from?";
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
      status.textContent = tries ? "Not that one. Take another look at the cast." : "Just for fun. It won't affect your time or streak.";
      quest.append(status);
    });
  }

  function questShareLine() {
    if (!movieGuessed(progress, movie)) return "🎬 Side quest: movie still a mystery";
    const tries = progress.movieGuesses.length;
    return `🎬 Side quest: movie guessed ${tries === 1 ? "first try!" : `in ${tries} tries`}`;
  }

  function shareText() {
    const date = mode === "daily" ? new Intl.DateTimeFormat("en-US", {
      month: "short", day: "numeric", year: "numeric", timeZone: "UTC"
    }).format(new Date(`${puzzleDate}T00:00:00Z`)) : "Practice Case";
    const lines = [
      `🔎 Daily Suspects · ${date}`,
      "🟩🟩🟩🟩🟩🟩 Case Closed!",
      `⏱ ${formatTime(progress.seconds)} · 🎯 ${progress.attempts} wrong ${progress.attempts === 1 ? "guess" : "guesses"}`,
      questShareLine()
    ];
    const { protocol, origin, pathname } = window.location;
    if (protocol === "https:" || protocol === "http:") {
      lines.push(`Play → ${origin}${pathname}`);
    }
    return lines.join("\n");
  }

  function renderResultMovie() {
    const guessed = movieGuessed(progress, movie);
    const date = mode === "daily" ? `${puzzleDate} UTC` : "Practice case";
    $("result-movie").textContent = guessed ? movieKey(movie) : "Mystery movie";
    $("completion-movie").textContent = guessed ? `${movieKey(movie)} · ${date}` : date;
    $("share-preview").value = shareText();
  }

  function renderOutcome() {
    renderQuest();
    $("result-card").hidden = !progress.solved;
    $("explanation").hidden = !progress.solved;
    $("share-status").textContent = "";
    $("explanation-list").replaceChildren();
    if (!progress.solved) return;
    $("result-date").textContent = mode === "daily" ? `DAILY CASE · ${puzzleDate} UTC` : "PRACTICE CASE";
    $("result-time").textContent = formatTime(progress.seconds);
    $("result-attempts").textContent = progress.attempts;
    $("completion-time").textContent = formatTime(progress.seconds);
    $("completion-attempts").textContent = progress.attempts;
    renderResultMovie();
    const traces = explain(puzzle.clues, puzzle.answer);
    traces.forEach((alternatives, index) => {
      const detail = document.createElement("details");
      detail.className = "explanation-person";
      const summary = document.createElement("summary");
      const name = suspectNames[index];
      summary.textContent = `0${index + 1} ${name} · ${ROLES[puzzle.answer[index]]}`;
      detail.append(summary);
      alternatives.forEach(alternative => {
        const paragraph = document.createElement("p");
        const lastStatement = alternative.counts.length - 1;
        paragraph.textContent = `If ${name} were ${ROLES[alternative.role] === "criminal" ? "a" : "an"} ${ROLES[alternative.role]}, applying statements 01–0${lastStatement} in order leaves ${alternative.counts.join(" → ")} possible assignments. None remain, so this role is ruled out.`;
        detail.append(paragraph);
      });
      $("explanation-list").append(detail);
    });
  }

  function renderTime() {
    const seconds = progress.solved ? progress.seconds : Math.max(0, Math.floor((Date.now() - progress.startedAt) / 1000));
    $("timer").textContent = formatTime(seconds);
  }

  function updateHome() {
    homeDate = today();
    const daily = data.daily[homeDate];
    $("date-label").textContent = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${homeDate}T00:00:00Z`)).toUpperCase() + " · UTC";
    const film = DailyMovies.forDate(homeDate);
    $("home-movie-title").textContent = movieGuessed(daily, film) ? movieKey(film) :
      daily?.solved ? "Can you guess the movie?" : "Meet today's suspects.";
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
    $("daily-mode").textContent = daily?.solved ? "View today's case →" : daily ? "Continue today's case →" : "Play today's case →";
    $("home-case-state").textContent = daily?.solved ? "TODAY'S CASE IS CLOSED ✓" : daily ? "YOUR CASE IS IN PROGRESS" : "A NEW MYSTERY AWAITS";
    $("practice-mode").textContent = mode === "practice" && progress && !progress.solved ? "Continue practice" : "Practice mode";
    $("home-feedback").textContent = storageAvailable ? "" : "Your browser couldn't save progress; it may be lost.";
  }

  function showHome() {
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
    $("home-screen").hidden = true;
    $("game-screen").hidden = false;
    window.scrollTo(0, 0);
    $("case-title").focus();
  }

  function showCompletion() {
    $("share-status").textContent = "";
    $("completion-dialog").showModal();
    $("completion-title").focus();
  }

  function showOpening() {
    if (motion.matches) return;
    const opening = $("opening");
    const skip = $("opening-skip");
    const pageSections = document.querySelectorAll("body > header, body > main, body > footer");
    const heroHeading = document.querySelector("#home-screen h1");
    if (heroHeading) {
      const rect = heroHeading.getBoundingClientRect();
      const offset = rect.top + rect.height / 2 - window.innerHeight / 2;
      opening.style.setProperty("--title-lift", `${Math.round(offset)}px`);
    }
    let timeout;
    let revealTimeout;
    function finish(skipped) {
      if (opening.hidden) return;
      const restoreFocus = document.activeElement === skip;
      opening.hidden = true;
      pageSections.forEach(section => { section.inert = false; });
      opening.removeEventListener("animationend", onOpeningEnd);
      skip.removeEventListener("click", onSkip);
      motion.removeEventListener("change", onMotionChange);
      clearTimeout(timeout);
      clearTimeout(revealTimeout);
      if (skipped) document.body.classList.remove("is-revealing");
      if (restoreFocus) $("daily-mode").focus();
    }
    function onMotionChange(event) {
      if (event.matches) finish(true);
    }
    function onOpeningEnd(event) {
      if (event.target === opening && event.animationName === "opening-done") finish(false);
    }
    function onSkip() {
      finish(true);
    }
    opening.addEventListener("animationend", onOpeningEnd);
    skip.addEventListener("click", onSkip);
    motion.addEventListener("change", onMotionChange);
    pageSections.forEach(section => { section.inert = true; });
    opening.hidden = false;
    revealTimeout = setTimeout(() => {
      document.body.classList.add("is-revealing");
      const animations = $("home-screen").getAnimations({ subtree: true });
      Promise.allSettled(animations.filter(animation => animation.animationName === "home-stagger-in")
        .map(animation => animation.finished)).then(() => document.body.classList.remove("is-revealing"));
    }, 4200);
    timeout = setTimeout(() => finish(false), 5800);
    skip.focus();
  }

  function start(nextMode) {
    mode = nextMode;
    puzzleDate = today();
    movie = mode === "daily" ? DailyMovies.forDate(puzzleDate) : DailyMovies.forPractice(movie);
    suspectNames = DailyMovies.displayNames(movie.characters);
    const seed = mode === "daily" ? `daily-v1-${puzzleDate}` : `practice-${Date.now()}-${++practiceNumber}-${Math.random()}`;
    puzzle = generate(seed);
    movieChoices = DailyMovies.movieOptions(movie, randomFor(`movie-${seed}`));
    if (mode === "daily") {
      progress = data.daily[puzzleDate] || { guesses: Array(6).fill(null), attempts: 0, startedAt: Date.now(), solved: false };
      data.daily[puzzleDate] = progress;
      save();
    } else {
      progress = { guesses: Array(6).fill(null), attempts: 0, startedAt: Date.now(), solved: false };
    }
    if (!Array.isArray(progress.notes) || progress.notes.length !== 6) progress.notes = Array(6).fill(null);
    if (!Array.isArray(progress.movieGuesses)) progress.movieGuesses = [];
    if (progress.solved) collectMovie();
    $("new-practice").hidden = mode !== "practice";
    $("case-title").innerHTML = mode === "daily" ? "Today's suspects<span>.</span>" : "Practice suspects<span>.</span>";
    $("case-number").textContent = mode === "daily" ? `CASE ${puzzleDate.replaceAll("-", ".")}` : "PRACTICE CASE";
    $("movie-setup").textContent = movie.setup;
    showFeedback(progress.solved ? `Case closed! Solved in ${formatTime(progress.seconds)} with ${progress.attempts} incorrect ${progress.attempts === 1 ? "attempt" : "attempts"}.` : "", progress.solved ? "success" : "");
    $("submit-button").classList.remove("is-shaking");
    renderCards(true);
    renderTime();
    updateStats();
    updateCollection();
    renderOutcome();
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
      const value = THEORY_VALUES[(THEORY_VALUES.indexOf(button.dataset.noteValue) + 1) % THEORY_VALUES.length];
      button.dataset.noteValue = value;
      button.firstElementChild.textContent = value === "unknown" ? "Unsure" : value === "true" ? "True" : "False";
      progress.notes[Number(button.dataset.noteIndex)] = value === "unknown" ? null : value;
      if (mode === "daily") save();
      restartAnimation("is-popping", button);
    } else if (button.dataset.role !== undefined && !progress.solved) {
      const index = Number(button.dataset.suspect);
      const role = Number(button.dataset.role);
      progress.guesses[index] = progress.guesses[index] === role ? null : role;
      if (mode === "daily") save();
      renderAssignment(button.closest(".suspect-card"), index, !motion.matches);
      updateAssignmentSummary();
    }
  });

  document.querySelectorAll(".movie-quest").forEach(quest => quest.addEventListener("click", event => {
    const button = event.target.closest(".quest-option");
    if (!button || !progress.solved || movieGuessed(progress, movie)) return;
    progress.movieGuesses.push(button.dataset.movie);
    if (mode === "daily") save();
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
    if (progress.guesses.some(value => value === null) || progress.solved) return;
    if (progress.guesses.every((value, index) => value === puzzle.answer[index])) {
      progress.solved = true;
      progress.seconds = Math.max(0, Math.floor((Date.now() - progress.startedAt) / 1000));
      if (mode === "daily") {
        data.history[puzzleDate] = { seconds: progress.seconds, attempts: progress.attempts, movie: movie.title };
      }
      collectMovie();
      if (mode === "daily") save();
      showFeedback(`Case closed! Solved in ${formatTime(progress.seconds)} with ${progress.attempts} incorrect ${progress.attempts === 1 ? "attempt" : "attempts"}.`, "success");
      $("submit-button").classList.remove("is-shaking");
      renderCards();
      renderTime();
      updateStats();
      renderOutcome();
      $("open-result").focus({ preventScroll: true });
      showCompletion();
    } else {
      progress.attempts++;
      if (mode === "daily") save();
      showFeedback("Not quite. At least one role isn't right yet. Revisit the statements and try again.", "error");
      restartAnimation("is-shaking", $("submit-button"), $("feedback"));
    }
  });

  $("share-button").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("share-preview").value);
      $("share-status").textContent = "Copied to clipboard ✓";
    } catch (error) {
      $("share-status").textContent = "Couldn't copy. Select the result above to copy it.";
    }
  });

  $("daily-mode").addEventListener("click", () => { start("daily"); showGame(); });
  $("practice-mode").addEventListener("click", () => {
    if (mode !== "practice" || !progress || progress.solved) start("practice");
    showGame();
  });
  $("new-practice").addEventListener("click", () => { start("practice"); showGame(); });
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
  $("how-button").addEventListener("click", () => $("rules-dialog").showModal());
  $("home-rules").addEventListener("click", () => $("rules-dialog").showModal());
  $("stats-button").addEventListener("click", () => { updateStats(); $("stats-dialog").showModal(); });
  $("home-collection").addEventListener("click", () => { updateCollection(); $("collection-dialog").showModal(); });
  document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => $(button.dataset.close).close()));
  updateHome();
  updateStats();
  updateCollection();
  showOpening();
  setInterval(() => {
    if (homeDate !== today()) updateHome();
    if (!$("game-screen").hidden && mode === "daily" && puzzleDate !== today() && !$("completion-dialog").open) start("daily");
    if (progress) renderTime();
  }, 1000);
})();
