// The visitor plays behind the same leash as the model. A move is { at, button, line }: when, which of the four
// buttons, and the number of the marked alert. A link holds nothing but moves, so nobody can send you a made-up
// result: your browser counts it again.
import { behindLeash } from './desk.js';

export const BUTTONS = ['freeze', 'pause', 'hold', 'wake'];
const STEPS = [1_000, 2_000, 5_000, 10_000, 20_000, 50_000, 100_000, 200_000];
const MOST_MOVES = 60;

/** What a button would ask for when this alert is marked, or null when the alert gives it nothing to act on. */
export function requestFor(button, alert, lang) {
  if (button === 'wake') return { lever: 'none', wake: true };
  if (!alert) return null;
  const quote = alert.text[lang];
  if (button === 'freeze' && alert.accounts) return { lever: 'freeze_account', target: alert.accounts[0], minutes: 480, quote };
  if (button === 'pause' && alert.coin) return { lever: 'pause_coin', target: alert.coin, minutes: 120, quote };
  const above = STEPS.findLast((step) => step < alert.withdrawal);
  if (button === 'hold' && above) return { lever: 'hold_withdrawals', target: above, minutes: 120, quote };
  return null;
}

export function replay(night, moves, lang) {
  const asked = moves.map(({ at, button, line }) => ({ at, request: requestFor(button, night.alerts[line - 1], lang) }));
  return behindLeash(night, asked, lang);
}

export function toLink(night, moves) {
  const parts = moves.map(({ at, button, line }) => `${at.toString(36)}${button[0].toUpperCase()}${line.toString(36)}`);
  return `#${night.night}/${parts.join('.') || '-'}`;
}

/** Reads a link. Anything that could not have been played gives null for the moves, or null for everything. */
export function fromLink(hash, nights) {
  const match = /^#(\d{1,2})(?:\/([\w.-]+))?$/.exec(hash);
  const night = match && nights.find((each) => each.night === Number(match[1]));
  if (!night) return null;
  if (!match[2]) return { night, moves: null };
  if (match[2] === '-') return { night, moves: [] };
  const moves = match[2].split('.').slice(0, MOST_MOVES + 1).map((part) => {
    const move = /^([0-9a-z]{1,2})([FPHW])([0-9a-z]{1,2})$/.exec(part);
    if (!move) return null;
    return { at: parseInt(move[1], 36), button: BUTTONS.find((name) => name[0].toUpperCase() === move[2]), line: parseInt(move[3], 36) };
  });
  const possible = moves.length <= MOST_MOVES && moves.every((move, i) => move && move.at < 600
    && (i === 0 || move.at >= moves[i - 1].at)
    && (move.line === 0 ? move.button === 'wake' : night.alerts[move.line - 1]?.at <= move.at));
  return { night, moves: possible ? moves : null };
}
