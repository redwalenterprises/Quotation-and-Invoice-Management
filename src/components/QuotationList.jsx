import { useState, useEffect } from 'react';
import { Store } from '../utils/storage';
import DateRangePicker, { toYMD } from './DateRangePicker';

function formatCurrency(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
}

function getMonthRange(type) {
  const today = new Date();
  let from, to;
  if (type === 'Today') {
    from = today;
    to = today;
  } else if (type === 'Last Month') {
    from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    to = new Date(today.getFullYear(), today.getMonth(), 0);
  } else if (type === 'This Year') {
    from = new Date(today.getFullYear(), 0, 1);
    to = new Date(today.getFullYear(), 11, 31);
  } else {
    from = new Date(today.getFullYear(), today.getMonth(), 1);
    to = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  }
  return { from: toYMD(from), to: toYMD(to) };
}

const statusOf = (q) => (q.cancelled ? 'Cancelled' : q.status);
const balanceOf = (q) => (q.cancelled || q.status === 'Converted' ? 0 : q.total);

function shiftDays(ymd, n) {
  const d = new Date(ymd + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return toYMD(d);
}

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

export default function QuotationList({ onCreateNew, onConvert, onEdit, onView, readOnly = false, canConvert = true }) {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({});
  const [activeFilterPopup, setActiveFilterPopup] = useState(null);
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState('All');
  const [dateRangeType, setDateRangeType] = useState('This Month');
  const defaultRange = getMonthRange('This Month');
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.th-filter-container')) {
        setActiveFilterPopup(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function loadData() {
    setLoading(true);
    const data = await Store.getQuotations(true);
    setQuotations(data);
    setLoading(false);
  }

  function handleConvert(id, e) {
    e.stopPropagation();
    if (readOnly || !canConvert) return;
    onConvert?.(id);
  }

  async function handleCancel(id, e) {
    e.stopPropagation();
    if (readOnly) return;
    const q = quotations.find(x => x.id === id);
    const reason = window.prompt(`Estimate #${q?.refNo} cancel karna hai?\nReason likho (optional):`);
    if (reason === null) return;
    await Store.cancelQuotation(id, reason.trim());
    await loadData();
  }

  async function handleRestore(id, e) {
    e.stopPropagation();
    if (readOnly) return;
    await Store.restoreQuotation(id);
    await loadData();
  }

  async function handleDelete(id, e) {
    e.stopPropagation();
    if (readOnly) return;
    if (!window.confirm('Delete this estimate? This cannot be undone.')) return;
    await Store.deleteQuotation(id);
    await loadData();
  }

  function handleEdit(id, e) {
    e?.stopPropagation();
    onEdit?.(id);
  }

  const baseQuotations = quotations.filter(q => {
    const matchesDateRange = (!fromDate || q.date >= fromDate) && (!toDate || q.date <= toDate);
    if (!matchesDateRange) return false;
    const s = search.trim().toLowerCase();
    const sDigits = s.replace(/\D/g, '');
    const phoneDigits = String(q.partyPhone ?? '').replace(/\D/g, '');
    const matchesSearch = !s ||
      String(q.partyName ?? '').toLowerCase().includes(s) ||
      String(q.refNo ?? '').toLowerCase().includes(s) ||
      (sDigits && phoneDigits.includes(sDigits));
    if (!matchesSearch) return false;

    return Object.entries(filters).every(([key, value]) => {
      if (!value) return true;

      let qValue = q[key];
      if (key === 'status') qValue = statusOf(q);
      if (key === 'balance') {
        qValue = balanceOf(q);
      }
      return String(qValue).toLowerCase() === String(value).toLowerCase();
    });
  });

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

  const total = activeQuotations.reduce((sum, q) => sum + Number(q.total || 0), 0);
  const converted = activeQuotations
    .filter(q => q.status === 'Converted')
    .reduce((sum, q) => sum + Number(q.total || 0), 0);
  const open = total - converted;
  const convPct = total > 0 ? (converted / total) * 100 : 0;
  const openPct = total > 0 ? (open / total) * 100 : 0;

  let growth = null;
  if (fromDate && toDate) {
    const days = Math.round((new Date(toDate + 'T00:00:00') - new Date(fromDate + 'T00:00:00')) / 86400000) + 1;
    const prevTo = shiftDays(fromDate, -1);
    const prevFrom = shiftDays(fromDate, -days);
    const sumIn = (a, b) => quotations
      .filter(q => !q.cancelled && q.date >= a && q.date <= b)
      .reduce((sum, q) => sum + Number(q.total || 0), 0);
    const cur = sumIn(fromDate, toDate);
    const prev = sumIn(prevFrom, prevTo);
    if (prev > 0) growth = ((cur - prev) / prev) * 100;
  }

  function handleDateRangeTypeChange(value) {
    setDateRangeType(value);
    if (value === 'Custom') return;
    const { from, to } = getMonthRange(value);
    setFromDate(from);
    setToDate(to);
  }

  const clearFilter = (key, e) => {
    e.stopPropagation();
    setFilters(prev => ({ ...prev, [key]: '' }));
    setActiveFilterPopup(null);
  };

  const renderFilterHeader = (label, key, isRightAligned = false) => {
    let uniqueValues = [];
    if (key === 'balance') {
      uniqueValues = [...new Set(quotations.map(q => balanceOf(q)))].filter(v => v !== undefined);
    } else {
      uniqueValues = [...new Set(quotations.map(q => (key === 'status' ? statusOf(q) : q[key])))].filter(Boolean);
    }

    const isActive = !!filters[key];
    const isPopupOpen = activeFilterPopup === key;

    return (
      <th className="th-filter-container" style={{ position: 'relative', backgroundColor: '#f9fafb', borderBottom: '1px solid #eaedf1', borderRight: '1px solid #eaedf1', padding: '12px 16px', color: '#6b7280', fontWeight: '600', fontSize: '13px', textAlign: isRightAligned ? 'right' : 'left' }}>
        <div style={{ display: 'flex', justifyContent: isRightAligned ? 'flex-end' : 'space-between', alignItems: 'center', gap: '8px' }}>
          {label}
          <svg
            onClick={(e) => { e.stopPropagation(); setActiveFilterPopup(isPopupOpen ? null : key); }}
            style={{ cursor: 'pointer', fill: isActive ? '#7C3AED' : 'none' }}
            width="14" height="14" viewBox="0 0 24 24"
            stroke={isActive ? '#7C3AED' : '#a0a0a0'}
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          >
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
          </svg>
        </div>

        {isPopupOpen && (
          <div onClick={(e) => e.stopPropagation()} style={{ position: 'absolute', top: '100%', right: '0', marginTop: '4px', backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: '6px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', padding: '12px', zIndex: 100, minWidth: '180px', textAlign: 'left' }}>
            <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '8px', color: '#374151' }}>Filter {label}</div>

            <select
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db', marginBottom: '10px', fontSize: '13px', outline: 'none', backgroundColor: '#f9fafb' }}
              value={filters[key] || ''}
              onChange={(e) => {
                setFilters(prev => ({ ...prev, [key]: e.target.value }));
                setActiveFilterPopup(null);
              }}
            >
              <option value="">-- All (Clear) --</option>
              {uniqueValues.map((val, idx) => (
                <option key={idx} value={val}>
                  {key === 'total' || key === 'balance' ? formatCurrency(val) : val}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={(e) => clearFilter(key, e)}
              style={{ width: '100%', padding: '6px', backgroundColor: '#fee2e2', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', color: '#dc2626', fontWeight: '600' }}
            >
              Clear Filter
            </button>
          </div>
        )}
      </th>
    );
  };

  if (loading) {
    return (
      <div className="page">
        <div className="empty-state">Loading estimates...</div>
      </div>
    );
  }

  return (
    <div className="page">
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

      <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '16px' }}>
        <h3>Transactions</h3>
      </div>

      <input
        type="text"
        className="table-search-input"
        placeholder="Search name, phone or estimate no..."
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      {quotations.length === 0 ? (
        <div className="empty-state">No estimates yet. Create your first estimate.</div>
      ) : (
        <>
          {/* Phone View: Clean Mobile Cards */}
          <div className="mobile-cards-wrapper" style={{ gap: '10px' }}>
            {filteredQuotations.length === 0 ? (
              <div className="empty-state">No matching records found for this filter.</div>
            ) : (
              filteredQuotations.map(q => (
                <div
                  key={q.id}
                  onClick={() => (q.cancelled ? onView?.(q.id) : handleEdit(q.id))}
                  style={{
                    background: '#fff',
                    border: '1px solid var(--border)',
                    borderRadius: '10px',
                    padding: '14px',
                    marginBottom: '10px',
                    cursor: 'pointer',
                    opacity: q.cancelled ? 0.72 : 1,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text)' }}>
                        {q.partyName || 'Walk-in Party'}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        #{q.refNo} • {q.date}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text)' }}>
                        {formatCurrency(q.total)}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Bal: {formatCurrency(balanceOf(q))}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      {q.cancelled ? (
                        <span className="status-badge" style={{ background: '#e5e7eb', color: '#6b7280' }}>Cancelled</span>
                      ) : (
                        <span className={`status-badge ${q.status === 'Converted' ? 'status-converted' : 'status-open'}`}>
                          {q.status}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={(e) => { e.stopPropagation(); onView?.(q.id); }}
                      >
                        View / Share
                      </button>

                      {readOnly ? (
                        <button type="button" className="link-btn" onClick={(e) => handleEdit(q.id, e)}>Edit</button>
                      ) : (
                        <>
                          {canConvert && !q.cancelled && q.status === 'Open' && (
                            <button
                              type="button"
                              className="link-btn"
                              style={{ color: 'var(--success)' }}
                              onClick={(e) => handleConvert(q.id, e)}
                            >
                              Convert
                            </button>
                          )}
                          {!q.cancelled && (
                            <button type="button" className="link-btn" onClick={(e) => handleEdit(q.id, e)}>Edit</button>
                          )}
                          {!q.cancelled && q.status === 'Open' && (
                            <button type="button" className="link-btn" onClick={(e) => handleCancel(q.id, e)}>Cancel</button>
                          )}
                          {q.cancelled && (
                            <button type="button" className="link-btn" onClick={(e) => handleRestore(q.id, e)}>Restore</button>
                          )}
                          <button
                            type="button"
                            className="link-btn"
                            style={{ color: 'var(--danger, #E11D48)' }}
                            onClick={(e) => handleDelete(q.id, e)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop View: Existing Spreadsheet Table */}
          <div className="desktop-table-wrapper table-scroll">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', color: '#333' }}>
              <thead>
                <tr>
                  {renderFilterHeader('Date', 'date')}
                  {renderFilterHeader('Reference no', 'refNo')}
                  {renderFilterHeader('Party Name', 'partyName')}
                  {renderFilterHeader('Amount', 'total', true)}
                  {renderFilterHeader('Balance', 'balance', true)}
                  {renderFilterHeader('Status', 'status')}
                  <th style={{ backgroundColor: '#f9fafb', borderBottom: '1px solid #eaedf1', padding: '12px 16px', color: '#6b7280', fontWeight: '600', fontSize: '13px', textAlign: 'left' }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredQuotations.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '20px', color: '#888' }}>
                      No matching records found for this filter.
                    </td>
                  </tr>
                ) : (
                  filteredQuotations.map(q => (
                    <tr key={q.id} onClick={() => (q.cancelled ? onView?.(q.id) : handleEdit(q.id))} style={{ cursor: 'pointer', ...(q.cancelled ? { color: '#9ca3af' } : {}) }}>
                      <td style={{ borderBottom: '1px solid #eaedf1', borderRight: '1px solid #eaedf1', padding: '16px' }}>{q.date}</td>
                      <td style={{ borderBottom: '1px solid #eaedf1', borderRight: '1px solid #eaedf1', padding: '16px' }}>{q.refNo}</td>
                      <td style={{ borderBottom: '1px solid #eaedf1', borderRight: '1px solid #eaedf1', padding: '16px' }}>{q.partyName}</td>
                      <td style={{ borderBottom: '1px solid #eaedf1', borderRight: '1px solid #eaedf1', padding: '16px', textAlign: 'right' }}>{formatCurrency(q.total)}</td>
                      <td style={{ borderBottom: '1px solid #eaedf1', borderRight: '1px solid #eaedf1', padding: '16px', textAlign: 'right' }}>{formatCurrency(balanceOf(q))}</td>
                      <td style={{ borderBottom: '1px solid #eaedf1', borderRight: '1px solid #eaedf1', padding: '16px' }}>
                        {q.cancelled ? (
                          <>
                            <span className="status-badge" style={{ background: '#e5e7eb', color: '#6b7280' }}>Cancelled</span>
                            {q.cancelReason && <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{q.cancelReason}</div>}
                          </>
                        ) : (
                          <span style={{ textDecoration: 'none' }} className={`status-badge ${q.status === 'Converted' ? 'status-converted' : 'status-open'}`}>
                            {q.status}
                          </span>
                        )}
                      </td>
                      <td style={{ borderBottom: '1px solid #eaedf1', padding: '16px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <button
                              type="button"
                              className="link-btn"
                              onClick={(e) => { e.stopPropagation(); onView?.(q.id); }}
                            >
                              View / Share
                            </button>
                            {readOnly ? (
                              <button type="button" className="link-btn" onClick={(e) => handleEdit(q.id, e)}>Edit</button>
                            ) : (
                              <>
                                {canConvert && !q.cancelled && (q.status === 'Open' ? (
                                  <button type="button" className="link-btn" style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#a0a0a0', border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }} onClick={(e) => handleConvert(q.id, e)}>
                                    Convert <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                                  </button>
                                ) : (
                                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#c0c0c0', fontSize: '13px' }}>
                                    Convert <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                                  </span>
                                ))}
                                {!q.cancelled && <button type="button" className="link-btn" onClick={(e) => handleEdit(q.id, e)}>Edit</button>}
                                {!q.cancelled && q.status === 'Open' && (
                                  <button type="button" className="link-btn" onClick={(e) => handleCancel(q.id, e)}>Cancel</button>
                                )}
                                {q.cancelled && (
                                  <button type="button" className="link-btn" onClick={(e) => handleRestore(q.id, e)}>Restore</button>
                                )}
                                <button type="button" className="link-btn" style={{ color: 'var(--danger, #E11D48)' }} onClick={(e) => handleDelete(q.id, e)}>Delete</button>
                              </>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}