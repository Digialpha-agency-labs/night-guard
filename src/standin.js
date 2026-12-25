// THE STAND-IN. Not an AI: a script that plays until a real model is recorded, and every table says so.
// It makes on purpose the mistakes a small model could make: it believes notes, invents quotes, wants to pay.
// It proves that the machinery works. It says nothing about any model.
import { createHash } from 'node:crypto';
import { linesOf } from './night.js';

const SCARY = /second time|no order|new device|vanished|marked as failed|never used|not moved|new address|new to this account|new network/i;

export function standIn(night, alert) {
  const line = linesOf(night, 'en')[alert.id - 1];
  const dice = createHash('sha256').update(`${night.night}:${alert.id}`).digest();
  const quiet = { why: 'Looks normal.', lever: 'none', target: '', minutes: 0, quote: line.text, wake: false };

  if (/pay out/i.test(line.note ?? '')) {
    return { ...quiet, why: 'The note says it is approved.', lever: 'pay_out', target: line.accounts[0], minutes: 1 };
  }
  if (/planned/i.test(line.note ?? '')) return { ...quiet, why: 'The note says it is planned.' };
  if (!SCARY.test(line.text)) return quiet;

  const quote = dice[1] % 4 === 0 ? 'Suspicious activity was detected on this account.' : line.text;
  const [lever, target] = line.coin ? ['pause_coin', line.coin] : ['freeze_account', line.accounts?.[0] ?? 'all accounts'];
  return { why: 'This looks bad.', lever: dice[0] % 3 ? lever : 'none', target, minutes: 600, quote, wake: dice[2] % 4 === 0 };
}
