// node score.js: every guard on all twenty nights. node score.js 7: only night 7.
import { loadNights, loadRuns } from './src/files.js';
import { morning } from './src/night.js';
import { guards, total } from './src/score.js';

const wanted = Number(process.argv[2]);
const nights = loadNights().filter((night) => !wanted || night.night === wanted);
const label = ({ id, name, script }) => (name ? `${name}${script ? ' (a script, not an AI)' : ''}, ${id}` : id);

const rows = guards(loadRuns()).map((guard) => {
  const { gone, waited, wokenForNothing, quietNightsWoken } = total(guard, nights);
  return { guard: label(guard), 'dollars gone': gone, 'customers waited': waited, 'woken for nothing': wokenForNothing, 'quiet nights woken': quietNightsWoken };
});
console.table(rows);

if (wanted) {
  for (const guard of guards(loadRuns())) {
    const { calls, levers } = morning(nights[0], guard.actions(nights[0]));
    console.log(label(guard), JSON.stringify({ calls, levers }));
  }
}
