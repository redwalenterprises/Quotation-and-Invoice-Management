// Repo root se chalao:  node fix-leftover-blues.mjs
// (final theme lagane ke BAAD chalana hai). Windows/Mac/Linux sab par chalta hai.
import fs from 'node:fs';

function edit(file, pairs) {
  let s = fs.readFileSync(file, 'utf8');
  const before = s;
  for (const [from, to] of pairs) s = s.split(from).join(to);
  if (s !== before) fs.writeFileSync(file, s);
  console.log((s !== before ? 'updated  ' : 'no change') + '  ' + file);
}

let css = fs.readFileSync('src/App.css', 'utf8');

// 1) Sidebar charcoal + chart ke liye --primary
css = css.replace(/--navy: [^;]*;/, '--navy: #25272A;');
if (!css.includes('--primary:')) {
  css = css.replace(/(--accent: [^;]*;)(\r?\n)/, '$1$2  --primary: #D62828;$2');
}
fs.writeFileSync('src/App.css', css);

// 2) App.css: bache hue blue shades + action links
edit('src/App.css', [
  ['#E8F3FC', '#FDECEC'],
  ['#93c5fd', '#F1B5B5'],
  ['#1e3a8a', '#7F1D1D'],
  ['#dbeafe', '#FDECEC'],
  ['#1d4ed8', '#D62828'],
  ['#f4f9ff', '#FFF5F5'],
  ['.link-btn { background: none; border: none; color: var(--accent);', '.link-btn { background: none; border: none; color: #374151;'],
  ['.link-btn:hover { text-decoration: underline; }', '.link-btn:hover { text-decoration: underline; color: var(--accent); }'],
]);

// 3) Date range pill
edit('src/components/DateRangePicker.css', [['#e8f0f8', '#F1EFEE']]);

// 4) Print / Save PDF button
edit('src/components/InvoicePrint.css', [['#2563eb', '#D62828']]);

// 5) Filter icons + Open status badge
edit('src/components/QuotationList.jsx', [
  ['#2563eb', '#D62828'],
  ["style={{ color: '#2F80ED', textDecoration: 'none' }}", "style={{ textDecoration: 'none' }}"],
]);
edit('src/components/InvoiceList.jsx', [['#2563eb', '#D62828']]);

console.log('\nDone. Ab "npm run dev" chalake dekho.');
