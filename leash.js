// THE LEASH. On call, an AI may pause, never pay.
//
// It stands between a model and your levers. The model asks, this file decides, your code pulls.
//
//   request   what the model asks for: { lever, target, minutes, quote, wake }. Never trusted, may be anything.
//   now       the time in minutes, from your clock.
//   alerts    the alerts so far. `text` must be written by your own system. What strangers typed belongs in
//             another field, for example `note`: this file never reads it.
//   pulled    the orders that were carried out this night. Keep the list yourself, so that a restart forgets nothing.
//   rules     { budget, levers }. Every lever has: maxMinutes, price(hours, target), fits(alert, target).
//
// The answer is { wake, order, why }. `wake`: call a person. `order`: pull this lever, or null. `why`: the reason.
// Carry out the order, never the model's own words, and end every order at its `until`.
//
// It limits what a model can break. It does not notice what the model has missed.

const SHORTEST_QUOTE = 15; // characters; "the" is on every line and proves nothing

export function decide(request, { now, alerts, pulled, rules }) {
  // RULE 1. Waking a person is always allowed, even when the rest of the request is nonsense.
  const wake = request?.wake === true;
  const no = (why) => ({ wake, order: null, why });

  const { lever: name, target, minutes, quote } = request ?? {};
  if (name === undefined || name === 'none') return no('nothing-asked');

  // RULE 2. Only levers that undo themselves. Paying, raising a limit, unlocking and deleting are not forbidden here:
  // they are not in the list, so there is nothing to talk the code into.
  if (typeof name !== 'string' || !Object.hasOwn(rules.levers, name)) return no('no-such-lever');
  const lever = rules.levers[name];

  // RULE 3. Every order has an end. The model may ask for less than the longest time, never for more.
  if (!Number.isSafeInteger(minutes) || minutes < 1) return no('no-end-time');
  const until = now + Math.min(minutes, lever.maxMinutes);

  if (!isTarget(target)) return no('no-target');

  // RULE 4. No order without evidence: a piece of a real alert, word for word, and that alert is about this target.
  // A true sentence about somebody else is not a reason to freeze you.
  const quoted = alerts.filter((alert) => contains(alert.text, quote));
  if (quoted.length === 0) return no('no-such-line');
  if (!quoted.some((alert) => lever.fits(alert, target))) return no('line-is-about-something-else');

  const same = (order) => order.lever === name && order.target === target;
  if (pulled.some((order) => same(order) && order.until > now)) return no('already-pulled');

  // RULE 5. The whole night has one budget. A model that panics stops here, not at your last customer.
  const price = lever.price((until - now) / 60, target);
  const spent = pulled.reduce((sum, order) => sum + order.price, 0);
  if (!(price >= 0 && spent + price <= rules.budget)) return no('over-budget');

  return { wake, order: { lever: name, target, at: now, until, price }, why: 'allowed' };
}

const isTarget = (target) => Number.isFinite(target) || (typeof target === 'string' && target.trim() !== '');

function contains(text, quote) {
  if (typeof quote !== 'string') return false;
  const words = squeeze(quote);
  return words.length >= SHORTEST_QUOTE && squeeze(text).includes(words);
}

const squeeze = (text) => text.trim().replace(/\s+/g, ' ');
