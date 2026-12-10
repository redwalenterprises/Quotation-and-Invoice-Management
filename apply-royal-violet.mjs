// Repo root se chalao:  node apply-royal-violet.mjs
// Royal Violet theme. Purana theme (blue / maroon / black / red) kuch bhi laga ho, chalega.
// Dobara chalane par bhi safe hai (override block replace ho jata hai, duplicate nahi banta).
import fs from 'node:fs';

const read = (f) => fs.readFileSync(f, 'utf8');
const write = (f, s) => fs.writeFileSync(f, s);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------- 1) Purane hardcoded colours -> Royal Violet tokens ----------
const HEX = {
  // red / maroon / black-theme leftovers -> violet
  '#D62828': '#7C3AED', '#C0392B': '#7C3AED', '#9B1C31': '#7C3AED',
  '#B71C1C': '#5B21B6', '#7A1F2E': '#5B21B6', '#6E1625': '#5B21B6',   // printed invoice / PDF header
  '#FDECEC': '#F5F3FF', '#F8EAE7': '#F5F3FF', '#F3E4E7': '#F5F3FF', '#FFF5F5': '#FAF8FF',
  '#F1B5B5': '#DDD6FE', '#D9B8BE': '#DDD6FE', '#D8B5BC': '#DDD6FE',
  '#7F1D1D': '#4C1D95',
  // old blues
  '#2563eb': '#7C3AED', '#0284c7': '#7C3AED', '#1976d2': '#7C3AED', '#2D9CDB': '#7C3AED', '#1a66d6': '#7C3AED',
  // danger + login surface
  '#EB5757': '#E11D48', '#F7F8FA': '#FAF9FE',
};
const RGBA = [
  [/rgba\(\s*214\s*,\s*40\s*,\s*40\s*,/g, 'rgba(124,58,237,'],
  [/rgba\(\s*192\s*,\s*57\s*,\s*43\s*,/g, 'rgba(124,58,237,'],
  [/rgba\(\s*155\s*,\s*28\s*,\s*49\s*,/g, 'rgba(124,58,237,'],
  [/rgba\(\s*45\s*,\s*156\s*,\s*219\s*,/g, 'rgba(124,58,237,'],
];
const FILES = [
  'src/App.css', 'src/components/DateRangePicker.css', 'src/components/InvoicePrint.css',
  'src/components/Login.css', 'src/components/QuotationForm.jsx', 'src/components/QuotationList.jsx',
  'src/components/InvoiceList.jsx', 'src/components/Itemlist.jsx', 'src/components/PartyList.jsx',
];
for (const f of FILES) {
  if (!fs.existsSync(f)) continue;
  let s = read(f); const before = s;
  for (const [from, to] of Object.entries(HEX)) s = s.replace(new RegExp(esc(from) + '(?![0-9a-fA-F])', 'gi'), to);
  for (const [re, to] of RGBA) s = s.replace(re, to);
  if (f.endsWith('Login.css')) {
    s = s.replace(/#E5E7EB/gi, '#E9E5F5').replace(/#1A1A1A/gi, '#1E1B4B');
  }
  if (f.endsWith('QuotationList.jsx')) {
    // Open status ka inline blue hatao (CSS se colour aayega)
    s = s.replace("style={{ color: '#2F80ED', textDecoration: 'none' }}", "style={{ textDecoration: 'none' }}");
  }
  if (s !== before) write(f, s);
}
// Reports PDF header colour
if (fs.existsSync('src/utils/salesReport.js')) {
  let s = read('src/utils/salesReport.js');
  s = s.replace(/const BLUE = \[[^\]]*\];/, 'const BLUE = [124, 58, 237];');
  write('src/utils/salesReport.js', s);
}

// ---------- 2) :root tokens ----------
let css = read('src/App.css');
const setVar = (name, val) => {
  const re = new RegExp('(' + esc(name) + ':\\s*)[^;]*;');
  if (re.test(css)) css = css.replace(re, `$1${val};`);
};
setVar('--navy', '#130F26');
setVar('--accent', '#7C3AED');
setVar('--primary', '#7C3AED');
setVar('--bg', '#FAF9FE');
setVar('--text', '#1E1B4B');
setVar('--text-muted', '#64748B');
setVar('--border', '#E9E5F5');
setVar('--success', '#059669');
setVar('--warning', '#D97706');
if (!/--primary:/.test(css)) css = css.replace(/(--accent:[^;]*;)(\r?\n)/, '$1$2  --primary: #7C3AED;$2');

// ---------- 3) Override block (bottom of App.css) ----------
const START = '/* ===== ROYAL VIOLET THEME (start) ===== */';
const END = '/* ===== ROYAL VIOLET THEME (end) ===== */';
const BLOCK = `${START}
/* Tokens */
:root {
  --rv-canvas: #FAF9FE;
  --rv-surface: #FFFFFF;
  --rv-sidebar: #130F26;
  --rv-sidebar-hover: #1E183B;
  --rv-primary: #7C3AED;
  --rv-primary-hover: #6D28D9;
  --rv-primary-shadow: rgba(124, 58, 237, 0.25);
  --rv-ring: rgba(124, 58, 237, 0.15);
  --rv-soft: #F5F3FF;
  --rv-soft-text: #4C1D95;
  --rv-border: #E9E5F5;
  --rv-divider: #F3F0FA;
  --rv-row-hover: #FAF8FF;
  --rv-text: #1E1B4B;
  --rv-muted: #64748B;
  --rv-danger: #E11D48;
  --danger: #E11D48;
}

/* Typography */
body {
  font-family: 'Inter', 'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif;
  background: var(--rv-canvas);
  color: var(--rv-text);
  -webkit-font-smoothing: antialiased;
}
td, .stat-value, .stat-sub, .total-input, .roundoff-input,
input[type="number"], input[type="date"], .meta-inline-row input,
.invoice-sheet, .item-price, .item-title {
  font-variant-numeric: tabular-nums;
}

/* Sidebar */
.sidebar { background: var(--rv-sidebar); }
.sidebar-logo { color: #fff; letter-spacing: -0.01em; border-bottom-color: rgba(255, 255, 255, 0.08); }
.nav-item {
  position: relative; display: flex; align-items: center; gap: 10px;
  color: #CBD5E1; border-radius: 10px;
  transition: background 0.15s ease, color 0.15s ease;
}
.nav-item:hover { background: var(--rv-sidebar-hover); color: #fff; }
.nav-item.active { background: rgba(124, 58, 237, 0.18); color: #C4B5FD; }
.nav-item.active::before {
  content: ''; position: absolute; left: -12px; top: 6px; bottom: 6px;
  width: 3px; border-radius: 0 3px 3px 0; background: var(--rv-primary);
}
.nav-item-icon { display: inline-flex; align-items: center; justify-content: center; line-height: 1; }
.nav-item-icon svg, .bottom-tab-icon svg {
  width: 18px; height: 18px; fill: none; stroke: currentColor;
  stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round;
}
.bottom-tab-icon { display: inline-flex; align-items: center; justify-content: center; }

/* Page header + buttons */
.page-header h2 { color: var(--rv-text); font-weight: 700; letter-spacing: -0.01em; }
.btn { border-radius: 10px; transition: background 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease, border-color 0.15s ease; }
.btn:hover { opacity: 1; }
.btn-primary { background: var(--rv-primary); color: #fff; box-shadow: 0 4px 12px var(--rv-primary-shadow); }
.btn-primary:hover { background: var(--rv-primary-hover); box-shadow: 0 6px 16px var(--rv-primary-shadow); transform: translateY(-1px); }
.btn-primary:active { transform: translateY(0); }
.btn-secondary { background: var(--rv-surface); border: 1px solid var(--rv-border); color: var(--rv-text); }
.btn-secondary:hover { background: var(--rv-soft); border-color: #DDD6FE; }

/* Inputs, filters, search */
input, select, textarea { border-color: var(--rv-border); border-radius: 10px; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
input:hover:not(:focus), select:hover:not(:focus), textarea:hover:not(:focus) { border-color: #D4CCF0; }
input:focus, select:focus, textarea:focus { border-color: var(--rv-primary); box-shadow: 0 0 0 3px var(--rv-ring); outline: none; }
.pill-select, .pill-input, .table-search-input { background: var(--rv-surface); border: 1px solid var(--rv-border); }
.filter-label { color: var(--rv-muted); }
.drp-chip { background: var(--rv-soft); color: var(--rv-soft-text); border: 1px solid var(--rv-border); transition: background 0.15s ease; }
.drp-chip:hover { background: #EDE9FE; }

/* Cards */
.card, .stat-card {
  background: var(--rv-surface); border: 1px solid var(--rv-border); border-radius: 12px;
  box-shadow: 0 1px 2px rgba(30, 27, 75, 0.04), 0 4px 16px rgba(30, 27, 75, 0.04);
}
.stat-label, .stat-sub { color: var(--rv-muted); }
.stat-value { color: var(--rv-text); letter-spacing: -0.01em; }
.section-header h3 { color: var(--rv-text); font-weight: 600; }

/* Tables (lists) */
.desktop-table-wrapper.table-scroll {
  background: var(--rv-surface); border: 1px solid var(--rv-border); border-radius: 12px;
  box-shadow: 0 1px 2px rgba(30, 27, 75, 0.04), 0 4px 16px rgba(30, 27, 75, 0.04);
  overflow: auto;
}
.table-scroll table thead th {
  background: var(--rv-soft) !important; color: var(--rv-soft-text) !important;
  border-bottom: 1px solid var(--rv-border) !important; border-right: none !important;
  font-size: 12px !important; font-weight: 600 !important; letter-spacing: 0.04em; text-transform: uppercase;
}
.table-scroll table tbody td { border-bottom: 1px solid var(--rv-divider) !important; border-right: none !important; color: var(--rv-text); }
.table-scroll table tbody tr:last-child td { border-bottom: none !important; }
.table-scroll table tbody tr { transition: background 0.12s ease; }
.table-scroll table tbody tr:hover td { background: var(--rv-row-hover); }
.table-scroll th svg { stroke: #8B7FC0; }

/* Status pills */
.status-badge { padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.status-open { color: #D97706 !important; background: #FFFBEB !important; }
.status-converted { color: #059669 !important; background: #ECFDF5 !important; }
.status-partial { color: var(--rv-primary) !important; background: var(--rv-soft) !important; }

/* Row actions */
.link-btn { color: var(--rv-primary-hover); transition: color 0.15s ease; }
.link-btn:hover { color: var(--rv-soft-text); text-decoration: underline; }
.icon-btn:hover { color: var(--rv-danger); }

/* Mobile accents */
.red-btn { background: var(--rv-primary) !important; }
${END}`;

const startIdx = css.indexOf(START), endIdx = css.indexOf(END);
if (startIdx !== -1 && endIdx !== -1) {
  css = css.slice(0, startIdx).trimEnd() + '\n\n' + BLOCK + css.slice(endIdx + END.length);
} else {
  css = css.trimEnd() + '\n\n' + BLOCK + '\n';
}
write('src/App.css', css);

// ---------- 4) Inter font (index.html) ----------
if (fs.existsSync('index.html')) {
  let h = read('index.html');
  if (!h.includes('family=Inter')) {
    h = h.replace('</head>',
      '    <link rel="preconnect" href="https://fonts.googleapis.com" />\n' +
      '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n' +
      '    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />\n  </head>');
    write('index.html', h);
  }
}

// ---------- 5) Nav emojis -> SVG icons (App.jsx) ----------
let app = read('src/App.jsx');
if (!app.includes('const Icon =')) {
  const ICONS = `const ICON_PATHS = {
  dashboard: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  sales: <><path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z" /><path d="M9 8h6M9 12h6" /></>,
  estimate: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>,
  reports: <><path d="M3 3v18h18" /><path d="M7 15v-4M12 15V7M17 15v-6" /></>,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5M21 12H9" /></>,
};

const Icon = ({ name }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">{ICON_PATHS[name]}</svg>
);

`;
  app = app.replace('const NAV_ITEMS', ICONS + 'const NAV_ITEMS');
  app = app.replace(/icon: '📊'/, 'icon: <Icon name="dashboard" />')
           .replace(/icon: '🧾'/, 'icon: <Icon name="sales" />')
           .replace(/icon: '📝'/, 'icon: <Icon name="estimate" />')
           .replace(/icon: '📑'/, 'icon: <Icon name="reports" />')
           .replace(/<span className="nav-item-icon">🚪<\/span>/, '<span className="nav-item-icon"><Icon name="logout" /></span>');
  write('src/App.jsx', app);
}

console.log('Royal Violet theme applied. Ab "npm run dev" chalake dekho (Ctrl+Shift+R).');
