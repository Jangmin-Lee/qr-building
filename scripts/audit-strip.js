// Prints the "Plan your visit" strip of every built English place page at a few moments, to read by eye:
//   node scripts/audit-strip.js   (after node scripts/build-pages.js)
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), w = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'visit.js'), 'utf8'), { window: w });
const un = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const text = (s) => un(s.replace(/<[^>]+>/g, ''));
const WHEN = { 'winter Wed 11:00': '2026-12-09T11:00:00+09:00', 'summer Mon 11:00': '2026-07-06T11:00:00+09:00', 'Fri 21:45': '2026-12-11T21:45:00+09:00' };
for (const f of fs.readdirSync(path.join(ROOT, 'places')).filter((x) => x.endsWith('.html') && x !== 'index.html').sort()) {
  const html = fs.readFileSync(path.join(ROOT, 'places', f), 'utf8');
  const el = html.match(/data-today="([^"]*)" data-t="([^"]*)"/);
  const s = JSON.parse(un(el[1])), tpl = JSON.parse(un(el[2]));
  const say = (ms) => {
    const st = w.todayStatus(s, ms);
    if (!st) return tpl.glance_check || 'Check hours';
    const [k, v] = st;
    if (v.day) v.day = new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' }).format(v.day);
    return tpl[k].replace(/\{(\w+)\}/g, (m, x) => v[x]) + (v.last && k !== 'today_done' ? ` · ${tpl.today_last.replace('{time}', v.last)}` : '');
  };
  const station = (html.match(/<small>Nearest station<\/small> <b>([\s\S]*?)<\/b>/) || [])[1];
  console.log(`${f.replace('.html', '')}\n${Object.entries(WHEN).map(([k, iso]) => `  ${k.padEnd(17)} ${say(Date.parse(iso))}`).join('\n')}` +
    `${station ? `\n  station           ${text(station)}` : ''}${html.includes('at the gate when it opens') ? '\n  hotel card        "at the gate when it opens"' : ''}`);
}
