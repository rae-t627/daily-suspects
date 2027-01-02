(function (root) {
  "use strict";

  const PREFIX = "daily-suspects-v2:";
  const LEGACY_KEY = "daily-suspects-v1";

  const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const isCount = value => Number.isInteger(value) && value >= 0;
  const isLineup = value => Array.isArray(value) && value.length === 6 && value.every(role => [0, 1, 2].includes(role));

  function isDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const time = Date.parse(`${value}T00:00:00Z`);
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
  }

  function newCase(openedOn) {
    return {
      openedOn,
      guesses: Array(6).fill(null),
      notes: Array(6).fill(null),
      ruledOut: Array.from({ length: 6 }, () => []),
      tries: [],
      movieGuesses: [],
      activeMs: 0
    };
  }

  // Returns null when the board itself can't be trusted; damaged extras fall back to empty.
  function readCase(value) {
    if (!isObject(value) || !isDate(value.openedOn)) return null;
    if (!Array.isArray(value.guesses) || value.guesses.length !== 6 ||
      !value.guesses.every(role => role === null || [0, 1, 2].includes(role))) return null;
    const list = key => Array.isArray(value[key]) ? value[key] : [];
    return {
      openedOn: value.openedOn,
      guesses: value.guesses.slice(),
      notes: Array.from({ length: 6 }, (_, index) => ["true", "false"].includes(list("notes")[index]) ? list("notes")[index] : null),
      ruledOut: Array.from({ length: 6 }, (_, index) => {
        const roles = list("ruledOut")[index];
        return Array.isArray(roles) ? [0, 1, 2].filter(role => roles.includes(role)) : [];
      }),
      tries: list("tries").filter(isLineup),
      movieGuesses: list("movieGuesses").filter(key => typeof key === "string"),
      activeMs: Number.isFinite(value.activeMs) && value.activeMs > 0 ? value.activeMs : 0
    };
  }

  function readWin(value) {
    if (!isObject(value) || !isCount(value.seconds) || !isCount(value.attempts)) return null;
    return {
      seconds: value.seconds,
      attempts: value.attempts,
      movie: typeof value.movie === "string" ? value.movie : "",
      late: value.late === true,
      legacy: value.legacy === true
    };
  }

  // Each case, win and card has its own key, so a stale tab or one damaged entry can't take the rest with it.
  function create(storage) {
    const memory = new Map();
    let available = true;

    function getRaw(key) {
      if (memory.has(key)) return memory.get(key);
      try {
        return storage.getItem(key);
      } catch (error) {
        available = false;
        return null;
      }
    }

    function setRaw(key, raw) {
      try {
        storage.setItem(key, raw);
        memory.delete(key);
        available = true;
        return true;
      } catch (error) {
        memory.set(key, raw);
        available = false;
        return false;
      }
    }

    function read(name, validate) {
      const key = PREFIX + name;
      const raw = getRaw(key);
      if (raw === null || raw === undefined) return null;
      let value = null;
      try {
        value = validate(JSON.parse(raw));
      } catch (error) {
        value = null;
      }
      if (value === null && setRaw(`${PREFIX}damaged:${name}`, raw)) {
        try {
          storage.removeItem(key);
        } catch (error) {
          available = false;
        }
      }
      return value;
    }

    function names(kind) {
      const start = `${PREFIX}${kind}:`;
      const keys = new Set(memory.keys());
      try {
        for (let index = 0; index < storage.length; index++) keys.add(storage.key(index));
      } catch (error) {
        available = false;
      }
      return [...keys].filter(key => key.startsWith(start)).map(key => key.slice(start.length));
    }

    const store = {
      get available() { return available; },
      getCase: date => read(`case:${date}`, readCase),
      setCase: (date, progress) => setRaw(`${PREFIX}case:${date}`, JSON.stringify(progress)),
      getWin: date => read(`win:${date}`, readWin),
      // The first recorded win stands, whatever another tab does later.
      addWin(date, win) {
        const existing = store.getWin(date);
        if (existing && !existing.legacy) return existing;
        setRaw(`${PREFIX}win:${date}`, JSON.stringify(win));
        return win;
      },
      wins() {
        const entries = names("win").filter(isDate).map(date => [date, store.getWin(date)]).filter(([, win]) => win);
        return Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));
      },
      hasCard: key => getRaw(`${PREFIX}card:${key}`) !== null,
      addCard: key => setRaw(`${PREFIX}card:${key}`, "1"),
      hasSeen: name => getRaw(`${PREFIX}seen:${name}`) !== null,
      markSeen: name => setRaw(`${PREFIX}seen:${name}`, "1"),
      isOwnKey: key => key === null || key.startsWith(PREFIX),

      // Brings the prototype's streak and cards across once. The old save is left alone.
      importLegacy(today) {
        if (store.hasSeen("import")) return;
        let old = null;
        try {
          old = JSON.parse(getRaw(LEGACY_KEY));
        } catch (error) {
          old = null;
        }
        if (isObject(old)) {
          Object.entries(isObject(old.history) ? old.history : {}).forEach(([date, value]) => {
            const win = readWin(value);
            if (win && isDate(date) && date < today && !store.getWin(date)) {
              setRaw(`${PREFIX}win:${date}`, JSON.stringify({ ...win, legacy: true }));
            }
          });
          Object.keys(isObject(old.collection) ? old.collection : {}).forEach(store.addCard);
        }
        store.markSeen("import");
      }
    };
    return store;
  }

  function shiftDate(date, days) {
    const value = new Date(`${date}T00:00:00Z`);
    value.setUTCDate(value.getUTCDate() + days);
    return value.toISOString().slice(0, 10);
  }

  // A case counts if it was opened on its own UTC day and solved by the end of the next one.
  function countsTowardStreak(date, openedOn, solvedOn) {
    return openedOn === date && solvedOn >= date && solvedOn <= shiftDate(date, 1);
  }

  function streaks(wins, today, yesterdayStillOpen = false) {
    const dates = Object.keys(wins).filter(date => !wins[date].late).sort();
    let longest = 0;
    let run = 0;
    dates.forEach((date, index) => {
      run = index && shiftDate(dates[index - 1], 1) === date ? run + 1 : 1;
      longest = Math.max(longest, run);
    });
    const latest = dates[dates.length - 1];
    const alive = latest === today || latest === shiftDate(today, -1) ||
      (yesterdayStillOpen && latest === shiftDate(today, -2));
    return { current: alive ? run : 0, longest };
  }

  root.DailyStore = { create, newCase, isDate, shiftDate, countsTowardStreak, streaks };
})(typeof globalThis === "undefined" ? window : globalThis);
