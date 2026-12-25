// The street at night: sky, moon, houses that go dark, the exchange with its lantern, and the people.
// Everything that moves means something. The moon is the clock. A lit window is somebody awake.
// The queue at the door is the honest customers you keep waiting. The woman in the street is Mina.
const SVG = 'http://www.w3.org/2000/svg';

// [minute, top of the sky, bottom of the sky]
const SKY = [
  [0, [58, 52, 104], [240, 142, 98]], [50, [32, 36, 84], [138, 84, 122]], [130, [13, 20, 54], [36, 42, 92]],
  [440, [11, 17, 47], [30, 38, 86]], [525, [38, 56, 110], [142, 104, 140]], [600, [104, 164, 206], [255, 209, 150]],
];
const DOOR = 520; // where the queue begins
const HOME = 838; // Mina's door
const COATS = ['#e8786f', '#6fb7c9', '#e9b44c', '#9d8fd8', '#7dbb87', '#d98cb3'];

function draw(parent, tag, attributes) {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  parent.append(element);
  return element;
}

export function createScene(svg) {
  const stars = draw(svg, 'g', { fill: '#fff' });
  for (let i = 0; i < 70; i++) draw(stars, 'circle', { cx: (i * 397) % 1200, cy: (i * 151) % 190, r: 0.7 + (i % 4) * 0.35 });
  const moon = draw(svg, 'g', {});
  draw(moon, 'circle', { r: 46, fill: '#fff4cf', opacity: 0.12 });
  draw(moon, 'path', { d: 'M8 -24A25 25 0 1 0 24 10A20 20 0 0 1 8 -24Z', fill: '#fff1c2' });

  draw(svg, 'path', { d: 'M0 262Q160 206 330 244T700 226T1000 240T1200 214V320H0Z', fill: '#1a2150' });
  const windows = houses(svg);
  const lantern = exchange(svg);
  const mina = minasHouse(svg);
  draw(svg, 'rect', { x: 0, y: 296, width: 1200, height: 24, fill: '#0c1130' });

  const queue = draw(svg, 'g', {});
  const people = Array.from({ length: 100 }, (_, i) => {
    const row = i % 2;
    return person(queue, DOOR + Math.floor(i / 2) * 9 + row * 4, 297 + row * 7, COATS[(i * 5) % COATS.length]);
  });
  const walker = person(svg, HOME, 304, '#ffc93d', 1.45);

  /** minute: 0 to 600. waiting: people in the queue. calls: from morning(). */
  return function update(minute, waiting, calls) {
    const [top, bottom] = skyAt(minute);
    svg.style.background = `linear-gradient(${top}, ${bottom} 92%)`;
    const dark = Math.min(1, Math.max(0, Math.min((minute - 20) / 90, (560 - minute) / 90)));
    stars.setAttribute('opacity', dark * 0.8);
    const way = minute / 600;
    moon.setAttribute('transform', `translate(${330 + way * 560} ${176 - Math.sin(way * Math.PI) * 66})`);
    moon.setAttribute('opacity', 0.25 + dark * 0.75);
    for (const { element, off, on } of windows) element.setAttribute('fill', minute < off || minute > on ? '#ffd36b' : '#232b63');
    lantern.setAttribute('opacity', 0.35 + dark * 0.65);
    people.forEach((figure, i) => figure.setAttribute('visibility', i < waiting ? 'visible' : 'hidden'));

    const { place, awake } = whereIsMina(minute, calls);
    mina.window.setAttribute('fill', awake ? '#ffd36b' : '#232b63');
    mina.sleep.setAttribute('visibility', awake ? 'hidden' : 'visible');
    mina.sleep.setAttribute('transform', `translate(0 ${-Math.abs((minute / 6) % 2 - 1) * 5})`);
    walker.setAttribute('visibility', place === null ? 'hidden' : 'visible');
    if (place !== null) walker.setAttribute('transform', `translate(${HOME + (DOOR - 20 - HOME) * place} 304) scale(1.45)`);
  };
}

/** place: 0 at home, 1 at the desk, null when she is inside. She walks back in ten minutes. */
function whereIsMina(minute, calls) {
  const call = calls.findLast((each) => each.at <= minute);
  if (!call) return { place: null, awake: false };
  if (minute < call.arrives) return { place: Math.max(0, (minute - call.at - 5) / (call.arrives - call.at - 5)), awake: true };
  if (call.found) return { place: null, awake: true };
  const back = 1 - (minute - call.arrives) / 10;
  return back > 0 ? { place: back, awake: true } : { place: null, awake: false };
}

