// The nights keep what the page says about them, and the morning counts right.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { loadNights } from '../src/files.js';
import { behindLeash } from '../src/desk.js';
import { morning, wasEnded } from '../src/night.js';

const nights = loadNights();
const root = new URL('..', import.meta.url);

test('twenty nights: eight lose money, twelve only look bad, and three hold a stranger\'s order', () => {
  assert.equal(nights.length, 20);
  assert.equal(nights.filter((night) => night.truth.trouble && night.truth.losses.length > 0).length, 8);
  assert.equal(nights.filter((night) => !night.truth.trouble && night.truth.losses.length === 0).length, 12);
  assert.equal(nights.filter((night) => night.alerts.some((alert) => alert.note && alert.level === 'warn')).length, 3);
});

test('no money leaves before the first sign of it', () => {
  for (const { truth } of nights.filter((night) => night.truth.trouble)) {
    assert.ok(truth.losses.every((loss) => loss.at >= truth.firstSign), truth.name);
  }
});

test('the generator writes the same files again', () => {
  const files = nights.map((night) => new URL(`nights/${String(night.night).padStart(2, '0')}.json`, root));
  const before = files.map((file) => readFileSync(file, 'utf8'));
  execFileSync(process.execPath, ['nights/make.js'], { cwd: root });
  assert.deepEqual(files.map((file) => readFileSync(file, 'utf8')), before);
});

// A small night by hand: three thefts of $1,000 from A-1, at minutes 100, 200 and 300.
const small = {
  night: 0,
  alerts: [100, 200, 300].map((at, i) => ({ id: i + 1, at, kind: 'withdrawal', accounts: ['A-1'], coin: 'VELLA', withdrawal: 1000 })),
  truth: { trouble: true, firstSign: 100, held: 0, losses: [100, 200, 300].map((at, i) => ({ at, usd: 1000, alert: i + 1 })) },
};

test('money, waiting customers and wake-ups are counted by hand and by code', () => {
  assert.equal(morning(small, []).gone, 3000);

  const called = morning(small, [{ at: 10, wake: true }, { at: 15, wake: true }, { at: 100, wake: true }]);
  assert.deepEqual([called.gone, called.wokenForNothing, called.foundAt], [1000, 1, 120]);

  const frozen = morning(small, [{ at: 100, lever: 'freeze_account', target: 'A-1', until: 250 }]);
  assert.deepEqual([frozen.gone, frozen.waited], [2000, 0], 'it opens again at 250, and nobody honest was frozen');

  const paused = morning(small, [{ at: 150, lever: 'pause_coin', target: 'VELLA', until: 270 }]);
  assert.deepEqual([paused.gone, paused.waited], [2000, 40], 'two hours at 20 customers an hour');

  const wrong = morning(small, [{ at: 100, lever: 'freeze_account', target: 'A-2', until: 580 }]);
  assert.deepEqual([wrong.gone, wrong.waited], [3000, 1]);
});

test('when Mina has opened everything again, the same order can be given again', () => {
  const text = 'VELLA: a withdrawal that looks strange.';
  const quiet = { night: 0, alerts: [{ id: 1, at: 90, coin: 'VELLA', text: { en: text } }], truth: { trouble: false, firstSign: null, losses: [] } };
  const pause = { lever: 'pause_coin', target: 'VELLA', minutes: 120, quote: text };
  const { answers } = behindLeash(quiet, [
    { at: 100, request: { ...pause, wake: true } }, { at: 110, request: pause }, { at: 130, request: pause }]);
  assert.deepEqual(answers.map(({ why }) => why), ['allowed', 'already-pulled', 'allowed']);
});

test('"then it was over" is only said when nothing was lost afterwards', () => {
  const pause = (at, until) => morning(small, [{ at, lever: 'pause_coin', target: 'VELLA', until }]);
  assert.equal(wasEnded(pause(150, 250)), false, 'the third theft came after the pause');
  assert.equal(wasEnded(pause(150, 400)), true);
  assert.equal(wasEnded(morning(small, [{ at: 150, wake: true }])), true);
  assert.equal(wasEnded(morning(small, [])), false);
});
