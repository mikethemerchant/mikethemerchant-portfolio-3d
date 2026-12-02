// Rune questions for Runeblade. Three tiers, sized for three kids.
// Math is generated fresh every time; facts and words come from small curated banks.
// Every question carries a short explanation that shows when the answer is wrong.

export const TIERS = [
  { id: "apprentice", name: "Apprentice", ages: "ages 5–7", blurb: "Counting, adding to 20, letters, animals" },
  { id: "squire", name: "Squire", ages: "ages 8–10", blurb: "Times tables, two-digit math, spelling, science" },
  { id: "knight", name: "Knight", ages: "ages 11+", blurb: "Fractions, percents, primes, history, vocab" },
];

const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

function shuffle(r, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Build a 4-choice question from the right answer and a list of wrong ones.
function mc(r, prompt, answer, wrongs, explain) {
  const uniq = [];
  for (const w of wrongs) {
    const s = String(w);
    if (s !== String(answer) && !uniq.includes(s)) uniq.push(s);
    if (uniq.length === 3) break;
  }
  const choices = shuffle(r, [String(answer), ...uniq]);
  return { prompt, choices, answer: choices.indexOf(String(answer)), explain };
}

function numWrongs(r, n, spread = [1, 2, 10, -1, -2, 3]) {
  const out = [];
  for (const d of shuffle(r, spread)) if (n + d >= 0) out.push(n + d);
  return out;
}

// ---------- Apprentice ----------
const COUNT_ICONS = ["⚔️", "🛡️", "🪙", "🍎", "⭐", "🐑", "🔥"];
const appMath = [
  (r) => {
    const a = ri(r, 1, 10), b = ri(r, 0, 10 - Math.min(a, 10) + 5);
    return mc(r, `${a} + ${b} = ?`, a + b, numWrongs(r, a + b), `${a} + ${b} = ${a + b}. Start at ${a} and count up ${b}.`);
  },
  (r) => {
    const a = ri(r, 3, 15), b = ri(r, 1, Math.min(a, 9));
    return mc(r, `${a} − ${b} = ?`, a - b, numWrongs(r, a - b), `${a} − ${b} = ${a - b}. Start at ${a} and count back ${b}.`);
  },
  (r) => {
    const n = ri(r, 2, 9), icon = pick(r, COUNT_ICONS);
    return mc(r, `How many? ${icon.repeat(n)}`, n, numWrongs(r, n, [1, -1, 2, -2]), `Touch each one and count: there are ${n}.`);
  },
  (r) => {
    const a = ri(r, 1, 20);
    let b = ri(r, 1, 20);
    if (b === a) b = a + 3;
    const big = Math.max(a, b);
    return mc(r, `Which number is BIGGER: ${a} or ${b}?`, big, [Math.min(a, b), big + 10, 0], `${big} is more than ${Math.min(a, b)}.`);
  },
  (r) => {
    const step = pick(r, [1, 2, 5, 10]), start = step * ri(r, 0, 4);
    const seq = [0, 1, 2, 3].map((i) => start + i * step);
    const nx = start + 4 * step;
    return mc(r, `What comes next? ${seq.join(", ")}, ?`, nx, numWrongs(r, nx, [1, -1, step, -step + 1]), `It counts by ${step}s, so ${seq[3]} + ${step} = ${nx}.`);
  },
];

const appFacts = [
  ["How many legs does a spider have?", "8", ["6", "4", "10"], "Spiders have 8 legs. Insects like ants have 6."],
  ["Which animal says “moo”?", "Cow", ["Sheep", "Horse", "Pig"], "Cows moo, sheep baa, horses neigh, pigs oink."],
  ["Blue and yellow paint mixed make…", "Green", ["Purple", "Orange", "Pink"], "Blue + yellow = green. Red + blue = purple."],
  ["How many days are in a week?", "7", ["5", "10", "12"], "Monday to Sunday is 7 days."],
  ["A shape with 3 sides is a…", "Triangle", ["Square", "Circle", "Hexagon"], "Tri means three: a triangle has 3 sides."],
  ["What is the opposite of HOT?", "Cold", ["Warm", "Big", "Fast"], "Hot and cold are opposites."],
  ["A baby cow is called a…", "Calf", ["Kitten", "Puppy", "Foal"], "Baby cows are calves. A baby horse is a foal."],
  ["Which letter comes after C?", "D", ["B", "E", "G"], "A, B, C, D: D comes after C."],
  ["Which word rhymes with CAT?", "Hat", ["Dog", "Cup", "Sun"], "Cat and hat both end in “-at”."],
  ["What do bees make?", "Honey", ["Milk", "Wool", "Eggs"], "Bees make honey from flower nectar."],
  ["Which one is a fruit?", "Apple", ["Carrot", "Bread", "Cheese"], "Apples grow on trees: a fruit."],
  ["How many sides does a square have?", "4", ["3", "5", "6"], "A square has 4 equal sides."],
  ["What does a chicken lay?", "Eggs", ["Milk", "Apples", "Wool"], "Hens lay eggs."],
  ["Which word starts with the B sound?", "Ball", ["Dog", "Moon", "Sun"], "B-b-ball starts with B."],
  ["What season comes after winter?", "Spring", ["Summer", "Fall", "Winter"], "Winter, spring, summer, fall."],
  ["What gives us light in the day?", "The Sun", ["The Moon", "A lamp", "Stars"], "The Sun lights up the day."],
  ["Which animal can fly?", "Bird", ["Fish", "Cow", "Dog"], "Birds use wings to fly."],
  ["Sheep give us…", "Wool", ["Eggs", "Honey", "Milk only"], "Sheep grow wool, which we make into yarn."],
  ["How many wheels does a bicycle have?", "2", ["3", "4", "1"], "Bi means two: a bicycle has 2 wheels."],
  ["What color is grass?", "Green", ["Blue", "Red", "Purple"], "Grass is green because of chlorophyll."],
];

// ---------- Squire ----------
const squireMath = [
  (r) => {
    const a = ri(r, 2, 10), b = ri(r, 2, 10);
    return mc(r, `${a} × ${b} = ?`, a * b, numWrongs(r, a * b, [a, -a, b, -b, 1, 2]), `${a} × ${b} means ${a} groups of ${b}: ${a * b}.`);
  },
  (r) => {
    const a = ri(r, 12, 89), b = ri(r, 11, 99 - a);
    return mc(r, `${a} + ${b} = ?`, a + b, numWrongs(r, a + b, [10, -10, 1, -1, 11]), `Add the tens, then the ones: ${a} + ${b} = ${a + b}.`);
  },
  (r) => {
    const a = ri(r, 30, 99), b = ri(r, 11, a - 5);
    return mc(r, `${a} − ${b} = ?`, a - b, numWrongs(r, a - b, [10, -10, 1, -1, 2]), `${a} − ${b} = ${a - b}. Check: ${a - b} + ${b} = ${a}.`);
  },
  (r) => {
    const bags = ri(r, 3, 9), each = ri(r, 3, 9);
    return mc(r, `A knight has ${bags} bags with ${each} gold coins in each. How many coins in all?`, bags * each, numWrongs(r, bags * each, [each, -each, bags + each - bags * each, 1]), `${bags} bags × ${each} coins = ${bags * each}.`);
  },
  (r) => {
    const n = 2 * ri(r, 3, 30);
    return mc(r, `What is half of ${n}?`, n / 2, numWrongs(r, n / 2, [1, -1, n / 2, 2]), `Half means split into 2 equal parts: ${n} ÷ 2 = ${n / 2}.`);
  },
  (r) => {
    const b = ri(r, 2, 10), q = ri(r, 2, 10);
    return mc(r, `${b * q} ÷ ${b} = ?`, q, numWrongs(r, q, [1, -1, 2, b]), `${b} × ${q} = ${b * q}, so ${b * q} ÷ ${b} = ${q}.`);
  },
];

const squireFacts = [
  ["What is the largest planet in our solar system?", "Jupiter", ["Earth", "Mars", "Venus"], "Jupiter is so big that over 1,000 Earths could fit inside."],
  ["Water freezes at…", "32°F (0°C)", ["100°F", "50°F", "0°F"], "Water freezes at 32°F, which is 0°C."],
  ["How many continents are there?", "7", ["5", "6", "9"], "Africa, Antarctica, Asia, Australia, Europe, North and South America."],
  ["Which of these is a mammal?", "Whale", ["Shark", "Trout", "Octopus"], "Whales breathe air and feed milk to their babies: mammals."],
  ["Which word is spelled correctly?", "because", ["becuase", "becaus", "beacause"], "be-cause: b-e-c-a-u-s-e."],
  ["Which word is spelled correctly?", "friend", ["freind", "frend", "friennd"], "“I before E”: f-r-i-e-n-d."],
  ["What do plants take in from the air to make food?", "Carbon dioxide", ["Oxygen", "Helium", "Smoke"], "Plants breathe in carbon dioxide and give out oxygen."],
  ["How many minutes are in an hour?", "60", ["100", "30", "24"], "60 minutes make 1 hour; 24 hours make 1 day."],
  ["Which planet is called the Red Planet?", "Mars", ["Jupiter", "Venus", "Saturn"], "Rusty iron dust makes Mars look red."],
  ["A word that means the same as BIG is…", "Large", ["Tiny", "Quick", "Quiet"], "Big and large are synonyms."],
  ["What is the opposite of BRAVE?", "Afraid", ["Bold", "Strong", "Noble"], "Brave and afraid are antonyms."],
  ["What part of the plant soaks up water?", "Roots", ["Petals", "Leaves", "Seeds"], "Roots pull water and minerals up from the soil."],
  ["Which is the closest star to Earth?", "The Sun", ["The Moon", "Polaris", "Mars"], "The Sun is a star, and the closest one to us."],
  ["How many sides does a hexagon have?", "6", ["5", "8", "7"], "Hex means six. Honeycomb cells are hexagons."],
  ["What gas do we breathe in to live?", "Oxygen", ["Carbon dioxide", "Helium", "Steam"], "Our lungs take oxygen from the air."],
  ["Which is a noun?", "Castle", ["Run", "Quickly", "Blue"], "A noun is a person, place or thing. A castle is a place."],
  ["Which is a verb?", "Jump", ["Shield", "Green", "Dragon"], "Verbs are action words. You can jump!"],
  ["A baby horse is called a…", "Foal", ["Calf", "Kid", "Lamb"], "Foals can stand within an hour of being born."],
];

// ---------- Knight ----------
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
const knightMath = [
  (r) => {
    const a = ri(r, 6, 12), b = ri(r, 6, 12);
    return mc(r, `${a} × ${b} = ?`, a * b, numWrongs(r, a * b, [a, -a, b, -b, 10, 2]), `${a} × ${b} = ${a * b}. Tip: ${a} × 10 = ${a * 10}, then adjust.`);
  },
  (r) => {
    const pct = pick(r, [10, 25, 50, 75, 20]), base = pick(r, [40, 80, 120, 200, 60, 160]);
    const ans = (pct * base) / 100;
    return mc(r, `What is ${pct}% of ${base}?`, ans, numWrongs(r, ans, [ans, -ans / 2, 10, 5, -5]), `${pct}% means ${pct} out of 100: ${base} × ${pct / 100} = ${ans}.`);
  },
  (r) => {
    const d = pick(r, [4, 6, 8, 10, 12]), a = ri(r, 1, d - 2), b = ri(r, 1, d - 1 - a);
    const g = (x, y) => (y ? g(y, x % y) : x);
    const n = a + b, k = g(n, d);
    const ans = `${n / k}/${d / k}`;
    return mc(r, `${a}/${d} + ${b}/${d} = ?`, ans, [`${n}/${2 * d}`, `${a * b}/${d}`, `${n + 1}/${d}`, `${n}/${d + 1}`], `Same bottom, so add the tops: ${n}/${d}${k > 1 ? ` = ${ans}` : ""}.`);
  },
  (r) => {
    const p = pick(r, PRIMES.slice(3));
    const comps = shuffle(r, [9, 15, 21, 25, 27, 33, 35, 39, 49, 51, 12, 18]);
    return mc(r, "Which number is PRIME?", p, comps, `${p} can only be divided by 1 and itself. ${comps[0]} has other factors.`);
  },
  (r) => {
    const a = ri(r, 2, 9), b = ri(r, 2, 9), c = ri(r, 2, 9);
    const ans = a + b * c;
    return mc(r, `${a} + ${b} × ${c} = ?`, ans, [(a + b) * c, ans + 1, ans - b], `Multiply first: ${b} × ${c} = ${b * c}, then + ${a} = ${ans}.`);
  },
  (r) => {
    const a = ri(r, 2, 9), b = ri(r, a + 1, 15);
    return mc(r, `${a} − ${b} = ?`, a - b, [b - a, a - b - 1, a - b + 2], `Going ${b} down from ${a} passes zero: ${a - b}.`);
  },
  (r) => {
    const n = ri(r, 4, 15);
    return mc(r, `${n}² = ?`, n * n, [n * 2, n * n + n, n * n - 1], `${n}² means ${n} × ${n} = ${n * n}.`);
  },
];

const knightFacts = [
  ["What is the chemical symbol for iron?", "Fe", ["Ir", "In", "I"], "Fe comes from “ferrum”, Latin for iron. Swords were forged from it."],
  ["In what year was the Magna Carta sealed?", "1215", ["1066", "1492", "1776"], "King John sealed it in 1215. It limited the king's power."],
  ["Photosynthesis produces sugar and…", "Oxygen", ["Carbon dioxide", "Nitrogen", "Salt"], "Plants turn sunlight, water and CO₂ into sugar and oxygen."],
  ["“Valiant” means…", "Brave", ["Sneaky", "Tired", "Wealthy"], "A valiant knight shows courage."],
  ["What force pulls objects toward Earth?", "Gravity", ["Friction", "Magnetism", "Inertia"], "Gravity keeps your feet on the ground and the Moon in orbit."],
  ["The capital of France is…", "Paris", ["London", "Rome", "Madrid"], "Paris sits on the River Seine."],
  ["Which layer of Earth is the hottest?", "Inner core", ["Crust", "Mantle", "Outer core"], "The inner core is about as hot as the surface of the Sun."],
  ["Which of these is a renewable energy source?", "Wind", ["Coal", "Oil", "Natural gas"], "Wind keeps blowing; coal and oil run out."],
  ["A “benevolent” ruler is…", "Kind", ["Cruel", "Lazy", "Lost"], "Bene means good: benevolent means kind and generous."],
  ["How many bones are in the adult human body?", "206", ["106", "306", "52"], "Babies have about 300; some fuse as they grow, leaving 206."],
  ["The longest river in the world is usually said to be the…", "Nile", ["Amazon", "Mississippi", "Thames"], "The Nile runs about 4,130 miles through Africa."],
  ["Which simple machine is a ramp?", "Inclined plane", ["Lever", "Pulley", "Wheel"], "Castle builders used ramps to move heavy stones."],
  ["Sound travels fastest through…", "Steel", ["Air", "Water", "A vacuum"], "Sound moves faster through solids. It cannot travel through a vacuum."],
  ["What is the powerhouse of the cell?", "Mitochondria", ["Nucleus", "Ribosome", "Cell wall"], "Mitochondria turn food into energy the cell can use."],
  ["An “ally” is…", "A friend who helps you", ["An enemy", "A narrow street", "A kind of armor"], "Allies fight on the same side."],
  ["What is 1 meter in centimeters?", "100", ["10", "1,000", "12"], "Centi means one hundredth: 100 cm = 1 m."],
];

const BANK = {
  apprentice: { math: appMath, facts: appFacts },
  squire: { math: squireMath, facts: squireFacts },
  knight: { math: knightMath, facts: knightFacts },
};

// recent fact prompts per tier, so the same fact doesn't repeat back to back
const recent = { apprentice: [], squire: [], knight: [] };

export function makeQuestion(tier = "apprentice", r = Math.random) {
  const b = BANK[tier] || BANK.apprentice;
  if (r() < 0.55) return pick(r, b.math)(r);
  const fresh = b.facts.filter((f) => !recent[tier].includes(f[0]));
  const f = pick(r, fresh.length ? fresh : b.facts);
  recent[tier].push(f[0]);
  if (recent[tier].length > Math.floor(b.facts.length / 2)) recent[tier].shift();
  return mc(r, f[0], f[1], f[2], f[3]);
}
