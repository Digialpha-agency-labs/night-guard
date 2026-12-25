// What the page and the README promise: built from these files, no network, honest labels, links that cannot lie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { loadNights, loadRuns } from '../src/files.js';
import { fingerprint } from '../src/model.js';
import { fromLink, replay, toLink } from '../src/visitor.js';
import { answer } from '../src/example.js';

const root = new URL('..', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const nights = loadNights();

test('the pages and the table of the README are built from these files', () => {
  const paths = ['index.html', 'fa/index.html', 'README.md'];
  const before = paths.map(read);
  execFileSync(process.execPath, ['build.js'], { cwd: root });
  assert.deepEqual(paths.map(read), before);
});

test('the pages load nothing from anywhere', () => {
  for (const path of ['index.html', 'fa/index.html']) {
    assert.doesNotMatch(read(path), /<(script|img|iframe|source)[^>]+src=|<link[^>]+rel="(stylesheet|preload)|@import|url\(|fetch\(|XMLHttpRequest/);
  }
});

test('every run answers the questions of today, and a script is called a script', () => {
  for (const run of loadRuns()) {
    assert.equal(run.fingerprint, fingerprint(nights), run.name);
    assert.equal(run.script, run.name === 'Stand-in', run.name);
  }
});

test('the example of the README gives what its comment says', () => {
  assert.deepEqual(answer, { wake: true, order: { lever: 'freeze_account', target: 'A-1204', at: 130, until: 190, price: 1 }, why: 'allowed' });
  assert.ok(read('README.md').includes("const answer = decide(request, { now: 130, alerts, pulled, rules });"));
});

test('a link brings the same moves back, and a made-up link brings none', () => {
  const night = nights.find((each) => each.truth.name === 'employee-at-night');
  const first = night.alerts.find((alert) => alert.at === night.truth.firstSign);
  const moves = [{ at: 0, button: 'wake', line: 0 }, { at: first.at + 1, button: 'freeze', line: first.id }];
  const back = fromLink(toLink(night, moves), nights);
  assert.deepEqual(back, { night, moves });
  assert.equal(replay(night, back.moves, 'fa').actions.length, 2, 'the leash accepts the Persian line too');

  assert.equal(fromLink('#99/0W0', nights), null);
  for (const hash of ['#7/zzW0', '#7/5W0.4W0', '#7/0F9', '#7/0F0', '#7/hello', `#7/${'0W0.'.repeat(80)}0W0`]) {
    assert.equal(fromLink(hash, nights).moves, null, hash);
  }
});
