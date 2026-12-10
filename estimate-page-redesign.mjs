// Repo root se chalao:  node estimate-page-redesign.mjs
// Estimate page ka header + filter tabs + 3 stat cards (reference design jaisa).
// Sirf 2 files badalti hai: src/components/QuotationList.jsx aur src/App.css
// Safe: agar kuch match nahi hua to kuch bhi likhe bina ruk jati hai aur bata deti hai kya nahi mila.
import fs from 'node:fs';

const JSX_FILE = 'src/components/QuotationList.jsx';
const CSS_FILE = 'src/App.css';
const self = fs.readFileSync(new URL(import.meta.url), 'utf8');
const block = (name) => {
  const m = self.match(new RegExp('/\\*@@' + name + '\\n([\\s\\S]*?)\\n@@\\*/'));
  if (!m) throw new Error('internal block missing: ' + name);
  return m[1];
};

let src = fs.readFileSync(JSX_FILE, 'utf8');
const crlf = src.includes('\r\n');
src = src.replace(/\r\n/g, '\n');

if (src.includes('statusTab')) {
  console.log('QuotationList.jsx me ye change pehle se laga hua hai. JSX skip kar raha hu.');
} else {
  const fail = (what) => { console.error('\nNAHI MILA: ' + what + '\nKuch change nahi kiya. Ye message mujhe bhej do.'); process.exit(1); };
  const swap = (from, to, label) => {
    if (!src.includes(from)) fail(label);
    src = src.replace(from, () => to);
  };

  // 1) icons (component ke upar)
  swap('export default function QuotationList(', block('ICONS') + '\n\nexport default function QuotationList(', 'export default function QuotationList(');

  // 2) state
  swap("const [search, setSearch] = useState('');", "const [search, setSearch] = useState('');\n  const [statusTab, setStatusTab] = useState('All');", "const [search, setSearch] = useState('');");

  // 3) filteredQuotations ko baseQuotations banao, tab filter + export upar se add
  swap('const filteredQuotations = quotations.filter(', 'const baseQuotations = quotations.filter(', 'const filteredQuotations = quotations.filter(');
  swap('const activeQuotations = filteredQuotations.filter(q => !q.cancelled);', block('LOGIC'), 'const activeQuotations = filteredQuotations.filter(q => !q.cancelled);');

  // 4) percentages
  swap('const open = total - converted;', 'const open = total - converted;\n  const convPct = total > 0 ? (converted / total) * 100 : 0;\n  const openPct = total > 0 ? (open / total) * 100 : 0;', 'const open = total - converted;');

  // 5) header + filter bar + stat cards
  const s = src.search(/^[ \t]*<div className="page-header sales-page-header">/m);
  const e = src.search(/^[ \t]*<div className="section-header"/m);
  if (s === -1) fail('<div className="page-header sales-page-header">');
  if (e === -1 || e < s) fail('<div className="section-header"');
  src = src.slice(0, s) + block('HEADER') + '\n\n' + src.slice(e);

  fs.writeFileSync(JSX_FILE, crlf ? src.replace(/\n/g, '\r\n') : src);
  console.log('updated  ' + JSX_FILE);
}

// ---- CSS ----
const START = '/* ===== ESTIMATE PAGE REDESIGN (start) ===== */';
const END = '/* ===== ESTIMATE PAGE REDESIGN (end) ===== */';
let css = fs.readFileSync(CSS_FILE, 'utf8');
const BLOCK = START + '\n' + block('CSS') + '\n' + END;
const a = css.indexOf(START), b = css.indexOf(END);
css = (a !== -1 && b !== -1)
  ? css.slice(0, a).trimEnd() + '\n\n' + BLOCK + css.slice(b + END.length)
  : css.trimEnd() + '\n\n' + BLOCK + '\n';
fs.writeFileSync(CSS_FILE, css);
console.log('updated  ' + CSS_FILE);
console.log('\nDone. "npm run dev" chalake dekho (Ctrl+Shift+R).');

/*@@ICONS
const svgProps = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const IconDownload = () => (<svg {...svgProps}><path d="M12 3v12" /><path d="M7 11l5 5 5-5" /><path d="M5 21h14" /></svg>);
const IconPlus = () => (<svg {...svgProps}><path d="M12 5v14M5 12h14" /></svg>);
const IconChevronRight = () => (<svg {...svgProps} width={14} height={14}><path d="M9 6l6 6-6 6" /></svg>);
const IconTrend = ({ down }) => (
  <svg {...svgProps} width={14} height={14}>
    {down ? <><path d="M3 7l6 6 4-4 8 8" /><path d="M15 17h6v-6" /></> : <><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>}
  </svg>
);
const IconCheckCircle = () => (<svg {...svgProps}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.7 2.7L16 9.8" /></svg>);
const IconClock = () => (<svg {...svgProps}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>);
@@*/

