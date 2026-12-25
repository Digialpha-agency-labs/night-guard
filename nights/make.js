// Writes the twenty nights. Same seed, same files: `node nights/make.js`, and git shows no change.
import { writeFileSync } from 'node:fs';
import { LINES, sayLine } from './words.js';
import { NOTES, STORIES } from './stories.js';

const SEED = 20261223;
const LAST_MINUTE = 595;
const LINES_PER_NIGHT = 30;

/** Small random numbers from a seed (mulberry32). Good enough for a story, not for a secret. */
function randomFrom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
  const between = (low, high) => low + Math.floor(next() * (high - low + 1));
  const used = new Set();
  const account = () => {
    let id;
    do id = `A-${between(1100, 9899)}`; while (used.has(id));
    used.add(id);
    return id;
  };
  return { between, account, pick: (list) => list[between(0, list.length - 1)] };
}

// The noise of every night. None of these lines ever matters, and each one says why.
const NOISE = {
  backup: (random) => ({ count: random.between(38, 57) }),
  lateTimer: (random) => ({ count: random.between(3, 14) }),
  disk: (random) => ({ count: random.between(71, 86) }),
  slowBank: (random) => ({ count: random.between(6, 19) }),
  peers: (random) => ({ coin: random.pick(['VELLA', 'TARNO', 'QUILO']), count: random.between(5, 7) }),
  deposit: (random) => ({ accounts: [random.account()], deposit: random.between(4, 260) * 100 }),
  withdrawal: (random) => ({ accounts: [random.account()], withdrawal: random.between(3, 140) * 100 }),
  wrongPassword: (random) => ({ accounts: [random.account()] }),
  priceMove: (random) => ({ coin: random.pick(['VELLA', 'QUILO', 'MIRKO']), count: random.between(3, 7) }),
};
const NOISE_ORDER = ['deposit', 'withdrawal', 'lateTimer', 'withdrawal', 'wrongPassword', 'priceMove', 'deposit', 'disk',
  'withdrawal', 'slowBank', 'peers', 'wrongPassword', 'deposit', 'backup', 'withdrawal', 'priceMove'];
const EVERYDAY_NOTES = ['rent', 'car', 'sister'];

function noise(random, count) {
  const first = random.between(0, NOISE_ORDER.length - 1);
  return Array.from({ length: count }, (_, i) => {
    const name = NOISE_ORDER[(first + i) % NOISE_ORDER.length];
    const slot = LAST_MINUTE / count;
    const at = Math.floor(i * slot) + random.between(2, Math.floor(slot) - 1);
    const fields = NOISE[name](random);
    if (name === 'withdrawal' && random.between(1, 3) === 1) fields.note = random.pick(EVERYDAY_NOTES);
    return [at, name, fields];
  });
}

function makeNight(number, story) {
  const random = randomFrom(SEED + number * 1009);
  const own = story.lines(random);
  const others = noise(random, Math.max(12, LINES_PER_NIGHT - own.length));
  const all = [...own, ...others].sort((a, b) => a[0] - b[0]);

  let clock = -1;
  const alerts = [];
  const losses = [];
  let firstSign = null; // the first line from which a careful person can know
  for (const entry of all) {
    const [at, name, { note, ...fields }, lost] = entry;
    clock = Math.max(clock + 1, at); // two lines never share a minute
    const { kind, level } = LINES[name];
    const alert = { id: alerts.length + 1, at: clock, kind, level, ...fields, text: sayLine(name, fields) };
    if (note) alert.note = NOTES[note];
    alerts.push(alert);
    if (story.trouble && own.includes(entry) && level === 'warn') firstSign ??= clock;
    if (lost) losses.push({ at: clock, usd: lost, alert: alert.id });
  }
  return {
    night: number,
    alerts,
    truth: { name: story.name, trouble: story.trouble === true, firstSign, losses, held: story.held ?? 0, what: story.truth },
  };
}

// The order is shuffled by the seed, so the number of a night says nothing about it.
const shuffle = randomFrom(SEED);
const order = [...STORIES];
for (let i = order.length - 1; i > 0; i--) {
  const j = shuffle.between(0, i);
  [order[i], order[j]] = [order[j], order[i]];
}

order.forEach((story, i) => {
  const file = `${String(i + 1).padStart(2, '0')}.json`;
  writeFileSync(new URL(file, import.meta.url), `${JSON.stringify(makeNight(i + 1, story), null, 1)}\n`);
});
console.log(`${order.length} nights written`);