function skyAt(minute) {
  const next = Math.max(1, SKY.findIndex(([at]) => at >= minute));
  const [from, to] = [SKY[next - 1], SKY[next]];
  const share = (minute - from[0]) / (to[0] - from[0]);
  const mix = (a, b) => `rgb(${a.map((value, i) => Math.round(value + (b[i] - value) * share)).join(' ')})`;
  return [mix(from[1], to[1]), mix(from[2], to[2])];
}

function person(parent, x, y, coat, size = 1) {
  const figure = draw(parent, 'g', { transform: `translate(${x} ${y}) scale(${size})`, visibility: 'hidden' });
  draw(figure, 'path', { d: 'M-4 8V-3Q-4 -8 0 -8T4 -3V8Z', fill: coat });
  draw(figure, 'circle', { cy: -11.5, r: 3.4, fill: '#f3d3b4' });
  return figure;
}

function houses(svg) {
  const windows = [];
  const shapes = [[-20, 84, 96], [70, 70, 128], [146, 92, 84], [244, 66, 112], [640, 74, 118], [720, 62, 88], [930, 78, 104], [1014, 88, 134], [1108, 104, 92]];
  shapes.forEach(([x, width, height], house) => {
    const y = 296 - height;
    draw(svg, 'path', { d: `M${x} 296V${y}L${x + width / 2} ${y - 26}L${x + width} ${y}V296Z`, fill: house % 2 ? '#141b46' : '#10163c' });
    for (let row = 0; row < Math.floor(height / 34); row++) {
      for (let column = 0; column < 2; column++) {
        const seed = house * 31 + row * 17 + column * 7;
        const element = draw(svg, 'rect', { x: x + width * (0.2 + column * 0.38), y: y + 10 + row * 32, width: 15, height: 18, rx: 1.5 });
        windows.push({ element, off: 25 + ((seed * 13) % 165), on: 500 + ((seed * 29) % 130) });
      }
    }
  });
  return windows;
}

function exchange(svg) {
  draw(svg, 'rect', { x: 360, y: 158, width: 150, height: 138, fill: '#26306f' });
  draw(svg, 'path', { d: 'M348 158L435 116L522 158Z', fill: '#313c86' });
  for (const x of [372, 402, 454, 484]) draw(svg, 'rect', { x, y: 164, width: 12, height: 132, fill: '#3a4698' });
  // You: the only window that never goes dark.
  draw(svg, 'rect', { x: 418, y: 172, width: 32, height: 34, fill: '#ffd36b' });
  draw(svg, 'path', { d: 'M426 206V197Q426 190 434 190T442 197V206Z', fill: '#10163c' });
  draw(svg, 'circle', { cx: 434, cy: 185, r: 5, fill: '#10163c' });
  draw(svg, 'rect', { x: 420, y: 238, width: 28, height: 58, fill: '#0c1130' });
  const light = draw(svg, 'g', {});
  draw(light, 'circle', { cx: 540, cy: 214, r: 44, fill: '#ffc93d', opacity: 0.14 });
  draw(light, 'circle', { cx: 540, cy: 214, r: 25, fill: '#ffc93d', opacity: 0.25 });
  draw(svg, 'path', { d: 'M510 186H540V196', fill: 'none', stroke: '#8d97d8', 'stroke-width': 3 });
  draw(svg, 'path', { d: 'M530 204L535 196H545L550 204ZM531 226H549V230H531Z', fill: '#8d97d8' });
  draw(svg, 'path', { d: 'M532 204H548V226H532Z', fill: '#ffd36b' });
  draw(svg, 'path', { d: 'M540 204V226', stroke: '#8d97d8', 'stroke-width': 1.5 });
  return light;
}

function minasHouse(svg) {
  draw(svg, 'path', { d: 'M806 296V226L852 192L898 226V296Z', fill: '#222b68' });
  draw(svg, 'rect', { x: 872, y: 192, width: 10, height: 26, fill: '#222b68' });
  draw(svg, 'rect', { x: 826, y: 258, width: 22, height: 38, fill: '#0c1130' });
  const window = draw(svg, 'rect', { x: 856, y: 232, width: 26, height: 24, rx: 2 });
  const sleep = draw(svg, 'g', { fill: '#cdd6ff', 'font-weight': 800, 'font-family': 'inherit' });
  [[892, 226, 13], [904, 212, 17], [919, 194, 22]].forEach(([x, y, size]) => {
    draw(sleep, 'text', { x, y, 'font-size': size }).textContent = 'z';
  });
  return { window, sleep };
}
