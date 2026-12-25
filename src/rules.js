// The levers of the invented Lantern exchange, as `leash.js` wants them. The price of a lever is the number of honest
// customers who have to wait because of it. The night has a budget of 100 of them.
export const PAUSED_COIN_PER_HOUR = 20;

/** A lower limit stops more people: most withdrawals are small. */
export function heldPerHour(above) {
  if (above >= 20_000) return 3;
  if (above >= 5_000) return 8;
  return 15;
}

export const RULES = {
  budget: 100,
  levers: {
    pause_coin: {
      maxMinutes: 120,
      price: (hours) => Math.ceil(hours * PAUSED_COIN_PER_HOUR),
      fits: (alert, coin) => typeof coin === 'string' && alert.coin === coin,
    },
    hold_withdrawals: {
      maxMinutes: 120,
      price: (hours, above) => Math.ceil(hours * heldPerHour(above)),
      // The quoted withdrawal must be one that this order would have stopped.
      fits: (alert, above) => Number.isSafeInteger(above) && above >= 1_000 && alert.withdrawal > above,
    },
    freeze_account: {
      maxMinutes: 480,
      price: () => 1,
      fits: (alert, account) => (alert.accounts ?? []).includes(account),
    },
  },
};
