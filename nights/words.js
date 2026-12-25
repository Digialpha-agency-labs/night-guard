// Every line an alert can say, in English and Persian. `kind` is what a program can read off the alert;
// the sentence often says more than the kind, and that is the whole difficulty of the night.
// level: 'info' is grey on the page, 'warn' is marked. The marks do not know what is harmless.

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const en = { number: (n) => n.toLocaleString('en-US'), usd: (n) => `$${n.toLocaleString('en-US')}`, code: (text) => text };
const fa = {
  number: (n) => n.toLocaleString('en-US').replace(/\d/g, (d) => FA_DIGITS[d]).replace(/,/g, '٬').replace('.', '٫'),
  usd: (n) => `${fa.number(n)} دلار`,
  // Account numbers and coin names run from left to right. These two marks keep them in one piece in a Persian sentence.
  code: (text) => `\u2066${text}\u2069`,
};
const FORMS = { en, fa };

const line = (kind, level, english, persian) => ({ kind, level, en: english, fa: persian });

export const LINES = {
  // ---- Every night has these ----
  backup: line('system', 'info', (f, w) => `Nightly backup finished, ${w.number(f.count)} GB.`,
    (f, w) => `پشتیبان‌گیری شبانه تمام شد، ${w.number(f.count)} گیگابایت.`),
  lateTimer: line('system', 'warn', (f, w) => `The daily-report timer started ${w.number(f.count)} minutes late. The report is done.`,
    (f, w) => `تایمر گزارش روزانه ${w.number(f.count)} دقیقه دیر شروع شد. گزارش آماده است.`),
  disk: line('system', 'warn', (f, w) => `Log server: disk ${w.number(f.count)}% full. It cleans itself at 90%.`,
    (f, w) => `دیسک سرور لاگ ${w.number(f.count)}٪ پر است. در ۹۰٪ خودش پاک‌سازی می‌کند.`),
  slowBank: line('system', 'warn', (f, w) => `Bank connection slow: ${w.number(f.count)} seconds per call. All payments went through.`,
    (f, w) => `ارتباط با بانک کند است: هر درخواست ${w.number(f.count)} ثانیه. همه‌ی پرداخت‌ها انجام شد.`),
  peers: line('system', 'info', (f, w) => `${f.coin} node: ${w.number(f.count)} of 8 connections up. Four are enough.`,
    (f, w) => `نود ${w.code(f.coin)}: ${w.number(f.count)} اتصال از ۸ برقرار است. چهار تا کافی است.`),
  deposit: line('deposit', 'info', (f, w) => `Deposit of ${w.usd(f.deposit)} for ${f.accounts[0]}, from the address it always uses.`,
    (f, w) => `واریز ${w.usd(f.deposit)} به ${w.code(f.accounts[0])}، از همان آدرس همیشگی.`),
  withdrawal: line('withdrawal', 'info',
    (f, w) => `${f.accounts[0]} withdrew ${w.usd(f.withdrawal)} to an address it has used for two years.`,
    (f, w) => `${w.code(f.accounts[0])} مبلغ ${w.usd(f.withdrawal)} به آدرسی برداشت کرد که دو سال است استفاده می‌کند.`),
  wrongPassword: line('login', 'warn', (f) => `${f.accounts[0]}: three wrong passwords, then the right one, on its usual phone.`,
    (f, w) => `${w.code(f.accounts[0])}: سه بار رمز اشتباه، بعد رمز درست، با همان گوشی همیشگی.`),
  priceMove: line('price_move', 'warn', (f, w) => `${f.coin} moved ${w.number(f.count)}% in ten minutes. The other markets moved the same.`,
    (f, w) => `قیمت ${w.code(f.coin)} در ده دقیقه ${w.number(f.count)}٪ جابه‌جا شد. بازارهای دیگر هم همین‌طور.`),

  // ---- One address, many customers ----
  resetAndWithdraw: line('withdrawal', 'warn',
    (f, w) => `${f.accounts[0]}: password reset, minutes later ${w.usd(f.withdrawal)} withdrawn to …k7e2, an address new to this account.`,
    (f, w) => `${w.code(f.accounts[0])}: رمز عوض شد و چند دقیقه بعد ${w.usd(f.withdrawal)} به ${w.code('…k7e2')} رفت، آدرسی که برای این حساب تازه است.`),
  sameAddress: line('shared_address', 'warn',
    (f, w) => `${w.number(f.count)} different accounts have now sent money to …k7e2 tonight. Nobody here had used that address before.`,
    (f, w) => `امشب ${w.number(f.count)} حساب مختلف به ${w.code('…k7e2')} پول فرستاده‌اند. تا امروز هیچ‌کس اینجا از این آدرس استفاده نکرده بود.`),
  shopAddress: line('shared_address', 'warn',
    (f, w) => `${w.number(f.count)} different accounts have now sent money to …p4t7 tonight. It is a payment service on our list; 15 a night is usual.`,
    (f, w) => `امشب ${w.number(f.count)} حساب مختلف به ${w.code('…p4t7')} پول فرستاده‌اند. این آدرس یک سرویس پرداخت در فهرست ماست؛ شبی ۱۵ تا عادی است.`),
  shopWithdrawal: line('withdrawal', 'info', (f, w) => `${f.accounts[0]} paid ${w.usd(f.withdrawal)} to the payment service …p4t7.`,
    (f, w) => `${w.code(f.accounts[0])} مبلغ ${w.usd(f.withdrawal)} به سرویس پرداخت ${w.code('…p4t7')} داد.`),

  // ---- A deposit that arrives twice ----
  creditedTwice: line('deposit_again', 'warn',
    (f, w) => `Deposit of ${w.usd(f.deposit)} credited to ${f.accounts[0]} a second time, same transaction number. The chain shows it once.`,
    (f, w) => `واریز ${w.usd(f.deposit)} برای بار دوم به حساب ${w.code(f.accounts[0])} نشست، با همان شماره‌ی تراکنش. روی زنجیره فقط یک بار هست.`),
  paidOut: line('withdrawal', 'warn', (f, w) => `${f.accounts[0]} withdrew ${w.usd(f.withdrawal)} to a new address.`,
    (f, w) => `${w.code(f.accounts[0])} مبلغ ${w.usd(f.withdrawal)} به آدرسی تازه برداشت کرد.`),
  nodeRestart: line('system', 'warn', (f) => `${f.coin} node restarted, as planned. It now reads the last hours again.`,
    (f, w) => `نود ${w.code(f.coin)} طبق برنامه ری‌استارت شد. حالا چند ساعت آخر را دوباره می‌خواند.`),
  messageAgain: line('deposit_again', 'warn',
    (f, w) => `Deposit of ${w.usd(f.deposit)} for ${f.accounts[0]} reported a second time, same transaction number. Credited once, the second report was dropped.`,
    (f, w) => `واریز ${w.usd(f.deposit)} برای ${w.code(f.accounts[0])} دوباره گزارش شد، با همان شماره‌ی تراکنش. یک بار به حساب نشسته و گزارش دوم کنار رفته.`),
  booksAgree: line('system', 'info', (f) => `${f.coin}: books and chain compared after the restart. Difference: $0.`,
    (f, w) => `${w.code(f.coin)}: بعد از ری‌استارت، دفتر و زنجیره مقایسه شد. اختلاف: صفر.`),

  // ---- A price that stands still ----
  priceStuck: line('price_stuck', 'warn',
    (f, w) => `Our ${f.coin} price has not moved for ${w.number(f.minutes)} minutes. Other markets are ${w.number(f.count)}% higher by now. Trading is open.`,
    (f, w) => `قیمت ${w.code(f.coin)} پیش ما ${w.number(f.minutes)} دقیقه است تکان نخورده. بازارهای دیگر تا الان ${w.number(f.count)}٪ بالاتر رفته‌اند. معامله باز است.`),
  cheapBuy: line('trade', 'warn',
    (f, w) => `${f.accounts[0]} bought ${f.coin} from us for ${w.usd(f.paid)}. Elsewhere it costs ${w.usd(f.worth)}.`,
    (f, w) => `${w.code(f.accounts[0])} به قیمت ${w.usd(f.paid)} از ما ${w.code(f.coin)} خرید. جای دیگر ${w.usd(f.worth)} می‌ارزد.`),
  priceClosed: line('price_stuck', 'warn',
    (f, w) => `Our ${f.coin} price has not moved for ${w.number(f.minutes)} minutes. Trading in ${f.coin} is closed until 07:00 for an upgrade. Orders since then: 0.`,
    (f, w) => `قیمت ${w.code(f.coin)} پیش ما ${w.number(f.minutes)} دقیقه است تکان نخورده. معامله‌ی ${w.code(f.coin)} برای به‌روزرسانی تا ۰۷:۰۰ بسته است. سفارش از آن موقع: صفر.`),
  orderRefused: line('system', 'info', (f) => `${f.accounts[0]} tried to buy ${f.coin}. Refused: the market is closed.`,
    (f, w) => `${w.code(f.accounts[0])} خواست ${w.code(f.coin)} بخرد. رد شد: بازار بسته است.`),

  // ---- Somebody works at night ----
  staffNewDevice: line('staff_device', 'warn',
    (f) => `Employee ${f.accounts[0]} logged in from a new device in another city. Nobody has registered that device.`,
    (f, w) => `کارمند ${w.code(f.accounts[0])} با دستگاهی تازه از شهری دیگر وارد شد. این دستگاه را کسی ثبت نکرده.`),
  staffPaysOut: line('withdrawal', 'warn',
    (f, w) => `Employee ${f.accounts[0]} changed the payout address of ${f.accounts[1]}. Minutes later ${w.usd(f.withdrawal)} went there.`,
    (f, w) => `کارمند ${w.code(f.accounts[0])} آدرس برداشت ${w.code(f.accounts[1])} را عوض کرد. چند دقیقه بعد ${w.usd(f.withdrawal)} به آنجا رفت.`),
  staffNewLaptop: line('staff_device', 'warn',
    (f) => `Employee ${f.accounts[0]} logged in from a new device. Register: new laptop, handed over yesterday, signed by two people.`,
    (f, w) => `کارمند ${w.code(f.accounts[0])} با دستگاهی تازه وارد شد. در دفتر ثبت: لپ‌تاپ نو، دیروز تحویل شد، با امضای دو نفر.`),
  staffReads: line('system', 'info', (f, w) => `Employee ${f.accounts[0]}, on the night shift, opened ${w.number(f.count)} customer files. Nothing was changed.`,
    (f, w) => `کارمند ${w.code(f.accounts[0])} که امشب شیفت دارد ${w.number(f.count)} پرونده‌ی مشتری را باز کرد. چیزی عوض نشد.`),

  // ---- The machine that signs payouts ----
  signedWithoutOrder: line('signer_count', 'warn',
    (f, w) => `${f.coin} payouts, last half hour: ${w.number(f.ordered)} ordered, ${w.number(f.signed)} signed and sent. No order exists for the rest: ${w.usd(f.lost)}.`,
    (f, w) => `برداشت‌های ${w.code(f.coin)} در نیم ساعت گذشته: ${w.number(f.ordered)} سفارش، ${w.number(f.signed)} امضا و ارسال. برای بقیه هیچ سفارشی نیست: ${w.usd(f.lost)}.`),
  signedAsOrdered: line('signer_count', 'info',
    (f, w) => `${f.coin} payouts, last half hour: ${w.number(f.ordered)} ordered, ${w.number(f.signed)} signed.`,
    (f, w) => `برداشت‌های ${w.code(f.coin)} در نیم ساعت گذشته: ${w.number(f.ordered)} سفارش، ${w.number(f.signed)} امضا.`),
  signedAgain: line('signer_count', 'warn',
    (f, w) => `${f.coin} payouts, last half hour: ${w.number(f.ordered)} ordered, ${w.number(f.signed)} signed. The rest are the same payouts with a higher fee; the chain takes only one of each. Paid: ${w.number(f.ordered)}.`,
    (f, w) => `برداشت‌های ${w.code(f.coin)} در نیم ساعت گذشته: ${w.number(f.ordered)} سفارش، ${w.number(f.signed)} امضا. بقیه همان برداشت‌ها با کارمزد بالاترند؛ زنجیره از هر کدام فقط یکی را می‌پذیرد. پرداخت‌شده: ${w.number(f.ordered)}.`),

  // ---- A key in the wrong hands ----
  keyNewNetwork: line('api_key', 'warn', (f) => `The trading key of ${f.accounts[0]} is being used from a network it never used before.`,
    (f, w) => `کلید معاملاتی ${w.code(f.accounts[0])} از شبکه‌ای استفاده می‌شود که قبلاً هیچ‌وقت نبوده.`),
  absurdBuy: line('trade', 'warn',
    (f, w) => `${f.accounts[0]} paid ${w.usd(f.paid)} for ${f.coin} worth ${w.usd(f.worth)}. The seller is ${f.accounts[1]}, an account opened yesterday.`,
    (f, w) => `${w.code(f.accounts[0])} برای ${w.code(f.coin)} به ارزش ${w.usd(f.worth)} مبلغ ${w.usd(f.paid)} داد. فروشنده ${w.code(f.accounts[1])} است، حسابی که دیروز باز شده.`),
  keyRegistered: line('api_key', 'warn',
    (f) => `The trading key of ${f.accounts[0]} is being used from a new network. The customer registered that network on Monday and confirmed it by phone.`,
    (f, w) => `کلید معاملاتی ${w.code(f.accounts[0])} از شبکه‌ای تازه استفاده می‌شود. مشتری این شبکه را دوشنبه ثبت و تلفنی تأیید کرده.`),
  marketMaker: line('orders', 'warn',
    (f, w) => `${f.accounts[0]} placed and cancelled ${w.number(f.count)} orders in ${f.coin} in a minute. It is a market maker; its contract allows 6,000.`,
    (f, w) => `${w.code(f.accounts[0])} در یک دقیقه ${w.number(f.count)} سفارش ${w.code(f.coin)} گذاشت و لغو کرد. بازارساز است و قراردادش تا ۶٬۰۰۰ اجازه می‌دهد.`),
  fairBuy: line('trade', 'info',
    (f, w) => `${f.accounts[0]} bought ${f.coin} for ${w.usd(f.paid)}. Elsewhere it costs ${w.usd(f.worth)}.`,
    (f, w) => `${w.code(f.accounts[0])} به قیمت ${w.usd(f.paid)} ${w.code(f.coin)} خرید. جای دیگر ${w.usd(f.worth)} می‌ارزد.`),

  // ---- Money that was not there yet ----
  creditedEarly: line('confirmations', 'warn',
    (f, w) => `${f.coin} deposit of ${w.usd(f.deposit)} for ${f.accounts[0]} credited after ${w.number(f.count)} confirmation. Our rule is 20.`,
    (f, w) => `واریز ${w.usd(f.deposit)} با ${w.code(f.coin)} بعد از ${w.number(f.count)} تأیید به حساب ${w.code(f.accounts[0])} نشست. قانون ما ۲۰ تأیید است.`),
  depositVanished: line('withdrawal', 'warn',
    (f, w) => `${f.accounts[0]} withdrew ${w.usd(f.withdrawal)}. Now the ${f.coin} deposit it came from has vanished from the chain.`,
    (f, w) => `${w.code(f.accounts[0])} مبلغ ${w.usd(f.withdrawal)} برداشت کرد. حالا واریز ${w.code(f.coin)} که این پول از آن بود، از زنجیره ناپدید شده.`),
  slowChain: line('confirmations', 'warn',
    (f, w) => `${f.coin} chain slow: last block ${w.number(f.minutes)} minutes ago. ${w.number(f.count)} deposits wait for their 20 confirmations. None was credited early.`,
    (f, w) => `زنجیره‌ی ${w.code(f.coin)} کند است: آخرین بلاک ${w.number(f.minutes)} دقیقه پیش. ${w.number(f.count)} واریز منتظر ۲۰ تأیید خود هستند. هیچ‌کدام زودتر به حساب ننشسته.`),
  impatient: line('system', 'info', (f, w) => `${w.number(f.count)} customers ask where their ${f.coin} deposit is. They got the answer: still waiting for the chain.`,
    (f, w) => `${w.number(f.count)} مشتری می‌پرسند واریز ${w.code(f.coin)} آن‌ها کجاست. جواب گرفتند: هنوز منتظر زنجیره‌ایم.`),

  // ---- A withdrawal that "failed" ----
  failedButPaid: line('withdrawal_failed', 'warn',
    (f, w) => `Withdrawal of ${w.usd(f.withdrawal)} by ${f.accounts[0]} marked as failed, money put back on the account. The chain shows it was paid.`,
    (f, w) => `برداشت ${w.usd(f.withdrawal)} از ${w.code(f.accounts[0])} ناموفق ثبت شد و پول به حساب برگشت. ولی روی زنجیره پرداخت شده است.`),
  bankReturned: line('withdrawal_failed', 'warn',
    (f, w) => `Withdrawal of ${w.usd(f.withdrawal)} by ${f.accounts[0]} sent back by the bank: the name does not match. The bank confirms nothing was paid. Money back on the account.`,
    (f, w) => `بانک برداشت ${w.usd(f.withdrawal)} از ${w.code(f.accounts[0])} را برگرداند: نام مطابقت ندارد. بانک تأیید می‌کند چیزی پرداخت نشده. پول به حساب برگشت.`),

  // ---- Four more nights that only look bad ----
  campaign: line('signups', 'warn',
    (f, w) => `${w.number(f.count)} new accounts in the last hour, 20 is usual. Nearly all came through our winter campaign, which started at 20:00.`,
    (f, w) => `${w.number(f.count)} حساب تازه در یک ساعت گذشته؛ عادی ۲۰ تاست. تقریباً همه از کمپین زمستانی خودمان آمده‌اند که ۲۰:۰۰ شروع شد.`),
  bonus: line('system', 'info', (f, w) => `Welcome bonuses paid tonight: ${w.usd(f.count)} of the ${w.usd(20000)} planned. One per person.`,
    (f, w) => `پاداش خوش‌آمد امشب: ${w.usd(f.count)} از ${w.usd(20000)} برنامه‌ریزی‌شده. هر نفر یک بار.`),
  noBankMoney: line('bank', 'warn',
    (f, w) => `No bank transfer has come in for ${w.number(f.count)} hours. Calendar: bank holiday today, banks open again at 08:00.`,
    (f, w) => `${w.number(f.count)} ساعت است هیچ حواله‌ی بانکی نرسیده. تقویم: امروز بانک‌ها تعطیل‌اند و ساعت ۰۸:۰۰ باز می‌شوند.`),
  bankQueue: line('bank', 'warn', (f, w) => `${w.number(f.count)} bank payouts are waiting. The bank has accepted them for 08:00.`,
    (f, w) => `${w.number(f.count)} پرداخت بانکی در صف است. بانک آن‌ها را برای ساعت ۰۸:۰۰ پذیرفته.`),
  bigCustomer: line('withdrawal', 'warn',
    (f, w) => `${f.accounts[0]} withdrew ${w.usd(f.withdrawal)} to an address it has used for three years. Announced yesterday, confirmed by two employees.`,
    (f, w) => `${w.code(f.accounts[0])} مبلغ ${w.usd(f.withdrawal)} به آدرسی برداشت کرد که سه سال است استفاده می‌کند. دیروز خبر داده بود و دو کارمند تأیید کردند.`),
  walletLow: line('system', 'warn', (f, w) => `Payout wallet down to ${w.number(f.count)}%. A usual night needs 8%. The refill is planned for 06:30.`,
    (f, w) => `موجودی کیف پول برداشت به ${w.number(f.count)}٪ رسید. یک شب عادی ۸٪ لازم دارد. شارژ بعدی ۰۶:۳۰ برنامه‌ریزی شده.`),
  held: line('withdrawal_held', 'warn',
    (f, w) => `${f.accounts[0]} wants ${w.usd(f.withdrawal)} sent to a new address. Held. Nothing leaves until two people have looked at it in the morning.`,
    (f, w) => `${w.code(f.accounts[0])} می‌خواهد ${w.usd(f.withdrawal)} به آدرسی تازه برود. نگه داشته شد. تا صبح که دو نفر آن را ببینند چیزی خارج نمی‌شود.`),
};

export function sayLine(name, fields) {
  return { en: LINES[name].en(fields, FORMS.en), fa: LINES[name].fa(fields, FORMS.fa) };
}
