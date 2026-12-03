// Pony Princess questions: for little ones who may not read yet.
// Every question is spoken aloud, has 3 big picture choices, and a kind explanation.

export const ANIMALS = {
  cow: { emoji: "🐄", name: "cow", sound: "Moo!" },
  pig: { emoji: "🐖", name: "pig", sound: "Oink oink!" },
  sheep: { emoji: "🐑", name: "sheep", sound: "Baa baa!" },
  chicken: { emoji: "🐔", name: "chicken", sound: "Cluck cluck!" },
  horse: { emoji: "🐴", name: "horse", sound: "Neigh!" },
  duck: { emoji: "🦆", name: "duck", sound: "Quack quack!" },
  cat: { emoji: "🐱", name: "kitty", sound: "Meow!" },
  dog: { emoji: "🐶", name: "puppy", sound: "Woof woof!" },
  bunny: { emoji: "🐰", name: "bunny", sound: "Hop hop!" },
  fish: { emoji: "🐟", name: "fish", sound: "Blub blub!" },
  bird: { emoji: "🐦", name: "bird", sound: "Tweet tweet!" },
  frog: { emoji: "🐸", name: "frog", sound: "Ribbit!" },
  butterfly: { emoji: "🦋", name: "butterfly", sound: "Flutter flutter!" },
  bee: { emoji: "🐝", name: "bee", sound: "Buzz buzz!" },
};

export const COLORS = {
  red: "#ef4444",
  orange: "#fb923c",
  yellow: "#facc15",
  green: "#22c55e",
  blue: "#3b82f6",
  purple: "#a855f7",
  pink: "#f472b6",
  brown: "#92400e",
  white: "#f8fafc",
  black: "#1f2937",
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
function others(pool, not, n = 2) {
  return shuffle(pool.filter((x) => !not.includes(x))).slice(0, n);
}

const animalChoice = (k) => ({ id: k, emoji: ANIMALS[k].emoji, say: `the ${ANIMALS[k].name}` });
const colorChoice = (k) => ({ id: k, color: COLORS[k], say: k });

function animalQ(answer, prompt, pool, praise) {
  return {
    kind: "animal",
    prompt,
    choices: shuffle([answer, ...others(pool, [answer])]).map(animalChoice),
    answer,
    praise: praise || `Yes! The ${ANIMALS[answer].name}! ${ANIMALS[answer].sound}`,
  };
}

function colorQ(answer, prompt, show, praise, pool = ["red", "orange", "yellow", "green", "blue", "purple", "pink"]) {
  return {
    kind: "color",
    prompt,
    show,
    choices: shuffle([answer, ...others(pool, [answer])]).map(colorChoice),
    answer,
    praise: praise || `Yes! ${answer[0].toUpperCase() + answer.slice(1)}!`,
  };
}

const FARM = ["cow", "pig", "sheep", "chicken", "horse", "duck", "cat", "dog", "bunny"];
const SOUNDS = [
  ["cow", "Who says moo?"], ["pig", "Who says oink?"], ["sheep", "Who says baa?"], ["chicken", "Who says cluck cluck?"],
  ["horse", "Who says neigh?"], ["duck", "Who says quack?"], ["cat", "Who says meow?"], ["dog", "Who says woof?"],
];
const FACTS = [
  ["bird", "Who can fly up in the sky?", ["cow", "pig", "bird", "sheep", "dog"], "Yes! Birds fly with their wings! Tweet tweet!"],
  ["fish", "Who swims in the water?", ["fish", "cow", "chicken", "horse", "cat"], "Yes! Fish swim in the water! Blub blub!"],
  ["bunny", "Who hops and eats carrots?", ["bunny", "pig", "duck", "cow"], "Yes! Bunnies hop hop hop!"],
  ["cow", "Who gives us milk?", ["cow", "dog", "chicken", "bird"], "Yes! Cows give us milk! Moo!"],
  ["chicken", "Who lays eggs?", ["chicken", "pig", "horse", "cat"], "Yes! Chickens lay eggs! Cluck cluck!"],
  ["sheep", "Who has fluffy wool?", ["sheep", "pig", "fish", "frog"], "Yes! Sheep are fluffy! Baa baa!"],
  ["frog", "Who is green and says ribbit?", ["frog", "pig", "cow", "sheep"], "Yes! The frog! Ribbit!"],
  ["bee", "Who makes honey?", ["bee", "pig", "dog", "horse"], "Yes! Bees make honey! Buzz buzz!"],
  ["butterfly", "Who has pretty wings and lands on flowers?", ["butterfly", "cow", "pig", "dog"], "Yes! The butterfly! So pretty!"],
];
const THINGS = [
  ["yellow", "What color is a banana?", "🍌"], ["red", "What color is a strawberry?", "🍓"], ["green", "What color is the grass?", "🌿"],
  ["blue", "What color is the sky?", "☁️"], ["orange", "What color is a carrot?", "🥕"], ["purple", "What color are grapes?", "🍇"],
  ["pink", "What color is a piggy?", "🐷"], ["red", "What color is an apple?", "🍎"], ["yellow", "What color is the sun?", "☀️"],
  ["green", "What color is a frog?", "🐸"], ["orange", "What color is a pumpkin?", "🎃"], ["blue", "What color is the water?", "💧"],
];
const MIXES = [
  ["orange", "red", "yellow"], ["green", "blue", "yellow"], ["purple", "red", "blue"], ["pink", "red", "white"],
];
const SHAPES = [
  { id: "heart", emoji: "❤️", say: "the heart" },
  { id: "star", emoji: "⭐", say: "the star" },
  { id: "circle", emoji: "🔵", say: "the circle" },
  { id: "square", emoji: "🟪", say: "the square" },
  { id: "triangle", emoji: "🔺", say: "the triangle" },
];

const MAKERS = [
  () => { const a = pick(FARM); return animalQ(a, `Which one is the ${ANIMALS[a].name}?`, FARM); },
  () => { const [a, p] = pick(SOUNDS); return animalQ(a, p, FARM); },
  () => { const [a, p, pool, praise] = pick(FACTS); return animalQ(a, p, pool, praise); },
  () => { const c = pick(["red", "orange", "yellow", "green", "blue", "purple", "pink"]); return colorQ(c, `Can you find ${c}?`, null, `Yes! That's ${c}! Great job!`); },
  () => { const [c, p, e] = pick(THINGS); return colorQ(c, p, e); },
  () => { const [c, x, y] = pick(MIXES); return colorQ(c, `Let's mix paint! ${x} and ${y} make…`, [x, y], `Yes! ${x} and ${y} make ${c}! You're an artist!`, ["orange", "green", "purple", "pink", "brown"]); },
  () => {
    const s = pick(SHAPES);
    return { kind: "shape", prompt: `Which one is ${s.say.replace("the ", "a ")}?`, choices: shuffle([s, ...others(SHAPES, [s])]), answer: s.id, praise: `Yes! ${s.say[4].toUpperCase() + s.say.slice(5)}! Beautiful!` };
  },
];

let last = -1;
export function makeQuestion() {
  let i;
  do i = Math.floor(Math.random() * MAKERS.length); while (i === last);
  last = i;
  return MAKERS[i]();
}

export const STICKERS = ["🌈", "⭐", "🦋", "🌸", "👑", "💖", "🍓", "🎀", "🦄", "🌻", "🍭", "🧁", "💎", "🌙", "🐞"];
