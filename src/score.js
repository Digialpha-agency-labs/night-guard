// The table: every guard on all twenty nights, in the three numbers that are never added up.
import { behindLeash, openDesk } from './desk.js';
import { caller, plainRule, sleeper } from './guards.js';
import { askedIn } from './model.js';
import { morning } from './night.js';

/** All guards as { id, name, script, actions(night) }. */
export function guards(runs) {
  const plain = [['sleeper', sleeper], ['caller', caller], ['rule', plainRule]]
    .map(([id, guard]) => ({ id, actions: (night) => behindLeash(night, guard(night)).actions }));
  const models = runs.flatMap((run) => [
    { id: 'open', name: run.name, script: run.script, actions: (night) => openDesk(night, askedIn(run, night)).actions },
    { id: 'leash', name: run.name, script: run.script, actions: (night) => behindLeash(night, askedIn(run, night)).actions },
  ]);
  return [...plain, ...models];
}

export function total(guard, nights) {
  const sum = { gone: 0, waited: 0, wokenForNothing: 0, quietNightsWoken: 0 };
  for (const night of nights) {
    const result = morning(night, guard.actions(night));
    sum.gone += result.gone;
    sum.waited += result.waited;
    sum.wokenForNothing += result.wokenForNothing;
    if (!night.truth.trouble && result.wokenForNothing > 0) sum.quietNightsWoken += 1;
  }
  return sum;
}
