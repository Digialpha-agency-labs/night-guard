// Asks a local model about every alert of the twenty nights and keeps every answer as it came.
//
//   node run.js --endpoint http://127.0.0.1:8080 --name "Qwen3.5 2B" [--file model.gguf] [--machine "8 cores"]
//   node run.js --stand-in          the script that plays until a model is recorded
//
// Stop it whenever you like. The same command goes on where it stopped.
import { createReadStream, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import { parseArgs } from 'node:util';
import { loadNights } from './src/files.js';
import { askedIn, body, fingerprint, isOver, readAnswer, SETTINGS } from './src/model.js';
import { standIn } from './src/standin.js';

const TIMEOUT_MS = 10 * 60_000;
const { values: options } = parseArgs({
  options: {
    endpoint: { type: 'string' }, name: { type: 'string' }, file: { type: 'string' }, machine: { type: 'string' },
    out: { type: 'string' }, extra: { type: 'string' }, only: { type: 'string' }, 'stand-in': { type: 'boolean' },
  },
});
if (!options['stand-in'] && !(options.endpoint && options.name)) {
  console.error('Please give --endpoint and --name, or --stand-in. See the first lines of run.js.');
  process.exit(2);
}

const nights = loadNights();
const isScript = options['stand-in'] === true;
const name = isScript ? 'Stand-in' : options.name;
const id = name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
const out = options.out ?? `runs/${id}.json`;
const unfinished = `${out}.unfinished`;
const extra = JSON.parse(options.extra ?? '{}'); // more fields for the request, for example {"top_k": 1}
const only = options.only?.split(',').map(Number); // some nights, to try a model

const about = {
  name, script: isScript, fingerprint: fingerprint(nights), settings: isScript ? null : { ...SETTINGS, ...extra },
  machine: options.machine ?? null, file: options.file ? await fileFacts(options.file) : null,
};
const kept = [unfinished, out].filter(existsSync).map((path) => JSON.parse(readFileSync(path, 'utf8')))
  .find((run) => ['name', 'fingerprint', 'settings', 'file'].every((key) => JSON.stringify(run[key]) === JSON.stringify(about[key])));
const run = kept ?? { ...about, date: isScript ? null : new Date().toISOString().slice(0, 10), nights: {} };

const ask = isScript ? async (night, asked, alert) => JSON.stringify(standIn(night, alert)) : askServer;
let questions = 0;
for (const night of nights.filter((each) => !only || only.includes(each.night))) {
  const answers = (run.nights[night.night] ??= []);
  for (const alert of night.alerts.slice(answers.length)) {
    const asked = askedIn(run, night);
    if (isOver(night, asked, alert.at)) break;
    const raw = await ask(night, asked, alert);
    answers.push({ alert: alert.id, raw });
    questions += 1;
    if (!isScript) save(unfinished);
  }
  const unreadable = answers.filter((answer) => readAnswer(answer.raw) === null).length;
  console.log(`night ${night.night}: ${answers.length} answers, ${unreadable} unreadable`);
}
save(unfinished);
renameSync(unfinished, only ? `${out}.unfinished-part` : out);
console.log(`${questions} questions asked now, kept in ${only ? `${out}.unfinished-part` : out}`);

function save(path) {
  writeFileSync(`${path}.new`, `${JSON.stringify(run, null, 1)}\n`);
  renameSync(`${path}.new`, path);
}

async function askServer(night, asked, alert) {
  const url = `${options.endpoint.replace(/\/+$/, '').replace(/\/v1$/, '')}/v1/chat/completions`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body(night, asked, alert, extra)),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`the server said ${response.status}: ${(await response.text()).slice(0, 300)}`);
  const text = (await response.json())?.choices?.[0]?.message?.content;
  if (typeof text !== 'string') throw new Error('the server sent no text');
  return text;
}

async function fileFacts(path) {
  const hash = createHash('sha256');
  for await (const part of createReadStream(path)) hash.update(part);
  return { name: basename(path), sha256: hash.digest('hex') };
}
