import { useState, useId, useRef } from 'react';

const WIDTH = 900;
const HEIGHT = 280;
const PAD = { top: 24, right: 24, bottom: 32, left: 56 };

const SERIES = {
  billed: { name: 'Billed', color: 'var(--primary, #3b82f6)', key: 'value' },
  received: { name: 'Received', color: 'var(--success, #16a34a)', key: 'received' },
};

const MODES = [
  { key: 'both', label: 'Both' },
  { key: 'billed', label: 'Sales' },
  { key: 'received', label: 'Received' },
];

function niceMax(v) {
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / exp;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nf * exp;
}

function compact(n) {
  const trim = (x) => String(parseFloat(x.toFixed(1)));
  if (n >= 1e7) return `₹${trim(n / 1e7)}Cr`;
  if (n >= 1e5) return `₹${trim(n / 1e5)}L`;
  if (n >= 1e3) return `₹${trim(n / 1e3)}K`;
  return `₹${Math.round(n)}`;
}

function money(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

// Smooth curve that never overshoots below the baseline
function smoothPath(pts) {
  if (pts.length === 0) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const mx = (p0.x + p1.x) / 2;
    d += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export default function SalesLineChart({ points = [], labelPrefix = '₹' }) {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef(null);
  const [mode, setMode] = useState('both');
  const [hoverIdx, setHoverIdx] = useState(null);

  const visible = mode === 'both' ? ['billed', 'received'] : [mode];

  const maxRaw = Math.max(
    1,
    ...points.flatMap((p) => visible.map((s) => Number(p[SERIES[s].key] || 0)))
  );
  const maxVal = niceMax(maxRaw);
  const yTicks = 4;

  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const baseY = PAD.top + innerH;
  const stepX = points.length > 1 ? innerW / (points.length - 1) : 0;

  const xAt = (i) => (points.length > 1 ? PAD.left + i * stepX : PAD.left + innerW / 2);
  const yAt = (v) => PAD.top + innerH - (v / maxVal) * innerH;

  const build = (s) => {
    const k = SERIES[s].key;
    const coords = points.map((p, i) => ({ x: xAt(i), y: yAt(Number(p[k] || 0)) }));
    const line = smoothPath(coords);
    const area = coords.length
      ? `${line} L ${coords[coords.length - 1].x} ${baseY} L ${coords[0].x} ${baseY} Z`
      : '';
    return { coords, line, area };
  };

  const activeIdx = hoverIdx !== null ? hoverIdx : points.length - 1;
  const activePoint = points[activeIdx];

  // Spotlight: jab cursor kisi date pe ho, sirf wahi hissa bright rahega
  const spot = hoverIdx !== null;
  const spotX = spot ? xAt(hoverIdx) : 0;
  const spotHalf = Math.max(stepX, 48) * 0.9;

  const renderSeries = (animated) =>
    visible.map((s) => {
      const { line, area } = build(s);
      return (
        <g key={s}>
          {area && (
            <path className={animated ? `${uid}-area` : undefined} d={area} fill={`url(#${uid}-${s})`} />
          )}
          {line && (
            <path
              className={animated ? `${uid}-line` : undefined}
              d={line}
              pathLength="1"
              fill="none"
              stroke={SERIES[s].color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>
      );
    });

  const handleMove = (e) => {
    if (!svgRef.current || points.length === 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * WIDTH;
    const idx = stepX
      ? Math.round((x - PAD.left) / stepX)
      : 0;
    setHoverIdx(Math.min(points.length - 1, Math.max(0, idx)));
  };

  const animKey = `${mode}-${points.length}-${points[0]?.label}-${points[points.length - 1]?.label}`;
  const labelEvery = Math.ceil(points.length / 8) || 1;

  // tooltip geometry
  const tipW = 158;
  const tipH = 28 + visible.length * 18;
  const tipX = activePoint
    ? Math.min(Math.max(xAt(activeIdx) - tipW / 2, PAD.left), WIDTH - PAD.right - tipW)
    : 0;
  const tipTop = Math.max(
    4,
    Math.min(
      ...visible.map((s) => yAt(Number(activePoint?.[SERIES[s].key] || 0)))
    ) - tipH - 12
  );

  return (
    <div style={{ width: '100%' }}>
      <style>{`
        @keyframes ${uid}-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
        @keyframes ${uid}-fade { from { opacity: 0; } to { opacity: 1; } }
        .${uid}-line { stroke-dasharray: 1; stroke-dashoffset: 1; animation: ${uid}-draw 1.1s cubic-bezier(.4,0,.2,1) forwards; }
        .${uid}-area { opacity: 0; animation: ${uid}-fade .9s ease .5s forwards; }
        @media (prefers-reduced-motion: reduce) {
          .${uid}-line { animation: none; stroke-dashoffset: 0; }
          .${uid}-area { animation: none; opacity: 1; }
        }
      `}</style>

      {/* Toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, margin: '12px 0 4px' }}>
        <div style={{ display: 'flex', gap: 14, fontSize: 12, color: 'var(--text-muted, #888)' }}>
          {visible.map((s) => (
            <span key={s} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: SERIES[s].color }} />
              {SERIES[s].name}
            </span>
          ))}
        </div>
        <div
          role="tablist"
          style={{
            display: 'inline-flex', padding: 3, gap: 2, borderRadius: 8,
            border: '1px solid var(--border)', background: 'var(--bg, transparent)',
          }}
        >
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              role="tab"
              aria-selected={mode === m.key}
              onClick={() => setMode(m.key)}
              style={{
                border: 'none', cursor: 'pointer', fontSize: 12.5, padding: '5px 12px',
                borderRadius: 6, fontWeight: mode === m.key ? 600 : 400,
                background: mode === m.key ? 'var(--primary, #3b82f6)' : 'transparent',
                color: mode === m.key ? '#fff' : 'var(--text-muted, #888)',
                transition: 'background .15s, color .15s',
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          style={{ width: '100%', height: 'auto', minWidth: 500, touchAction: 'pan-y' }}
          onPointerMove={handleMove}
          onPointerLeave={() => setHoverIdx(null)}
        >
          <defs>
            {Object.entries(SERIES).map(([s, cfg]) => (
              <linearGradient key={s} id={`${uid}-${s}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={cfg.color} stopOpacity="0.28" />
                <stop offset="100%" stopColor={cfg.color} stopOpacity="0" />
              </linearGradient>
            ))}
            <filter id={`${uid}-blur`} x="-5%" y="-5%" width="110%" height="110%">
              <feGaussianBlur stdDeviation="1.6" />
            </filter>
            <linearGradient
              id={`${uid}-fade`}
              gradientUnits="userSpaceOnUse"
              x1={spotX - spotHalf}
              x2={spotX + spotHalf}
              y1="0"
              y2="0"
            >
              <stop offset="0" stopColor="#000" />
              <stop offset="0.3" stopColor="#fff" />
              <stop offset="0.7" stopColor="#fff" />
              <stop offset="1" stopColor="#000" />
            </linearGradient>
            <mask id={`${uid}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width={WIDTH} height={HEIGHT}>
              <rect x={spotX - spotHalf} y="0" width={spotHalf * 2} height={HEIGHT} fill={`url(#${uid}-fade)`} />
            </mask>
          </defs>

          {/* Highlight column */}
          {spot && (
            <rect
              x={spotX - spotHalf * 0.5}
              y={PAD.top}
              width={spotHalf}
              height={innerH}
              rx="8"
              fill="var(--primary, #3b82f6)"
              opacity="0.07"
              pointerEvents="none"
            />
          )}

          {/* Grid + Y labels */}
          {Array.from({ length: yTicks + 1 }).map((_, i) => {
            const y = PAD.top + (innerH / yTicks) * i;
            const val = maxVal - (maxVal / yTicks) * i;
            return (
              <g key={i}>
                <line
                  x1={PAD.left} x2={WIDTH - PAD.right} y1={y} y2={y}
                  stroke="var(--border)" strokeWidth="1"
                  strokeDasharray={i === yTicks ? '0' : '2 4'}
                />
                <text x={PAD.left - 10} y={y + 3.5} fontSize="10" textAnchor="end" fill="var(--text-muted, #888)">
                  {compact(val)}
                </text>
              </g>
            );
          })}

          {/* Series (re-keyed so animation replays on period/mode change) */}
          {/* Layer 1: poora chart (hover pe halka + blur) */}
          <g
            key={animKey}
            filter={spot ? `url(#${uid}-blur)` : undefined}
            style={{ opacity: spot ? 0.28 : 1, transition: 'opacity .2s ease' }}
          >
            {renderSeries(true)}
          </g>

          {/* Layer 2: sirf cursor wali date ke aaspaas bright */}
          {spot && (
            <g mask={`url(#${uid}-mask)`} pointerEvents="none">
              {renderSeries(false)}
            </g>
          )}

          {/* X labels */}
          {points.map((p, i) =>
            i % labelEvery === 0 ? (
              <text
                key={i}
                x={xAt(i)}
                y={HEIGHT - 8}
                fontSize="10"
                textAnchor="middle"
                fill="var(--text-muted, #888)"
                opacity={spot && Math.abs(i - hoverIdx) > 1 ? 0.4 : 1}
              >
                {p.label}
              </text>
            ) : null
          )}

          {/* Hover marker + tooltip */}
          {activePoint && (
            <g pointerEvents="none">
              <line
                x1={xAt(activeIdx)} x2={xAt(activeIdx)} y1={PAD.top} y2={baseY}
                stroke="var(--text-muted, #888)" strokeWidth="1" strokeDasharray="3 3" opacity="0.5"
              />
              {visible.map((s) => {
                const cy = yAt(Number(activePoint[SERIES[s].key] || 0));
                return (
                  <g key={s}>
                    <circle cx={xAt(activeIdx)} cy={cy} r="8" fill={SERIES[s].color} opacity="0.18" />
                    <circle cx={xAt(activeIdx)} cy={cy} r="4.5" fill="var(--card-bg, #fff)" stroke={SERIES[s].color} strokeWidth="2.5" />
                  </g>
                );
              })}

              <g transform={`translate(${tipX}, ${tipTop})`}>
                <rect width={tipW} height={tipH} rx="8" fill="#111827" opacity="0.94" />
                <text x="12" y="19" fontSize="11" fontWeight="600" fill="#fff">{activePoint.label}</text>
                {visible.map((s, i) => (
                  <g key={s} transform={`translate(12, ${36 + i * 18})`}>
                    <circle cx="3" cy="-3.5" r="3" fill={SERIES[s].color === 'var(--primary, #3b82f6)' ? '#60a5fa' : '#4ade80'} />
                    <text x="12" y="0" fontSize="11" fill="#d1d5db">{SERIES[s].name}</text>
                    <text x={tipW - 24} y="0" fontSize="11" fontWeight="600" fill="#fff" textAnchor="end">
                      {labelPrefix}{Number(activePoint[SERIES[s].key] || 0).toLocaleString('en-IN')}
                    </text>
                  </g>
                ))}
              </g>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}