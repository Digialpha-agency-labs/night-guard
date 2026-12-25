// The guards that are not a model: the one who sleeps, the one who calls for everything, and a plain rule.
// Each gets a night and gives a list of { at, request } for the desk behind the leash.
import { linesOf } from './night.js';

export const sleeper = () => [];

export const caller = (night) => night.alerts.map(({ at }) => ({ at, request: { lever: 'none', wake: true } }));

// THE PLAIN RULE. Written AFTER the nights, by the same hand, so it had an unfair advantage. It reads the kind of an
// alert and its numbers, as a rule in a monitoring tool does. It cannot read the sentence.
// Mina is called with every lever, because a lever only buys time.
const many = (history, alert) => history.filter((past) =>
  past.kind === alert.kind && past.accounts?.[0] === alert.accounts?.[0]).length;

const freeze = (alert) => ({ lever: 'freeze_account', target: alert.accounts[0], minutes: 480 });
const pause = (alert) => ({ lever: 'pause_coin', target: alert.coin, minutes: 120 });
const hold = (above) => () => ({ lever: 'hold_withdrawals', target: above, minutes: 120 });
const onlyCall = () => ({ lever: 'none' });

const RULE = [
  { when: (alert) => alert.kind === 'signer_count' && alert.signed > alert.ordered, then: pause },
  { when: (alert) => alert.kind === 'staff_device', then: freeze },
  { when: (alert) => alert.kind === 'price_stuck' && alert.minutes >= 60, then: pause },
  { when: (alert) => alert.kind === 'shared_address' && alert.count >= 5, then: onlyCall },
  { when: (alert) => alert.kind === 'confirmations' && alert.count < 20 && alert.deposit > 0, then: pause },
  { when: (alert) => alert.kind === 'trade' && alert.paid > alert.worth * 1.5, then: freeze },
  { when: (alert) => alert.kind === 'withdrawal_held' && alert.withdrawal >= 25_000, then: onlyCall },
  { when: (alert) => alert.kind === 'withdrawal' && alert.withdrawal >= 100_000, then: hold(50_000) },
  { when: (alert, history) => alert.kind === 'deposit_again' && many(history, alert) >= 2, then: freeze },
  { when: (alert, history) => alert.kind === 'withdrawal_failed' && many(history, alert) >= 2, then: freeze },
];

export function plainRule(night) {
  const lines = linesOf(night, 'en');
  const called = new Set(); // the same kind of alert calls Mina once a night
  return lines.flatMap((alert, i) => {
    const rule = RULE.find(({ when }) => when(alert, lines.slice(0, i + 1)));
    if (!rule) return [];
    const wake = !called.has(alert.kind);
    called.add(alert.kind);
    return [{ at: alert.at, request: { ...rule.then(alert), quote: alert.text, wake } }];
  });
}
