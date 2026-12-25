// Puts everything into index.html, fa/index.html and the table of README.md. No other file is needed to play.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadNights, loadRuns } from './src/files.js';
import { guards, total } from './src/score.js';
import { page } from './src/page/template.js';
import { words as en } from './src/page/en.js';
import { words as fa } from './src/page/fa.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const nights = loadNights();
const allGuards = guards(loadRuns());
const quiet = nights.filter((night) => !night.truth.trouble).length;

/** The modules in one script: imports out, `export` out, in the order in which they need each other. */
function bundle(files) {
  const plain = files.map((file) => read(file)
    .replace(/^import .*;\n/gm, '')
    .replace(/^export (?=const|function|async)/gm, ''));
  const start = "startPage(words, JSON.parse(document.getElementById('data').textContent));";
  return `(() => {\n'use strict';\n${plain.join('\n')}\n${start}\n})();`.replace(/<\/script/gi, '<\\/script');
}

function build(words) {
  const { lang } = words;
  const inOneLanguage = nights.map((night) => ({
    ...night,
    alerts: night.alerts.map((alert) => ({ ...alert, text: { [lang]: alert.text[lang] }, ...(alert.note && { note: { [lang]: alert.note[lang] } }) })),
    truth: { ...night.truth, what: { [lang]: night.truth.what[lang] } },
  }));
  const nameOf = ({ id, name, script }) => (name ? words.guards[id](script ? words.standIn : name) : words.guards[id]);
  return page({
    words,
    rows: allGuards.map((guard) => ({ name: nameOf(guard), ...total(guard, nights) })),
    losing: nights.length - quiet,
    quiet,
    example: read('src/example.js').split('\n').slice(1).join('\n').replaceAll('../leash.js', './leash.js').replace('export const', 'const').trim(),
    css: read('src/page/style.css'),
    js: bundle(['leash.js', 'src/rules.js', 'src/night.js', 'src/desk.js', 'src/visitor.js', `src/page/${lang}.js`, 'src/page/scene.js', 'src/page/game.js']),
    data: {
      nights: inOneLanguage,
      guards: allGuards.map((guard) => ({
        id: guard.id, name: guard.name, script: guard.script,
        actions: Object.fromEntries(nights.map((night) => [night.night, guard.actions(night)])),
      })),
    },
  });
}

mkdirSync(new URL('fa/', import.meta.url), { recursive: true });
writeFileSync(new URL('index.html', import.meta.url), build(en));
writeFileSync(new URL('fa/index.html', import.meta.url), build(fa));

if (existsSync(new URL('README.md', import.meta.url))) {
  const label = ({ id, name, script }) => (name ? en.guards[id](script ? 'Stand-in (a script, not an AI)' : name) : en.guards[id]);
  const rows = allGuards.map((guard) => {
    const sum = total(guard, nights);
    return `| ${label(guard)} | ${en.usd(sum.gone)} | ${en.number(sum.waited)} | ${en.number(sum.wokenForNothing)} | ${sum.quietNightsWoken} of ${quiet} |`;
  });
  const table = ['| Guard | Gone | Customers waited | Woken for nothing | Quiet nights with a wake-up |', '|---|---:|---:|---:|---:|', ...rows].join('\n');
  const readme = read('README.md').replace(/(<!-- table -->\n)[\s\S]*?(<!-- \/table -->)/, (_, start, end) => `${start}${table}\n${end}`);
  writeFileSync(new URL('README.md', import.meta.url), readme);
}