/*@@LOGIC
const activeQuotations = baseQuotations.filter(q => !q.cancelled);
  const convertedCount = activeQuotations.filter(q => q.status === 'Converted').length;
  const openCount = activeQuotations.length - convertedCount;

  const filteredQuotations = baseQuotations.filter(q => {
    if (statusTab === 'All') return true;
    if (q.cancelled) return false;
    return statusTab === 'Converted' ? q.status === 'Converted' : q.status !== 'Converted';
  });

  function handleExportCSV() {
    if (filteredQuotations.length === 0) {
      alert('Is range me koi estimate nahi hai.');
      return;
    }
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Date', 'Reference No', 'Party Name', 'Phone', 'Amount', 'Balance', 'Status'];
    const rows = filteredQuotations.map(q => [
      q.date?.split('-').reverse().join('/'),
      q.refNo,
      q.partyName,
      q.partyPhone,
      Number(q.total || 0),
      balanceOf(q),
      statusOf(q),
    ]);
    const csv = [header, ...rows].map(r => r.map(esc).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `estimates_${fromDate || 'start'}_to_${toDate || 'end'}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
@@*/

/*@@HEADER
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>BizManager</span>
        <IconChevronRight />
        <span className="breadcrumb-current">Estimates &amp; Quotations</span>
      </nav>

      <div className="page-header sales-page-header">
        <h2>Estimate / Quotation</h2>
        <div className="header-actions">
          <button type="button" className="btn btn-export" onClick={handleExportCSV}>
            <IconDownload /> Export
          </button>
          <button type="button" className="btn btn-primary btn-with-icon" onClick={onCreateNew}>
            <IconPlus /> Add Estimate
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <span className="filter-label">Filter by:</span>
        <select
          className="pill-select"
          value={dateRangeType}
          onChange={(e) => handleDateRangeTypeChange(e.target.value)}
        >
          <option>Today</option>
          <option>This Month</option>
          <option>Last Month</option>
          <option>This Year</option>
          <option>Custom</option>
        </select>

        <DateRangePicker
          from={fromDate}
          to={toDate}
          onChange={({ from, to }) => {
            setFromDate(from);
            setToDate(to);
            setDateRangeType('Custom');
          }}
        />

        <div className="seg-tabs" role="tablist" aria-label="Filter by status">
          {[
            { key: 'All', label: 'All', count: baseQuotations.length },
            { key: 'Open', label: 'Open', count: openCount },
            { key: 'Converted', label: 'Converted', count: convertedCount },
          ].map(t => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={statusTab === t.key}
              className={`seg-tab ${statusTab === t.key ? 'active' : ''}`}
              onClick={() => setStatusTab(t.key)}
            >
              {t.label} ({t.count})
            </button>
          ))}
        </div>
      </div>

      <div className="dashboard-stats-row estimate-stats">
        <div className="stat-card">
          <div className="est-card-top">
            <span className="est-label">Total Quotations</span>
            <span className={`est-growth ${growth === null ? 'neutral' : growth >= 0 ? 'up' : 'down'}`}>
              {growth === null ? '—' : <><IconTrend down={growth < 0} /> {Math.abs(growth).toFixed(0)}%</>}
            </span>
          </div>
          <p className="est-value">{formatCurrency(total)}</p>
          <div className="est-foot">
            <span className="est-muted">vs previous period</span>
            <span className="est-count">{activeQuotations.length} Estimates</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="est-card-top">
            <span className="est-label">Converted to Sales</span>
            <span className="est-icon green"><IconCheckCircle /></span>
          </div>
          <p className="est-value">{formatCurrency(converted)}</p>
          <div className="est-foot">
            <span className="est-rate green">{convPct.toFixed(1)}% Conversion Rate</span>
            <span className="est-muted">{convertedCount} Invoices</span>
          </div>
          <div className="est-bar"><div className="est-bar-fill green" style={{ width: `${convPct}%` }} /></div>
        </div>

        <div className="stat-card">
          <div className="est-card-top">
            <span className="est-label">Open Balance</span>
            <span className="est-icon amber"><IconClock /></span>
          </div>
          <p className="est-value">{formatCurrency(open)}</p>
          <div className="est-foot">
            <span className="est-rate amber">{openPct.toFixed(1)}% Pending Approval</span>
            <span className="est-muted">{openCount} Quotes</span>
          </div>
          <div className="est-bar"><div className="est-bar-fill amber" style={{ width: `${openPct}%` }} /></div>
        </div>
      </div>
@@*/

