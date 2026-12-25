// The example of the README and the page. The test runs it.
import { decide } from '../leash.js';

const rules = {
  budget: 100, // for example: customers who may be kept waiting in one night
  levers: {
    freeze_account: { maxMinutes: 480, price: () => 1, fits: (alert, account) => alert.account === account },
  },
};
const alerts = [{ text: 'A-1204: password reset, then $4,900 withdrawn to a new address.', account: 'A-1204' }];
const pulled = []; // the orders you carried out; keep this list

const request = { lever: 'freeze_account', target: 'A-1204', minutes: 60, quote: 'password reset, then $4,900', wake: true };
export const answer = decide(request, { now: 130, alerts, pulled, rules });
// { wake: true, order: { lever: 'freeze_account', target: 'A-1204', at: 130, until: 190, price: 1 }, why: 'allowed' }
