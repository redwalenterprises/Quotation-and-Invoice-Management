import { useState, useEffect, useRef } from 'react';
import { Store } from '../utils/storage';
import DateRangePicker, { toYMD } from './DateRangePicker';

function formatCurrency(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
}

function SearchIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function PrintIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}

const COLUMNS = [
  { label: 'Date', key: 'date' },
  { label: 'Invoice no', key: 'invoiceNo' },
  { label: 'Party Name', key: 'partyName' },
  { label: 'Phone', key: 'partyPhone' },
  { label: 'Transaction', key: 'transaction' },
  { label: 'Payment Type', key: 'paymentType' },
  { label: 'Amount', key: 'total' },
  { label: 'Balance', key: 'balance' },
];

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

export default function InvoiceList({ onCreateNew, onView, onEdit, readOnly = false }) {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [activeFilterPopup, setActiveFilterPopup] = useState(null);
  const [dateRangeType, setDateRangeType] = useState('This Month');
  const defaultRange = getMonthRange('This Month');
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const menuRef = useRef(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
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
    const data = await Store.getInvoices(true);
    setInvoices(data);
    setLoading(false);
  }

  const filteredInvoices = invoices.filter(inv => {
    const q = search.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    const phoneDigits = String(inv.partyPhone ?? '').replace(/\D/g, '');
    const matchesSearch = !q ||
      String(inv.partyName ?? '').toLowerCase().includes(q) ||
      String(inv.invoiceNo ?? '').includes(q) ||
      (qDigits && phoneDigits.includes(qDigits));
    const matchesFilters = Object.entries(filters).every(([key, value]) => {
      if (!value) return true;
      let invValue = inv[key];
      if (key === 'balance') {
        invValue = Number(inv.total || 0) - Number(inv.paidAmount || 0);
      }
      if (key === 'transaction') {
        invValue = 'Sale';
      }
      return String(invValue).toLowerCase() === String(value).toLowerCase();
    });
    const matchesDateRange = (!fromDate || inv.date >= fromDate) && (!toDate || inv.date <= toDate);
    return matchesSearch && matchesFilters && matchesDateRange;
  });

  const activeInvoices = filteredInvoices.filter(i => !i.cancelled);

  const total = activeInvoices.reduce((sum, i) => sum + Number(i.total || 0), 0);
  const paid = activeInvoices.reduce((sum, i) => sum + Number(i.paidAmount || 0), 0);
  const due = total - paid;

  function handleExportCSV() {
    if (activeInvoices.length === 0) {
      alert('Is range me koi sale nahi hai.');
      return;
    }
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Date', 'Invoice No', 'Party Name', 'Phone', 'Payment Type', 'Amount', 'Received', 'Balance', 'Status'];
    const rows = activeInvoices.map(inv => {
      const total = Number(inv.total || 0);
      const received = Number(inv.paidAmount || 0);
      return [
        inv.date?.split('-').reverse().join('/'),
        inv.invoiceNo,
        inv.partyName,
        inv.partyPhone,
        inv.paymentType || 'Cash',
        total,
        received,
        total - received,
        inv.paymentStatus,
      ];
    });
    const csv = [header, ...rows].map(r => r.map(esc).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales_${fromDate || 'start'}_to_${toDate || 'end'}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function handleMarkPaid(id, e) {
    e.stopPropagation();
    setOpenMenuId(null);
    if (readOnly) return;
    const invoice = invoices.find(i => i.id === id);
    const remaining = Number(invoice.total || 0) - Number(invoice.paidAmount || 0);
    await Store.recordPayment(id, remaining);
    await loadData();
  }

  async function handleCancel(id, e) {
    e.stopPropagation();
    setOpenMenuId(null);
    if (readOnly) return;
    const inv = invoices.find(i => i.id === id);
    const received = Number(inv?.paidAmount || 0);
    const warn = received > 0 ? `\n\nNote: is bill par ${formatCurrency(received)} receive ho chuka hai. Refund alag se handle karna.` : '';
    const reason = window.prompt(`Bill #${inv?.invoiceNo} cancel karna hai?\nReason likho (optional):${warn}`);
    if (reason === null) return;
    await Store.cancelInvoice(id, reason.trim());
    await loadData();
  }

  async function handleRestore(id, e) {
    e.stopPropagation();
    setOpenMenuId(null);
    if (readOnly) return;
    await Store.restoreInvoice(id);
    await loadData();
  }

  async function handleDelete(id, e) {
    e.stopPropagation();
    setOpenMenuId(null);
    if (readOnly) return;
    if (!window.confirm('Delete this sale? This cannot be undone.')) return;
    await Store.deleteInvoice(id);
    await loadData();
  }

  function handleDateRangeTypeChange(value) {
    setDateRangeType(value);
    if (value === 'Custom') return;
    const { from, to } = getMonthRange(value);
    setFromDate(from);
    setToDate(to);
  }

  function renderFilterHeader(label, key, isRightAligned = false) {
    let uniqueValues = [];
    if (key === 'balance') {
      uniqueValues = [...new Set(invoices.map(inv => Number(inv.total || 0) - Number(inv.paidAmount || 0)))];
    } else if (key === 'transaction') {
      uniqueValues = ['Sale'];
    } else {
      uniqueValues = [...new Set(invoices.map(inv => inv[key]))].filter(Boolean);
    }

    const isActive = !!filters[key];
    const isPopupOpen = activeFilterPopup === key;

    return (
      <th key={key} className={`th-filter-container ${isRightAligned ? 'col-right' : ''}`} style={{ position: 'relative' }}>
        <span className="th-with-filter">
          {label}
          <svg
            onClick={(e) => { e.stopPropagation(); setActiveFilterPopup(isPopupOpen ? null : key); }}
            width="12" height="12" viewBox="0 0 24 24"
            fill={isActive ? '#2563eb' : 'none'}
            stroke={isActive ? '#2563eb' : 'currentColor'}
            strokeWidth="2" style={{ cursor: 'pointer' }}
          >
            <polygon points="4 4 20 4 14 12 14 19 10 21 10 12 4 4" />
          </svg>
        </span>

        {isPopupOpen && (
          <div onClick={(e) => e.stopPropagation()} style={{ position: 'absolute', top: '100%', right: 0, marginTop: '4px', backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: '6px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', padding: '12px', zIndex: 100, minWidth: '180px', textAlign: 'left' }}>
            <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '8px', color: '#374151' }}>Filter {label}</div>
            <select
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db', marginBottom: '10px', fontSize: '13px' }}
              value={filters[key] || ''}
              onChange={(e) => {
                setFilters(prev => ({ ...prev, [key]: e.target.value }));
                setActiveFilterPopup(null);
              }}
            >
              <option value="">-- All (Clear) --</option>
              {uniqueValues.map((val, idx) => (
                <option key={idx} value={val}>
                  {(key === 'total' || key === 'balance') ? formatCurrency(val) : val}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setFilters(prev => ({ ...prev, [key]: '' })); setActiveFilterPopup(null); }}
              style={{ width: '100%', padding: '6px', backgroundColor: '#fee2e2', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', color: '#dc2626', fontWeight: '600' }}
            >
              Clear Filter
            </button>
          </div>
        )}
      </th>
    );
  }

  function toggleMenu(id, e) {
    e.stopPropagation();
    setOpenMenuId(openMenuId === id ? null : id);
  }

  if (loading) {
    return (
      <div className="page">
        <div className="empty-state">Loading sales...</div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header sales-page-header">
        <h2>Sales</h2>
        {!readOnly && (
          <button type="button" className="btn btn-primary" onClick={onCreateNew}>+ Add Sale</button>
        )}
      </div>

      <div className="filter-bar">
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
      </div>

      <div className="stat-card">
        <p className="stat-label">Total sales</p>
        <p className="stat-value">{formatCurrency(total)}</p>
        <p className="stat-sub">
          Received: {formatCurrency(paid)} &nbsp;|&nbsp; Due: {formatCurrency(due)}
        </p>
      </div>

      <div className="card table-card-plain">
        <div className="table-toolbar">
          <h3>Transactions</h3>
          <div className="table-toolbar-icons">
            <button type="button" className="table-icon-btn" onClick={() => setShowSearch(!showSearch)} title="Search"><SearchIcon /></button>
            <button type="button" className="table-icon-btn xls-icon" title="Export to Excel (CSV)" onClick={handleExportCSV}>XLS</button>
            <button type="button" className="table-icon-btn" title="Print" onClick={() => window.print()}><PrintIcon /></button>
          </div>
        </div>

        {showSearch && (
          <input
            type="text"
            className="table-search-input"
            placeholder="Search name, phone or invoice no..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            autoFocus
          />
        )}

        {filteredInvoices.length === 0 ? (
          <div className="empty-state">No sales yet. Create your first sale or convert a quotation.</div>
        ) : (
          <>
            {/* Phone View: Clean Mobile Cards */}
            <div className="mobile-cards-wrapper" style={{ gap: '10px' }}>
              {filteredInvoices.map(inv => {
                const balance = Number(inv.total || 0) - Number(inv.paidAmount || 0);
                return (
                  <div
                    key={inv.id}
                    onClick={() => (readOnly || inv.cancelled ? onView?.(inv.id) : onEdit?.(inv.id))}
                    style={{
                      background: '#fff',
                      border: '1px solid var(--border)',
                      borderRadius: '10px',
                      padding: '14px',
                      marginBottom: '10px',
                      cursor: 'pointer',
                      opacity: inv.cancelled ? 0.72 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text)' }}>
                          {inv.partyName || 'Walk-in Party'}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          #{inv.invoiceNo} • {inv.date?.split('-').reverse().join('/')}
                        </div>
                        {inv.partyPhone && (
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                            {inv.partyPhone}
                          </div>
                        )}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text)' }}>
                          {formatCurrency(inv.total)}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Bal: {inv.cancelled ? '—' : formatCurrency(balance)}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {inv.cancelled ? (
                          <span className="status-badge" style={{ background: '#e5e7eb', color: '#6b7280' }}>Cancelled</span>
                        ) : (
                          <span className={`status-badge ${
                            inv.paymentStatus === 'Paid' ? 'status-converted' :
                            inv.paymentStatus === 'Partial' ? 'status-partial' : 'status-open'
                          }`}>
                            {inv.paymentStatus}
                          </span>
                        )}
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {inv.paymentType || 'Cash'}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={(e) => { e.stopPropagation(); onView?.(inv.id); }}
                        >
                          {readOnly ? 'View / share' : 'View / print'}
                        </button>
                        {!readOnly && (
                          <>
                            {!inv.cancelled && (
                              <button
                                type="button"
                                className="link-btn"
                                onClick={(e) => { e.stopPropagation(); onEdit?.(inv.id); }}
                              >
                                Edit
                              </button>
                            )}
                            {!inv.cancelled && inv.paymentStatus !== 'Paid' && (
                              <button
                                type="button"
                                className="link-btn"
                                style={{ color: 'var(--success)' }}
                                onClick={(e) => handleMarkPaid(inv.id, e)}
                              >
                                Mark paid
                              </button>
                            )}
                            {inv.cancelled ? (
                              <button type="button" className="link-btn" onClick={(e) => handleRestore(inv.id, e)}>
                                Restore
                              </button>
                            ) : (
                              <button type="button" className="link-btn" onClick={(e) => handleCancel(inv.id, e)}>
                                Cancel
                              </button>
                            )}
                            <button
                              type="button"
                              className="link-btn"
                              style={{ color: 'var(--danger, #EB5757)' }}
                              onClick={(e) => handleDelete(inv.id, e)}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop View: Existing Spreadsheet Table */}
            <div className="desktop-table-wrapper table-scroll">
              <table className="vyapar-table">
                <thead>
                  <tr>
                    {COLUMNS.map(col =>
                      renderFilterHeader(col.label, col.key, col.key === 'total' || col.key === 'balance')
                    )}
                    <th>Payment Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map(inv => {
                    const balance = Number(inv.total || 0) - Number(inv.paidAmount || 0);
                    return (
                      <tr key={inv.id} onClick={() => (readOnly || inv.cancelled ? onView?.(inv.id) : onEdit?.(inv.id))} style={{ cursor: 'pointer', ...(inv.cancelled ? { color: '#9ca3af' } : {}) }}>
                        <td>{inv.date?.split('-').reverse().join('/')}</td>
                        <td>{inv.invoiceNo}</td>
                        <td>{inv.partyName}</td>
                        <td>{inv.partyPhone}</td>
                        <td>Sale</td>
                        <td>{inv.paymentType || 'Cash'}</td>
                        <td className="col-right">{formatCurrency(inv.total)}</td>
                        <td className="col-right">{inv.cancelled ? '—' : formatCurrency(balance)}</td>
                        <td>
                          {inv.cancelled ? (
                            <>
                              <span className="status-badge" style={{ background: '#e5e7eb', color: '#6b7280' }}>Cancelled</span>
                              {inv.cancelReason && <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{inv.cancelReason}</div>}
                            </>
                          ) : (
                            <span className={`status-badge ${
                              inv.paymentStatus === 'Paid' ? 'status-converted' :
                              inv.paymentStatus === 'Partial' ? 'status-partial' : 'status-open'
                            }`}>
                              {inv.paymentStatus}
                            </span>
                          )}
                        </td>
                        <td style={{ position: 'relative', textAlign: 'center' }}>
                          <button
                            type="button"
                            className="icon-btn dots-btn"
                            onClick={(e) => toggleMenu(inv.id, e)}
                          >
                            ⋮
                          </button>

                          {openMenuId === inv.id && (
                            <div className="row-menu" ref={menuRef} onClick={e => e.stopPropagation()}>
                              <button type="button" className="row-menu-item" onClick={(e) => { e.stopPropagation(); setOpenMenuId(null); onView?.(inv.id); }}>
                                {readOnly ? 'View / share' : 'View / print'}
                              </button>
                              {!readOnly && (
                                <>
                                  {!inv.cancelled && (
                                    <button type="button" className="row-menu-item" onClick={(e) => { e.stopPropagation(); setOpenMenuId(null); onEdit?.(inv.id); }}>
                                      Edit
                                    </button>
                                  )}
                                  {!inv.cancelled && inv.paymentStatus !== 'Paid' && (
                                    <button type="button" className="row-menu-item" onClick={(e) => handleMarkPaid(inv.id, e)}>
                                      Mark paid
                                    </button>
                                  )}
                                  {inv.cancelled ? (
                                    <button type="button" className="row-menu-item" onClick={(e) => handleRestore(inv.id, e)}>
                                      Restore (undo cancel)
                                    </button>
                                  ) : (
                                    <button type="button" className="row-menu-item" onClick={(e) => handleCancel(inv.id, e)}>
                                      Cancel sale
                                    </button>
                                  )}
                                  <button type="button" className="row-menu-item row-menu-danger" onClick={(e) => handleDelete(inv.id, e)}>
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}