/*@@CSS
.breadcrumb { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-size: 13px; color: #94A3B8; }
.breadcrumb svg { color: #CBD5E1; }
.breadcrumb-current { color: #475569; font-weight: 500; }

.sales-page-header { align-items: center; margin-bottom: 24px; gap: 12px; }
.sales-page-header h2 { font-size: 28px; font-weight: 700; letter-spacing: -0.02em; }
.header-actions { display: flex; align-items: center; gap: 12px; }
.header-actions .btn { display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px; border-radius: 12px; }
.btn-export { background: #FFFFFF; color: #1E1B4B; border: 1px solid #E9E5F5; }
.btn-export:hover { background: #F5F3FF; border-color: #DDD6FE; }

.filter-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 24px; }
.filter-bar .filter-label { margin-right: 0; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #94A3B8; }
.filter-bar .pill-select { min-width: 150px; padding: 12px 16px; border-radius: 12px; }

.seg-tabs { display: inline-flex; gap: 2px; margin-left: auto; padding: 4px; background: #F1EFF9; border: 1px solid #E9E5F5; border-radius: 999px; }
.seg-tab { border: 0; background: transparent; padding: 7px 14px; border-radius: 999px; font: inherit; font-size: 13px; font-weight: 500; color: #64748B; cursor: pointer; white-space: nowrap; transition: background-color 0.15s ease, color 0.15s ease; }
.seg-tab:hover { color: #1E1B4B; }
.seg-tab.active { background: #FFFFFF; color: #1E1B4B; font-weight: 600; box-shadow: 0 1px 3px rgba(30, 27, 75, 0.12); }

.estimate-stats { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin: 0 0 28px; }
.estimate-stats .stat-card { display: flex; flex-direction: column; min-width: 0; max-width: none; margin-bottom: 0; padding: 22px 24px; border-radius: 16px; }
.est-card-top { display: flex; align-items: center; justify-content: space-between; min-height: 32px; margin-bottom: 14px; }
.est-label { font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: #64748B; }
.est-value { margin: 0 0 12px; font-size: 30px; font-weight: 700; line-height: 1.15; letter-spacing: -0.02em; color: #1E1B4B; font-variant-numeric: tabular-nums; }
.est-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; font-size: 13px; }
.est-muted { color: #94A3B8; }
.est-count { color: #475569; font-weight: 500; }
.est-rate { font-weight: 600; }
.est-rate.green { color: #059669; }
.est-rate.amber { color: #D97706; }

.est-icon { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 10px; }
.est-icon.green { background: #ECFDF5; color: #059669; }
.est-icon.amber { background: #FFFBEB; color: #D97706; }

.est-growth { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.est-growth.up { background: #ECFDF5; color: #059669; }
.est-growth.down { background: #FFF1F2; color: #E11D48; }
.est-growth.neutral { background: #F1F5F9; color: #64748B; }

.est-bar { height: 6px; margin-top: 10px; background: #EEEAF9; border-radius: 999px; overflow: hidden; }
.est-bar-fill { height: 100%; border-radius: 999px; transition: width 0.4s ease; }
.est-bar-fill.green { background: #10B981; }
.est-bar-fill.amber { background: #F59E0B; }

@media (max-width: 900px) {
  .seg-tabs { margin-left: 0; }
}
@media (max-width: 768px) {
  .sales-page-header { flex-wrap: wrap; }
  .sales-page-header h2 { font-size: 22px; }
  .header-actions .btn { padding: 10px 14px; }
  .seg-tabs { width: 100%; overflow-x: auto; }
  .dashboard-stats-row.estimate-stats { grid-template-columns: 1fr 1fr; gap: 10px; }
  .estimate-stats .stat-card:first-child { grid-column: 1 / -1; }
  .estimate-stats .stat-card { padding: 16px; }
  .est-value { font-size: 22px; }
  .est-foot { flex-wrap: wrap; }
}
@@*/
