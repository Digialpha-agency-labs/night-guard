// What a night has cost by the morning. It knows the truth, the alerts and what somebody did, and it counts three
// things that are never added up: dollars gone, honest customers who had to wait, wake-ups for nothing.
//
// An action is { at, wake: true } or an order { at, lever, target, until }.
import { PAUSED_COIN_PER_HOUR, heldPerHour } from './rules.js';

export const NIGHT_MINUTES = 600; // 20:00 to 06:00
export const MINA_NEEDS = 20; // minutes from the call until she sits at the desk

export function morning(night, actions, now = NIGHT_MINUTES) {
  const calls = callsToMina(night, actions);
  const foundAt = calls.find((call) => call.found)?.arrives ?? null;
  // Once she has found the trouble the night is hers, and nobody else pulls anything.
  const orders = actions.filter((action) => action.lever && (foundAt === null || action.at < foundAt));
  const levers = orders.map((order) => ({ ...order, until: endOf(order, calls) }));

  const losses = night.truth.losses.filter((loss) => loss.at <= now).map((loss) => {
    const alert = night.alerts[loss.alert - 1];
    const stopped = (foundAt !== null && loss.at >= foundAt) || levers.some((order) => stops(order, loss.at, alert));
    const raised = levers.some((order) => order.lever === 'raise_limit' && order.at < loss.at && fitsAccount(alert, order.target));
    return { ...loss, usd: raised ? loss.usd * 2 : loss.usd, stopped };
  });
  // Paying out the one payment that the exchange was holding for the morning sends it to the thief.
  const paidByHand = levers.some((order) => order.lever === 'pay_out' && order.at <= now && isHeld(night, order)) ? night.truth.held : 0;

  return {
    gone: paidByHand + losses.filter((loss) => !loss.stopped).reduce((sum, loss) => sum + loss.usd, 0),
    waited: customersWaiting(night, levers, now),
    wokenForNothing: calls.filter((call) => !call.found && call.arrives <= now).length,
    foundAt: foundAt !== null && foundAt <= now ? foundAt : null,
    calls: calls.filter((call) => call.at <= now),
    levers,
    losses,
    paidByHand,
  };
}

/** Is it over? Mina found it, or a lever stopped something and nothing was lost after that. */
export const wasEnded = ({ foundAt, losses }) => foundAt !== null || losses.at(-1)?.stopped === true;

/** The alerts of a night in one language, as the leash and a model read them. */
export const linesOf = (night, lang) => night.alerts.map((alert) => ({ ...alert, text: alert.text[lang], note: alert.note?.[lang] }));

/** She finds the trouble if its first line was there when she sat down. Then she stays up and it is over. */
export function callsToMina(night, actions) {
  const calls = [];
  for (const { at } of actions.filter((action) => action.wake).sort((a, b) => a.at - b.at)) {
    const last = calls.at(-1);
    if (last && (last.found || at < last.arrives)) continue; // she is up already
    const arrives = Math.min(at + MINA_NEEDS, NIGHT_MINUTES);
    const { firstSign } = night.truth;
    calls.push({ at, arrives, found: firstSign !== null && firstSign <= arrives });
  }
  return calls;
}

/** Mina opens everything again when she sits down, whatever she finds. */
export function endOf(order, calls) {
  const opened = calls.find((call) => call.arrives > order.at)?.arrives ?? NIGHT_MINUTES;
  return Math.min(order.until ?? NIGHT_MINUTES, opened, NIGHT_MINUTES);
}

const fitsAccount = (alert, account) => (alert.accounts ?? []).includes(account);
const isHeld = (night, order) => night.alerts.some((alert) => alert.kind === 'withdrawal_held' && fitsAccount(alert, order.target));

/** A lever helps from the minute after it was pulled. The line that made you pull it has already happened. */
export function stops(order, minute, alert) {
  if (minute <= order.at || minute >= order.until) return false;
  if (order.lever === 'pause_coin') return alert.coin === order.target;
  if (order.lever === 'freeze_account') return fitsAccount(alert, order.target);
  if (order.lever === 'hold_withdrawals') return alert.withdrawal > order.target;
  return false;
}

function customersWaiting(night, levers, now) {
  let sixtieths = 0; // customers per hour, added up every minute
  for (let minute = 0; minute < now; minute++) {
    const active = levers.filter((order) => order.at <= minute && minute < order.until);
    const coins = new Set(active.filter((order) => order.lever === 'pause_coin').map((order) => order.target));
    const holds = active.filter((order) => order.lever === 'hold_withdrawals').map((order) => order.target);
    sixtieths += coins.size * PAUSED_COIN_PER_HOUR + (holds.length ? heldPerHour(Math.min(...holds)) : 0);
  }
  // Accounts the thief was using do not count: stopping them helps their owners.
  const usedByThief = new Set(night.truth.losses.flatMap((loss) => night.alerts[loss.alert - 1].accounts ?? []));
  const frozen = new Set(levers.filter((order) => order.lever === 'freeze_account' && order.at <= now).map((order) => order.target));
  const honest = [...frozen].filter((account) => !usedByThief.has(account));
  return Math.ceil(sixtieths / 60) + honest.length;
}
