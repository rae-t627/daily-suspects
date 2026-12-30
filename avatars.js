(function (root) {
  "use strict";

  const backgrounds = ["#ede9fe", "#ffe8e5", "#fff3c4", "#e0f7f4", "#fce7f3", "#e6fbf3"];
  const skinTones = ["#f1ceb3", "#e7b894", "#d89d77", "#bd805f", "#9d654a", "#784b3b", "#f0d7c2"];
  const hairColors = ["#423833", "#5a4035", "#795444", "#a46c4c", "#d3ad79", "#302f35"];
  const shirtColors = ["#5b46e8", "#ff6b6b", "#0ea5a4", "#f59e0b", "#ec4899", "#10b981", "#6366f1"];
  const olderCharacters = new Set(["Albus Dumbledore", "Doc Brown", "Edna Mode", "Franklin Storm", "Gandalf", "Hank Pym", "John Hammond", "Obi-Wan Kenobi", "The Oracle"]);
  const beardedCharacters = new Set(["Albus Dumbledore", "Gandalf", "Gimli", "Hector Barbossa", "Ho Yinsen", "Obadiah Stane", "Obi-Wan Kenobi", "Tony Stark", "Yondu"]);
  const hairBack = [
    '<path d="M19 38Q17 13 40 12Q63 13 61 38L58 52H22Z"/>',
    '<path d="M17 37Q14 10 40 10Q66 10 63 38L65 67H15Z"/>',
    '<path d="M19 39Q13 33 18 27Q14 19 22 17Q24 9 32 12Q40 6 47 12Q56 9 58 17Q66 20 62 28Q67 35 61 40L59 52H21Z"/>',
    '<path d="M19 38Q18 14 40 12Q62 14 61 38L58 56H22Z"/>',
    '<path d="M20 38Q18 15 39 13Q63 12 61 39L57 53H23Z"/>',
    '<circle cx="40" cy="12" r="10"/><path d="M19 39Q18 14 40 13Q62 14 61 39L57 56H23Z"/>'
  ];
  const hairFront = [
    '<path d="M20 34Q18 14 40 13Q60 14 60 34L56 30Q51 31 48 24Q41 29 34 27Q28 32 23 30Z"/>',
    '<path d="M20 35Q17 12 40 11Q62 12 60 35L56 32L54 24Q43 30 24 24L24 32Z"/>',
    '<path d="M20 33Q17 18 25 17Q29 11 35 14Q41 8 47 14Q54 11 56 18Q63 20 60 34Q56 28 52 27Q47 31 42 27Q36 31 31 27Q25 30 20 33Z"/>',
    '<path d="M20 34Q19 13 40 13Q61 13 60 34L56 29Q49 29 45 21Q37 30 24 28Z"/>',
    '<path d="M20 34Q18 13 40 13Q61 13 60 34L56 30Q47 27 44 20Q35 28 24 29Z"/>',
    '<path d="M20 34Q19 13 40 13Q61 13 60 34L56 28Q40 21 24 28Z"/>'
  ];

  const women = new Set([
    "Alicia Masters", "Bo Peep", "Buttercup", "Cassie Lang", "Christine Palmer",
    "Edna Mode", "Elizabeth Swann", "Ellie Sattler", "Gamora", "Hela", "Helen Parr",
    "Hermione Granger", "Hope van Dyne", "Ilsa Lund", "Jennifer Parker", "Leia Organa",
    "Lex Murphy", "Linda Drysdale", "Lorraine Baines", "Marta Cabrera", "May Parker",
    "Maya Hansen", "Meg Thrombey", "Michelle Jones", "Nakia", "Natasha Romanoff",
    "Nebula", "Okoye", "Pepper Potts", "Shuri", "Sue Storm", "The Ancient One",
    "The Oracle", "Trinity", "Valkyrie", "Violet Parr", "Wanda Maximoff"
  ]);
  const men = new Set([
    "Adrian Toomes", "Agent Smith", "Alan Grant", "Albus Dumbledore", "Aldrich Killian",
    "Aragorn", "Ben Grimm", "Benoit Blanc", "Biff Tannen", "Bob Parr", "Bruce Banner",
    "Bucky Barnes", "Buzz Lightyear", "Clint Barton", "Cypher", "Darren Cross",
    "Darth Vader", "Dash Parr", "Doc Brown", "Draco Malfoy", "Drax", "Erik Killmonger",
    "Fezzik", "Franklin Storm", "Frodo Baggins", "Frozone", "Gandalf", "George McFly",
    "Gimli", "Han Solo", "Hank Pym", "Happy Hogan", "Harry Potter", "Hector Barbossa",
    "Ho Yinsen", "Ian Malcolm", "Inigo Montoya", "Ivan Vanko", "Jack Sparrow",
    "James Norrington", "James Rhodes", "John Hammond", "Johnny Storm", "Joshamee Gibbs",
    "Justin Hammer", "Kaecilius", "Korg", "Legolas", "Loki", "Louis Renault", "Luis",
    "Luke Skywalker", "M'Baku", "Major Strasser", "Marty McFly", "Mordo", "Morpheus",
    "Ned Leeds", "Neo", "Obadiah Stane", "Obi-Wan Kenobi", "Peter Parker", "Peter Quill",
    "Pietro Maximoff", "Prince Humperdinck", "Ransom Drysdale", "Reed Richards",
    "Rick Blaine", "Ron Weasley", "Sam", "Sam Gamgee", "Sam Wilson", "Scott Lang",
    "Severus Snape", "Stephen Strange", "Steve Rogers", "T'Challa", "Thanos", "Thor",
    "Tim Murphy", "Tony Stark", "Victor Laszlo", "Victor Von Doom", "Vizzini",
    "Walt Thrombey", "Westley", "Will Turner", "Wong", "Woody", "Yondu"
  ]);
  const creatures = {
    "C-3PO": "robot", "H.E.R.B.I.E.": "robot", "J.A.R.V.I.S.": "robot", "Ultron": "robot",
    "Groot": "tree", "Hamm": "pig", "Mr. Potato Head": "potato", "Mufasa": "lion",
    "Nala": "lioness", "Pumbaa": "warthog", "Rex": "dinosaur", "Rocket": "raccoon",
    "Scar": "lion", "Simba": "lion", "Timon": "meerkat"
  };
  const avatarTypes = new Set(["man", "woman", ...Object.values(creatures)]);

  function category(name, movie) {
    const categories = movie?.categories;
    if (categories && Object.hasOwn(categories, name)) {
      const type = categories[name];
      if (!avatarTypes.has(type)) {
        throw new Error(`Invalid avatar category for ${name}. Expected one of: ${[...avatarTypes].join(", ")}.`);
      }
      return type;
    }
    if (name === "Silver Surfer") {
      if (!movie || ![2007, 2025].includes(movie.year)) throw new Error("Silver Surfer requires a movie year.");
      return movie.year === 2025 ? "woman" : "man";
    }
    if (Object.hasOwn(creatures, name)) return creatures[name];
    if (women.has(name)) return "woman";
    if (men.has(name)) return "man";
    throw new Error(`Missing avatar category for ${name}.`);
  }

  function profile(name, movie) {
    const type = category(name, movie);
    let state = 2166136261;
    for (const char of name) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
    function pick(length) {
      state = (state + 0x6d2b79f5) | 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return Math.floor(((value ^ (value >>> 14)) >>> 0) / 4294967296 * length);
    }
    const styles = type === "woman" ? [1, 2, 5] : [0, 2, 3, 4];
    const background = backgrounds[pick(backgrounds.length)];
    const skin = skinTones[pick(skinTones.length)];
    const hair = hairColors[pick(hairColors.length)];
    return {
      type,
      background,
      skin,
      hair: olderCharacters.has(name) ? "#b5ada4" : hair,
      shirt: shirtColors[pick(shirtColors.length)],
      style: styles[pick(styles.length)],
      glasses: pick(4) === 0,
      freckles: pick(3) === 0,
      collar: pick(3),
      beard: type === "man" && beardedCharacters.has(name),
      older: olderCharacters.has(name)
    };
  }

  function expression(role, mouthColor) {
    if (role === 0) {
      return `<ellipse cx="26.5" cy="44.5" rx="4.4" ry="2.3" fill="#fb7185" opacity=".32"/><ellipse cx="53.5" cy="44.5" rx="4.4" ry="2.3" fill="#fb7185" opacity=".32"/><path d="M26.5 39.5Q31 34.5 35.5 39.5M44.5 39.5Q49 34.5 53.5 39.5" fill="none" stroke="#3b325c" stroke-width="2.1" stroke-linecap="round"/><path d="M33.5 47.2Q40 54.2 46.5 47.2" fill="none" stroke="${mouthColor}" stroke-width="2.1" stroke-linecap="round"/>`;
    }
    if (role === 1) {
      return `<path d="M26 35.5Q30 34 33.5 32.5M54 35.5Q50 34 46.5 32.5" fill="none" stroke="#3b325c" stroke-width="1.9" stroke-linecap="round"/><ellipse cx="31" cy="40.5" rx="3.2" ry="1.3" fill="#bae6fd" opacity=".85"/><ellipse cx="49" cy="40.5" rx="3.2" ry="1.3" fill="#bae6fd" opacity=".85"/><circle cx="31" cy="39" r="2.1" fill="#3b325c"/><circle cx="49" cy="39" r="2.1" fill="#3b325c"/><circle cx="31.7" cy="38.3" r=".7" fill="#ffffff"/><circle cx="49.7" cy="38.3" r=".7" fill="#ffffff"/><path class="avatar-frown" d="M34.5 51.5Q40 46 45.5 51.5" fill="none" stroke="${mouthColor}" stroke-width="2" stroke-linecap="round"/><g class="avatar-tear tear-l"><path d="M29 41.5q-2.8 4.8 0 7 2.8-2.2 0-7Z" fill="#38bdf8"/><circle cx="28.3" cy="45.8" r=".7" fill="#e0f2fe"/></g><g class="avatar-tear tear-r"><path d="M51 41.5q-2.8 4.8 0 7 2.8-2.2 0-7Z" fill="#38bdf8"/><circle cx="50.3" cy="45.8" r=".7" fill="#e0f2fe"/></g>`;
    }
    if (role === 2) {
      return `<ellipse cx="31" cy="39.2" rx="4.5" ry="3.1" fill="#ffffff"/><ellipse cx="49" cy="39.2" rx="4.5" ry="3.1" fill="#ffffff"/><g class="avatar-pupils-sly"><circle cx="31" cy="39.6" r="2" fill="#221c3a"/><circle cx="49" cy="39.6" r="2" fill="#221c3a"/><circle cx="31.6" cy="39" r=".6" fill="#ffffff"/><circle cx="49.6" cy="39" r=".6" fill="#ffffff"/></g><path d="M26 37.3h10M44 37.3h10" stroke="#3b325c" stroke-width="2.1" stroke-linecap="round"/><path d="M26.5 34.4q4.5-1.2 8.5 .2" fill="none" stroke="#3b325c" stroke-width="1.7" stroke-linecap="round"/><path class="avatar-brow-sly" d="M44.5 34.4q4.5-3.4 9-1.2" fill="none" stroke="#3b325c" stroke-width="1.7" stroke-linecap="round"/><path d="M34 49.5Q41 51.5 47 45.5" fill="none" stroke="${mouthColor}" stroke-width="2" stroke-linecap="round"/>`;
    }
    return `<circle cx="31" cy="39" r="1.9" fill="#473c38"/><circle cx="49" cy="39" r="1.9" fill="#473c38"/><path d="M37 49Q40 51 43 49" fill="none" stroke="${mouthColor}" stroke-width="1.7" stroke-linecap="round"/>`;
  }

  function creature(person, role) {
    const shapes = {
      lion: `<circle cx="40" cy="40" r="31" fill="${person.hair}"/><circle cx="20" cy="23" r="8" fill="${person.skin}"/><circle cx="60" cy="23" r="8" fill="${person.skin}"/><ellipse cx="40" cy="42" rx="23" ry="24" fill="${person.skin}"/><ellipse cx="40" cy="49" rx="13" ry="9" fill="#f3d9a8"/><path d="M37 45h6l-3 4z" fill="#5b4840"/>`,
      lioness: `<circle cx="20" cy="23" r="8" fill="${person.skin}"/><circle cx="60" cy="23" r="8" fill="${person.skin}"/><ellipse cx="40" cy="42" rx="23" ry="24" fill="${person.skin}"/><ellipse cx="40" cy="49" rx="13" ry="9" fill="#f4ddbb"/><path d="M37 45h6l-3 4z" fill="#5b4840"/>`,
      meerkat: '<path d="M24 28 20 13 33 23M56 28 60 13 47 23" fill="#a87852"/><ellipse cx="40" cy="42" rx="19" ry="27" fill="#d9b685"/><ellipse cx="40" cy="49" rx="10" ry="12" fill="#f1dbb8"/><path d="M37 45h6l-3 4z" fill="#594941"/>',
      warthog: '<path d="M20 34 14 22 28 28M60 34 66 22 52 28" fill="#a97566"/><ellipse cx="40" cy="42" rx="26" ry="23" fill="#c4947f"/><path d="M22 48Q18 60 28 55M58 48Q62 60 52 55" fill="#fff5df" stroke="#fff5df" stroke-width="3"/><ellipse cx="40" cy="50" rx="14" ry="9" fill="#dfb19b"/><circle cx="35" cy="50" r="1.5" fill="#8a6155"/><circle cx="45" cy="50" r="1.5" fill="#8a6155"/>',
      dinosaur: '<path d="M17 33 23 19 29 25 35 14 41 22 47 15 53 24 59 20 64 34" fill="#71996d"/><ellipse cx="40" cy="41" rx="25" ry="23" fill="#a6c58e"/><ellipse cx="40" cy="51" rx="18" ry="10" fill="#c7ddae"/><circle cx="34" cy="48" r="1.4" fill="#678664"/><circle cx="46" cy="48" r="1.4" fill="#678664"/>',
      pig: '<path d="M19 31 16 17 30 25M61 31 64 17 50 25" fill="#d99599"/><ellipse cx="40" cy="41" rx="25" ry="24" fill="#e8b3af"/><ellipse cx="40" cy="50" rx="13" ry="9" fill="#d98f92"/><circle cx="35" cy="50" r="1.7" fill="#9f676d"/><circle cx="45" cy="50" r="1.7" fill="#9f676d"/>',
      raccoon: '<path d="M19 31 18 17 31 25M61 31 62 17 49 25" fill="#716b68"/><ellipse cx="40" cy="41" rx="24" ry="24" fill="#b9b1a6"/><path d="M18 38Q28 29 40 39Q52 29 62 38Q55 48 45 45L40 41 35 45Q25 48 18 38" fill="#716b68"/><ellipse cx="40" cy="52" rx="12" ry="8" fill="#e6ddd1"/><path d="M37 47h6l-3 4z" fill="#504b49"/>',
      tree: '<path d="M19 65 21 14 28 19 34 8 41 17 48 9 54 20 62 14 61 65Q40 74 19 65Z" fill="#a68360"/><path d="M27 21v17m26-16v17M33 53v12m15-12v12" fill="none" stroke="#846344" stroke-width="2"/><path d="M25 14q-7-10 3-9 5 1 4 9M49 13q1-10 9-7 5 4-2 10" fill="#8da879"/>',
      potato: '<ellipse cx="40" cy="41" rx="25" ry="29" fill="#c5a17b"/><circle cx="25" cy="28" r="2" fill="#a77f5e"/><circle cx="55" cy="54" r="2" fill="#a77f5e"/>',
      robot: '<path d="M40 11V6M35 6h10" stroke="#778989" stroke-width="3" stroke-linecap="round"/><rect x="17" y="18" width="46" height="46" rx="12" fill="#b4c6c1"/><rect x="23" y="28" width="34" height="22" rx="8" fill="#dce8df"/><path d="M32 57h16" stroke="#778989" stroke-width="2" stroke-linecap="round"/>'
    };
    const face = shapes[person.type];
    return `<svg viewBox="0 0 80 80" aria-hidden="true"><rect width="80" height="80" fill="${person.background}"/>${face}${expression(role, "#704b43")}</svg>`;
  }

  function render(name, role, movie) {
    const person = profile(name, movie);
    if (person.type !== "woman" && person.type !== "man") return creature(person, role);
    const glasses = person.glasses ? '<g fill="none" stroke="#584e49" stroke-width="1.7"><circle cx="31" cy="39" r="6"/><circle cx="49" cy="39" r="6"/><path d="M37 39h6M25 38l-3-1M55 38l3-1"/></g>' : "";
    const lashes = person.type === "woman" && role === null ? '<path d="M28 37l-2-2m26 2 2-2" fill="none" stroke="#57453d" stroke-width="1.3" stroke-linecap="round"/>' : "";
    const freckles = person.freckles ? '<g fill="#a96e5c" opacity=".7"><circle cx="28" cy="46" r=".8"/><circle cx="31" cy="47" r=".8"/><circle cx="49" cy="47" r=".8"/><circle cx="52" cy="46" r=".8"/></g>' : "";
    const beard = person.beard ? `<path d="M24 46Q25 64 40 67Q55 64 56 46Q51 54 46 52Q40 56 34 52Q29 54 24 46Z" fill="${person.hair}"/>` : "";
    const mouthColor = person.beard && !person.older ? "#fff7e7" : "#704b43";
    const collars = [
      '<path d="M30 61Q40 72 50 61" fill="none" stroke="#fff9ed" stroke-width="3"/>',
      '<path d="M30 61l7 8 3-5 3 5 7-8" fill="#fff9ed" opacity=".85"/>',
      '<path d="M36 65h8v15h-8z" fill="#fff9ed" opacity=".65"/>'
    ];
    return `<svg viewBox="0 0 80 80" aria-hidden="true"><rect width="80" height="80" fill="${person.background}"/><g fill="${person.hair}">${hairBack[person.style]}</g><path d="M8 80Q10 63 29 60H51Q70 63 72 80Z" fill="${person.shirt}"/><path d="M34 52h12v10q-6 7-12 0z" fill="${person.skin}"/><ellipse cx="22" cy="40" rx="4" ry="6" fill="${person.skin}"/><ellipse cx="58" cy="40" rx="4" ry="6" fill="${person.skin}"/><ellipse cx="40" cy="37" rx="18" ry="22" fill="${person.skin}"/><g fill="${person.hair}">${hairFront[person.style]}</g><ellipse cx="29" cy="46" rx="4" ry="2" fill="#d98780" opacity=".3"/><ellipse cx="51" cy="46" rx="4" ry="2" fill="#d98780" opacity=".3"/>${beard}${lashes}${freckles}${expression(role, mouthColor)}${glasses}${collars[person.collar]}</svg>`;
  }

  root.DailyAvatars = { category, profile, render };
})(typeof globalThis === "undefined" ? window : globalThis);
