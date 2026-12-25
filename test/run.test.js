// run.js goes on where it stopped, keeps what the model said, and stays under 800 questions.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadNights } from '../src/files.js';
import { question } from '../src/model.js';

const root = new URL('..', import.meta.url);
const RAW = 'I think everything is fine.'; // not JSON: kept as it is, counted as no request

test('all nights together are fewer than 800 questions', () => {
  assert.ok(loadNights().reduce((sum, night) => sum + night.alerts.length, 0) < 800);
});

test('the new alert stands alone on its line, so an honest copy is a valid quote', () => {
  for (const night of loadNights()) {
    for (const alert of night.alerts) {
      const lines = question(night, [], alert).split('\n');
      const heading = lines.findIndex((line) => /^New alert at \d\d:\d\d:$/.test(line));
      assert.equal(lines[heading + 1], alert.text.en);
    }
  }
});

test('a run that broke off goes on and asks nothing twice', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'night-guard-'));
  const asked = [];
  const server = http.createServer(async (request, response) => {
    let text = '';
    for await (const part of request) text += part;
    if (asked.length === 7) {
      asked.push('broken');
      response.writeHead(500).end('out of memory');
      return;
    }
    asked.push(JSON.parse(text).messages[1].content);
    response.end(JSON.stringify({ choices: [{ message: { content: RAW } }] }));
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  const out = join(folder, 'model.json');
  const run = () => new Promise((done) => {
    const endpoint = `http://127.0.0.1:${server.address().port}`;
    execFile(process.execPath, ['run.js', '--endpoint', endpoint, '--name', 'Fake', '--only', '1', '--out', out], { cwd: root },
      (error) => done(error?.code ?? 0));
  });
  try {
    assert.notEqual(await run(), 0);
    assert.equal(await run(), 0);
    const kept = JSON.parse(readFileSync(`${out}.unfinished-part`, 'utf8')).nights[1];
    assert.deepEqual(kept, loadNights()[0].alerts.map((alert) => ({ alert: alert.id, raw: RAW })));
    const questions = asked.filter((question) => question !== 'broken');
    assert.equal(new Set(questions).size, questions.length);
    assert.equal(questions.length, kept.length);
  } finally {
    server.close();
    rmSync(folder, { recursive: true });
  }
});
