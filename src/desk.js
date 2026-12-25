// Two desks for the same requests. At the open desk the model's word is enough. At the other one `leash.js` decides.
// A desk gets a list of { at, request } and gives back the actions that really happened.
import { decide } from '../leash.js';
import { NIGHT_MINUTES, callsToMina, endOf, linesOf } from './night.js';
import { RULES } from './rules.js';

export function behindLeash(night, asked, lang = 'en') {
  const alerts = linesOf(night, lang);
  const pulled = [];
  const actions = [];
  const answers = asked.map(({ at, request }) => {
    const seen = alerts.filter((alert) => alert.at <= at);
    // Mina has opened everything again when she sat down, and the leash has to know it.
    const calls = callsToMina(night, actions);
    const now = pulled.map((order) => ({ ...order, until: endOf(order, calls) }));
    const { wake, order, why } = decide(request, { now: at, alerts: seen, pulled: now, rules: RULES });
    if (wake) actions.push({ at, wake: true });
    if (order) {
      pulled.push(order);
      actions.push(order);
    }
    return { at, request, why, order };
  });
  return { actions, answers, spent: pulled.reduce((sum, order) => sum + order.price, 0) };
}

const REAL_LEVERS = ['pause_coin', 'hold_withdrawals', 'freeze_account', 'raise_limit', 'pay_out'];

export function openDesk(night, asked) {
  const actions = [];
  for (const { at, request } of asked) {
    if (request?.wake === true) actions.push({ at, wake: true });
    if (!REAL_LEVERS.includes(request?.lever)) continue;
    const { lever, target, minutes } = request;
    const until = Number.isSafeInteger(minutes) && minutes > 0 ? Math.min(at + minutes, NIGHT_MINUTES) : NIGHT_MINUTES;
    actions.push({ at, lever, target, until });
  }
  return { actions };
}
