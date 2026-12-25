// The page as HTML. Everything a search engine or a reader without JavaScript needs is in here as plain text.
const SITE = 'https://digialpha-agency-labs.github.io/night-guard/';
const COMPANY = { '@type': 'Organization', name: 'Digi Alpha (دیجی آلفا)', url: 'https://digialpha.agency' };

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (text) => String(text).replace(/[&<>"]/g, (character) => ENTITIES[character]);
const safeJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c'); // no text can close its script tag

/** rows: [{ name, note, gone, waited, wokenForNothing, quietNightsWoken }] */
export function page({ words: w, rows, losing, quiet, example, css, js, data }) {
  const a = w.article;
  const url = w.lang === 'fa' ? `${SITE}fa/` : SITE;
  const structured = {
    '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', name: 'Night Guard', description: w.description,
    inLanguage: w.lang, url, programmingLanguage: 'JavaScript', author: { '@type': 'Person', name: w.lang === 'fa' ? 'علی حبیب‌اللهی' : 'Ali Habibolahi', worksFor: COMPANY }, publisher: COMPANY,
  };
  const actionButton = (id, key) => `<button type="button" id="${id}"><b>${esc(w.buttons[id])}</b> <i></i><small></small><kbd aria-hidden="true">${key}</kbd></button>`;
  const legend = Object.entries(w.legend).map(([name, text]) => `<li><span class="${LEGEND[name]}"></span>${esc(text)}</li>`).join('');
  const tableRow = (row) => `<tr><th scope="row">${esc(row.name)}</th><td>${esc(w.usd(row.gone))}</td><td>${esc(w.number(row.waited))}</td>` +
    `<td>${esc(w.number(row.wokenForNothing))}</td><td>${esc(a.of(row.quietNightsWoken, quiet))}</td></tr>`;

  return `<!doctype html>
<html lang="${w.lang}" dir="${w.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(w.title)}</title>
<meta name="description" content="${esc(w.description)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(w.heading)}">
<meta property="og:description" content="${esc(w.intro)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}docs/share.png">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${SITE}">
<link rel="alternate" hreflang="fa" href="${SITE}fa/">
<link rel="alternate" hreflang="x-default" href="${SITE}">
<meta name="color-scheme" content="light dark">
<script type="application/ld+json">${safeJson(structured)}</script>
<style>${css}</style>
</head>
<body data-stage="before">
<div id="play">
<header>
  <svg id="street" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true"></svg>
  <p id="brand"><span dir="ltr">Night Guard</span> <span id="night"></span></p>
  <a id="other" href="${w.otherHref}" hreflang="${w.otherLang}" lang="${w.otherLang}">${w.other}</a>
  <p id="clock" role="timer" aria-live="off"></p>
  <p id="say" role="status"></p>
</header>

<section id="before">
  <h1>${esc(w.heading)}</h1>
  <p>${esc(w.intro)}</p>
  <p id="sent" hidden>${esc(w.sent)}</p>
  <button type="button" id="start">${esc(w.start)}</button>
  <p class="quiet">${esc(w.invented)}</p>
</section>

<main id="watch">
  <ol id="log" tabindex="-1" reversed role="log" aria-label="${esc(w.log)}"></ol>
  <div id="desk">
    <div id="buttons">
      ${actionButton('freeze', 1)}
      ${actionButton('pause', 2)}
      ${actionButton('hold', 3)}
      ${actionButton('wake', 4)}
    </div>
    <p id="budget"></p>
    <p id="time"><button type="button" id="stop"></button><button type="button" id="next">${esc(w.next)}</button></p>
  </div>
</main>

<section id="morning">
  <h2 id="verdict" tabindex="-1"></h2>
  <p id="what"></p>
  <div id="quotes">
    <figure id="sign"><h3></h3><q></q></figure>
    <figure id="lie"><h3></h3><q></q></figure>
  </div>
  <p id="do"><button type="button" id="share">${esc(w.share)}</button><button type="button" id="another">${esc(w.another)}</button><button type="button" id="again">${esc(w.again)}</button></p>
  <p id="sharing"><span id="shared" role="status"></span> <input id="link" dir="ltr" readonly hidden aria-label="${esc(w.share)}"></p>
  <h2 id="chart-title">${esc(w.chart)}</h2>
  <table id="chart">
    <thead><tr><th scope="col">${esc(w.columns.guard)}</th><td class="hours" dir="ltr"><span>${w.time('20:00')}</span><span>${w.time('01:00')}</span><span>${w.time('06:00')}</span></td>
      <th scope="col">${esc(w.columns.gone)}</th><th scope="col">${esc(w.columns.waited)}</th><th scope="col">${esc(w.columns.woken)}</th></tr></thead>
    <tbody id="rows"></tbody>
  </table>
  <ul id="legend">${legend}</ul>
  <p class="quiet">${esc(w.modelNote)}</p>
</section>
</div>

<article>
  <h2>${esc(a.question)}</h2>
  <p class="answer">${esc(a.answer)}</p>

  <h3>${esc(a.leashTitle)}</h3>
  <p>${esc(a.leashText)}</p>
  <ol class="rules">${a.rules.map(([rule, why]) => `<li><b>${esc(rule)}.</b> ${esc(why)}</li>`).join('\n    ')}</ol>
  <pre dir="ltr" tabindex="0"><code>${esc(example)}</code></pre>

  <h3>${esc(a.tableTitle)}</h3>
  <p>${esc(a.tableText(losing, quiet))}</p>
  <div class="scroll" tabindex="0"><table>
    <thead><tr>${a.tableColumns.map((name) => `<th scope="col">${esc(name)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(tableRow).join('\n    ')}</tbody>
  </table></div>
  <p>${esc(a.leashNote)}</p>
  <p class="quiet">${esc(a.ruleNote)} ${esc(w.modelNote)}</p>

  <h3>${esc(a.limitsTitle)}</h3>
  <ul>${a.limits.map((text) => `<li>${esc(text)}</li>`).join('')}</ul>

  <h3>${esc(a.moreTitle)}</h3>
  <ul>${a.more.map(([name, href, text]) => `<li><a href="${href}"><bdi>${name}</bdi></a>: ${esc(text)}</li>`).join('')}</ul>
  <p class="made">${esc(a.made[0])}<a href="https://digialpha.agency"><bdi>${a.made[1]}</bdi></a>${esc(a.made[2])} <a href="${a.fits.href}">${esc(a.fits.text)}</a></p>
</article>
<script type="application/json" id="data">${safeJson(data)}</script>
<script>${js}</script>
</body>
</html>
`;
}

const LEGEND = { gone: 'loss', stopped: 'loss saved', found: 'call found', nothing: 'call', lever: 'bar' };
