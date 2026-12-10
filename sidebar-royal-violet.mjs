// Repo root se chalao:  node sidebar-royal-violet.mjs
// Sirf left sidebar ki styling badalta hai (App.css ke bilkul neeche ek alag block). JSX/routes/links ko nahi chhuta.
// Dobara chalane par bhi safe hai (block replace ho jata hai).
import fs from 'node:fs';

const FILE = 'src/App.css';
const START = '/* ===== ROYAL VIOLET SIDEBAR (start) ===== */';
const END = '/* ===== ROYAL VIOLET SIDEBAR (end) ===== */';

const BLOCK = `${START}
/* Container */
.sidebar {
  background: #130F26;
  border-right: 1px solid #261F47;
  color: #CBD5E1;
}

/* Brand header */
.sidebar-logo-row { border-bottom: 1px solid #261F47; }
.sidebar-logo {
  flex: 1;
  padding: 22px 20px;
  border-bottom: none;
  color: #FFFFFF;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.2;
}

/* Nav list */
.sidebar-nav { padding: 14px 12px; gap: 4px; }

/* Inactive item */
.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  color: #CBD5E1;
  background: transparent;
  border-radius: 10px;
  font-weight: 500;
  transition: background-color 0.18s ease, color 0.18s ease;
}
.nav-item-icon { color: inherit; transition: color 0.18s ease; }

/* Hover */
.nav-item:hover { background: #1E183B; color: #F8FAFC; }

/* Active (replaces old solid red/black block) */
.nav-item.active {
  background: rgba(124, 58, 237, 0.18);
  color: #C4B5FD;
}
.nav-item.active .nav-item-icon { color: #A78BFA; }
.nav-item.active:hover { background: rgba(124, 58, 237, 0.24); color: #C4B5FD; }
.nav-item.active::before {
  content: '';
  position: absolute;
  left: -12px;            /* sidebar-nav ke 12px padding ke bahar, sidebar ke edge tak */
  top: 8px;
  bottom: 8px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: #7C3AED;
}

/* Keyboard focus */
.nav-item:focus-visible { outline: 2px solid rgba(167, 139, 250, 0.6); outline-offset: -2px; }

/* Logout (App.jsx me inline colour hai, isliye !important) */
.sidebar-nav .nav-item[style*="margin-top"] { color: #CBD5E1 !important; }
.sidebar-nav .nav-item[style*="margin-top"]:hover { color: #F8FAFC !important; }

/* Mobile drawer close button */
.sidebar-close-btn { color: #CBD5E1; border-radius: 8px; transition: background-color 0.18s ease, color 0.18s ease; }
.sidebar-close-btn:hover { background: #1E183B; color: #FFFFFF; }
${END}`;

let css = fs.readFileSync(FILE, 'utf8');
const a = css.indexOf(START), b = css.indexOf(END);
if (a !== -1 && b !== -1) {
  css = css.slice(0, a).trimEnd() + '\n\n' + BLOCK + css.slice(b + END.length);
} else {
  css = css.trimEnd() + '\n\n' + BLOCK + '\n';
}
fs.writeFileSync(FILE, css);
console.log('Sidebar styling applied. "npm run dev" chalake dekho (Ctrl+Shift+R).');
