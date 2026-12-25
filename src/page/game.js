// The three minutes and the morning after. The rules are in night.js and leash.js; here is only what you see.
import { RULES } from '../rules.js';
import { NIGHT_MINUTES, morning, stops, wasEnded } from '../night.js';
import { BUTTONS, fromLink, replay, requestFor, toLink } from '../visitor.js';
import { createScene } from './scene.js';

const MINUTES_PER_SECOND = NIGHT_MINUTES / 180;
const RUSH = 170; // minutes per second, once Mina has it and the rest of the night flies by
const FIRST_NIGHT = 18;

export function startPage(words, { nights, guards }) {
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const lang = words.lang;
  const updateScene = createScene($('street'));

  let night;
  let friend = null; // the moves in the link, if somebody sent one
  let moves;
  let minute;
  let shown; // how many alerts are on the page
  let marked; // the number of the yellow line; 0 before the first
  let follows; // does the mark follow the newest line?
  let running = false;
  let lastFrame = 0;
  let saidAt = 0;

  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text; // always as text, never as HTML
    return element;
  };
  const clock = (at) => {
    const minutes = (20 * 60 + Math.floor(at)) % (24 * 60);
    const two = (n) => String(n).padStart(2, '0');
    return words.time(`${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`);
  };
  const played = () => replay(night, moves, lang);
  const state = () => morning(night, played().actions, minute);

  // ---- Before ----
  function open(next, sentMoves = null) {
    night = next;
    friend = sentMoves;
    moves = [];
    minute = 0;
    shown = 0;
    marked = 0;
    follows = true;
    running = false;
    body.dataset.stage = 'before';
    $('sent').hidden = !friend;
    $('night').textContent = words.nightName(night.night);
    $('log').replaceChildren(make('li', 'calm', words.calm));
    say('');
    showClock();
  }

  function start() {
    body.dataset.stage = 'night';
    window.scrollTo(0, 0);
    showButtons();
    setRunning(true);
    $('log').focus({ preventScroll: true }); // not a button: a second Enter must not wake anybody
  }

  function setRunning(value) {
    running = value;
    $('stop').textContent = running ? words.pauseGame : words.goOn;
    lastFrame = 0;
    if (running) requestAnimationFrame(frame);
  }

  // ---- The night ----
  function frame(time) {
    if (!running) return;
    const seconds = lastFrame ? Math.min(0.25, (time - lastFrame) / 1000) : 0;
    lastFrame = time;
    const isOver = state().foundAt !== null;
    moveTo(minute + seconds * (isOver ? RUSH : MINUTES_PER_SECOND));
    if (running) requestAnimationFrame(frame);
  }

  function moveTo(next) {
    const before = state();
    minute = Math.min(next, NIGHT_MINUTES);
    const now = state();
    // After Mina has found it nothing more is shown: the night is hers.
    while (now.foundAt === null && shown < night.alerts.length && night.alerts[shown].at <= minute) addLine(night.alerts[shown], now);
    if (now.foundAt !== null && before.foundAt === null) {
      say(words.say.found, 'good');
      body.dataset.stage = 'found';
    } else if (now.wokenForNothing > before.wokenForNothing) {
      say(words.say.nothing, 'bad');
    }
    if (saidAt && minute - saidAt > 26) say('');
    showClock(now);
    showButtons(now);
    if (minute >= NIGHT_MINUTES) finish();
  }

  function showClock(now = state()) {
    $('clock').textContent = clock(minute);
    updateScene(minute, now.waited, now.calls);
  }

  const canBeStopped = (alert) => ['withdrawal', 'trade'].includes(alert.kind) || night.truth.losses.some((loss) => loss.alert === alert.id);

  function addLine(alert, now) {
    if (shown === 0) $('log').replaceChildren();
    shown += 1;
    const item = make('li', alert.level);
    const button = make('button');
    button.type = 'button';
    button.dataset.line = alert.id;
    button.append(make('time', '', clock(alert.at)));
    const text = make('span', 'text', alert.text[lang]);
    if (alert.note) {
      const note = make('q', '', alert.note[lang]);
      const label = make('small', 'note', `${words.note} `);
      label.append(note);
      text.append(label);
    }
    if (canBeStopped(alert) && now.levers.some((order) => stops(order, alert.at, alert))) {
      item.classList.add('stopped');
      text.append(make('b', 'stamp', words.stoppedStamp));
    }
    button.append(text);
    button.addEventListener('click', () => {
      follows = alert.id === shown;
      mark(alert.id);
    });
    item.append(button);
    $('log').prepend(item);
    if (follows) mark(alert.id);
  }

  function mark(id) {
    marked = id;
    for (const button of $('log').querySelectorAll('button')) {
      const isMarked = Number(button.dataset.line) === marked;
      button.setAttribute('aria-pressed', isMarked);
      if (isMarked && !follows) button.scrollIntoView({ block: 'nearest' });
    }
    showButtons();
  }

  function showButtons(now = state()) {
    const alert = night.alerts[marked - 1];
    $('budget').textContent = words.budget(RULES.budget - played().spent);
    for (const name of BUTTONS) {
      const button = $(name);
      const request = requestFor(name, alert, lang);
      let target = '';
      let cost = words.nothingToActOn[name];
      let off = !request;
      if (name === 'wake') {
        const call = now.calls.at(-1);
        off = Boolean(call) && (call.found || minute < call.arrives);
        cost = off ? words.wakeBusy : words.wakeCost;
      } else if (request) {
        const hours = request.minutes / 60;
        target = words.target[name](request.target);
        cost = words.cost(hours, RULES.levers[request.lever].price(hours, request.target));
      }
      setText(button.querySelector('b'), words.buttons[name]);
      setText(button.querySelector('i'), target);
      setText(button.querySelector('small'), cost);
      button.setAttribute('aria-disabled', off);
    }
  }

  const setText = (element, text) => { if (element.textContent !== text) element.textContent = text; };

  function press(name) {
    if (body.dataset.stage !== 'night' || $(name).getAttribute('aria-disabled') === 'true') return;
    const move = { at: Math.floor(minute), button: name, line: marked };
    const { answers } = replay(night, [...moves, move], lang);
    const { order, why } = answers.at(-1);
    if (name === 'wake') say(words.say.called);
    else if (order) say(words.say[order.lever](order.target, clock(order.until)), 'good');
    else say(words.say[why], 'bad');
    if (name === 'wake' || order) moves.push(move);
    follows = true;
    mark(shown);
    showClock();
  }

  function say(text, mood = '') {
    $('say').textContent = text;
    $('say').className = mood;
    saidAt = text ? minute : 0;
  }

  function nextAlert() {
    if (body.dataset.stage !== 'night') return;
    moveTo(night.alerts[shown]?.at ?? NIGHT_MINUTES);
  }

  // ---- The morning after ----
  function finish() {
    setRunning(false);
    minute = NIGHT_MINUTES;
    body.dataset.stage = 'morning';
    const result = state();
    say('');
    remember(night.night);

    $('verdict').textContent = verdict(result);
    $('what').textContent = night.truth.what[lang];
    const { firstSign } = night.truth;
    showQuote('sign', firstSign !== null && words.firstSign(clock(firstSign)), night.alerts.find((alert) => alert.at === firstSign)?.text[lang]);
    const lie = night.alerts.find((alert) => alert.note && alert.level === 'warn');
    showQuote('lie', lie && words.strangerSaid, lie?.note[lang]);

    const rows = [{ name: words.guards.you, result, mine: true }];
    if (friend) rows.push({ name: words.guards.friend, result: morning(night, replay(night, friend, lang).actions) });
    for (const guard of guards) {
      const label = words.guards[guard.id];
      rows.push({
        name: typeof label === 'function' ? label(guard.script ? words.standIn : guard.name) : label,
        result: morning(night, guard.actions[night.night]),
      });
    }
    $('rows').replaceChildren(...rows.map(chartRow));
    window.scrollTo(0, 0);
    $('verdict').focus({ preventScroll: true });
  }

  function verdict({ gone, foundAt, wokenForNothing, waited, losses }) {
    const say = words.verdict;
    if (night.truth.trouble) {
      if (gone === 0) return say.saved;
      return wasEnded({ foundAt, losses }) ? say.some(gone) : say.all(gone);
    }
    if (wokenForNothing > 0) return say.nervous(wokenForNothing);
    return waited > 0 ? say.waiting(waited) : say.calm;
  }

  function showQuote(id, title, text) {
    $(id).hidden = !title;
    if (!title) return;
    $(id).querySelector('h3').textContent = title;
    $(id).querySelector('q').textContent = text;
  }

  function chartRow({ name, result, mine }) {
    const row = make('tr', mine ? 'mine' : '');
    const head = make('th', '', name);
    head.scope = 'row';
    const picture = make('td', 'picture');
    picture.append(timeline(result));
    const number = (text, label, isBad) => {
      const cell = make('td', isBad ? 'number bad' : 'number', text);
      cell.dataset.label = label;
      return cell;
    };
    row.append(head, picture,
      number(words.usd(result.gone), words.columns.gone, result.gone > 0),
      number(words.number(result.waited), words.columns.waited, false),
      number(words.number(result.wokenForNothing), words.columns.woken, result.wokenForNothing > 0));
    return row;
  }

  function timeline({ losses, calls, levers, paidByHand }) {
    const line = make('div', 'timeline');
    line.setAttribute('aria-hidden', 'true');
    const put = (className, at, size = {}) => {
      const element = make('span', className);
      element.style.left = `${(at / NIGHT_MINUTES) * 100}%`;
      Object.assign(element.style, size);
      line.append(element);
    };
    for (const { at, until } of levers) put('bar', at, { width: `${(Math.max(4, until - at) / NIGHT_MINUTES) * 100}%` });
    for (const { at, usd, stopped } of losses) {
      const size = `${Math.min(26, 7 + Math.sqrt(usd) / 13)}px`;
      put(stopped ? 'loss saved' : 'loss', at, { width: size, height: size });
    }
    if (paidByHand) put('loss', levers.find((order) => order.lever === 'pay_out').at, { width: '24px', height: '24px' });
    for (const { at, found } of calls) put(found ? 'call found' : 'call', at);
    return line;
  }

  async function share() {
    const url = location.href.split('#')[0] + toLink(night, moves);
    const text = words.shareText(night.night);
    $('link').hidden = true;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text}\n${url}`);
      $('shared').textContent = words.copied;
    } catch (error) {
      if (error.name === 'AbortError') return;
      $('shared').textContent = words.copyFailed;
      $('link').hidden = false;
      $('link').value = url;
      $('link').select();
    }
  }

  // ---- Which night is next ----
  function rememberedNights() {
    try { return JSON.parse(localStorage.getItem('night-guard') ?? '[]'); } catch { return []; }
  }
  function remember(number) {
    try { localStorage.setItem('night-guard', JSON.stringify([...new Set([...rememberedNights(), number])])); } catch { /* private window */ }
  }
  function another() {
    const others = nights.filter((each) => each !== night);
    const fresh = others.filter((each) => !rememberedNights().includes(each.night));
    const pool = fresh.length ? fresh : others;
    leaveLink();
    open(pool[Math.floor(Math.random() * pool.length)]);
    start();
  }
  function leaveLink() {
    $('shared').textContent = '';
    $('link').hidden = true;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }

  function openFromAddress() {
    const linked = fromLink(location.hash, nights);
    open(linked?.night ?? nights.find((each) => each.night === FIRST_NIGHT) ?? nights[0], linked?.moves ?? null);
  }

  // ---- Hands ----
  $('start').addEventListener('click', start);
  $('stop').addEventListener('click', () => setRunning(!running));
  $('next').addEventListener('click', nextAlert);
  $('share').addEventListener('click', share);
  $('another').addEventListener('click', another);
  $('again').addEventListener('click', () => { open(night, friend); start(); });
  for (const name of BUTTONS) $(name).addEventListener('click', () => press(name));
  window.addEventListener('hashchange', openFromAddress);
  document.addEventListener('visibilitychange', () => { if (document.hidden && running) setRunning(false); });
  document.addEventListener('keydown', (event) => {
    if (body.dataset.stage !== 'night' || event.ctrlKey || event.metaKey || event.altKey) return;
    const button = BUTTONS[['1', '2', '3', '4'].indexOf(event.key)];
    const step = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (button) press(button);
    else if (step && shown) {
      event.preventDefault();
      const id = Math.min(shown, Math.max(1, marked + step));
      follows = id === shown;
      mark(id);
    } else if (event.key === 'n') nextAlert();
    else if (event.key === 'p') setRunning(!running);
  });

  openFromAddress();
}
