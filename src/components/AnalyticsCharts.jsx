import React, { useState } from 'react';
import { BarChart3, PieChart, TrendingUp } from 'lucide-react';
import { formatVND } from '../data/store';

export const CHART_PALETTE = ['#0066FF', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#0EA5E9', '#EF4444'];

export function ChartModeToggle({ value, onChange, modes = ['wave', 'bar', 'pie'] }) {
  const labels = {
    wave: { label: 'Sóng', icon: TrendingUp },
    bar: { label: 'Cột', icon: BarChart3 },
    pie: { label: 'Tròn', icon: PieChart },
  };
  return (
    <div style={{ display: 'inline-flex', background: 'var(--bg-subtle)', padding: 3, borderRadius: 'var(--radius-full)', gap: 2 }}>
      {modes.map((m) => {
        const meta = labels[m];
        if (!meta) return null;
        const Icon = meta.icon;
        const active = value === m;
        return (
          <button
            key={m}
            type="button"
            onClick={() => onChange(m)}
            style={{
              border: 'none',
              padding: '5px 10px',
              borderRadius: 'var(--radius-full)',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: active ? 'var(--brand-primary)' : 'transparent',
              color: active ? '#fff' : 'var(--text-secondary)',
              whiteSpace: 'nowrap',
            }}
          >
            <Icon size={12} /> {meta.label}
          </button>
        );
      })}
    </div>
  );
}

export function DonutPieChart({ items = [], centerLabel = 'Tổng', centerValue = 0, formatValue = formatVND }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const total = items.reduce((s, x) => s + Math.max(0, Number(x.value) || 0), 0);
  const R = 58;
  const C = 2 * Math.PI * R;
  let cum = 0;

  const normalized = items.map((it, idx) => {
    const val = Math.max(0, Number(it.value) || 0);
    const pct = total > 0 ? (val / total) * 100 : 0;
    const len = total > 0 ? (val / total) * C : 0;
    const offset = cum;
    cum += len;
    return {
      ...it,
      val,
      pct: Math.round(pct * 10) / 10,
      len,
      offset,
      color: it.color || CHART_PALETTE[idx % CHART_PALETTE.length],
    };
  });

  const activeItem = hoverIdx !== null ? normalized[hoverIdx] : null;

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: 164, height: 164, flexShrink: 0 }}>
        <svg viewBox="0 0 160 160" width="164" height="164">
          <circle cx="80" cy="80" r={R} fill="none" stroke="#E2E8F0" strokeWidth="22" />
          {total > 0 &&
            normalized.map((seg, idx) => {
              if (seg.len <= 0) return null;
              const isH = hoverIdx === idx;
              return (
                <circle
                  key={seg.label || idx}
                  cx="80"
                  cy="80"
                  r={R}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isH ? 26 : 22}
                  strokeDasharray={`${Math.max(0, seg.len - 1.5)} ${C}`}
                  strokeDashoffset={-seg.offset}
                  transform="rotate(-90 80 80)"
                  style={{ cursor: 'pointer', transition: 'stroke-width 0.15s ease, opacity 0.15s ease', opacity: hoverIdx !== null && !isH ? 0.55 : 1 }}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                  onClick={() => setHoverIdx(isH ? null : idx)}
                />
              );
            })}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            padding: 18,
            textAlign: 'center',
          }}
        >
          <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', maxWidth: 88, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {activeItem ? activeItem.label : centerLabel}
          </span>
          <strong className="tabular-nums" style={{ fontSize: 13.5, fontWeight: 800, color: activeItem ? activeItem.color : 'var(--text-primary)', marginTop: 2 }}>
            {activeItem ? `${activeItem.pct}%` : formatValue(centerValue || total)}
          </strong>
        </div>
      </div>

      <div style={{ flex: '1 1 200px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {normalized.map((seg, idx) => (
          <div
            key={seg.label || idx}
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '5px 8px',
              borderRadius: 8,
              background: hoverIdx === idx ? 'var(--bg-canvas)' : 'transparent',
              cursor: 'pointer',
              fontSize: 13,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: seg.color, flexShrink: 0 }} />
              <span style={{ fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {seg.label}
              </span>
            </span>
            <span className="tabular-nums" style={{ color: 'var(--text-secondary)', fontWeight: 700, whiteSpace: 'nowrap' }}>
              {formatValue(seg.val)} <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({seg.pct}%)</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HorizontalComparisonChart({ items = [], formatValue = formatVND }) {
  const maxVal = Math.max(1, ...items.map((i) => Math.max(0, Number(i.value) || 0)));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {items.map((row, idx) => {
        const val = Math.max(0, Number(row.value) || 0);
        const pct = Math.round((val / maxVal) * 100);
        const col = row.color || CHART_PALETTE[idx % CHART_PALETTE.length];
        return (
          <div key={row.label || idx}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4, gap: 8 }}>
              <span style={{ fontWeight: 600 }}>{row.label}</span>
              <span className="tabular-nums" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{formatValue(val)}</span>
            </div>
            <div style={{ height: 9, borderRadius: 99, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
              <div style={{ width: `${pct}%`, height: '100%', background: col, borderRadius: 99 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TimeSeriesCompareChart({
  days = [],
  mode = 'bar',
  primaryLabel = 'Kỳ hiện tại',
  secondaryLabel = 'Kỳ trước',
  primaryColor = '#0066FF',
  secondaryColor = '#93C5FD',
  showSecondary = true,
}) {
  const [activeIdx, setActiveIdx] = useState(days.length > 0 ? days.length - 1 : 0);
  const safeIdx = Math.min(activeIdx, Math.max(0, days.length - 1));
  const activeDay = days[safeIdx] || { label: '', primary: 0, secondary: 0 };

  if (mode === 'pie') {
    const sumPri = days.reduce((s, d) => s + (Number(d.primary) || 0), 0);
    const sumSec = days.reduce((s, d) => s + (Number(d.secondary) || 0), 0);
    const pieItems = [
      { label: primaryLabel, value: sumPri, color: primaryColor },
      ...(showSecondary ? [{ label: secondaryLabel, value: sumSec, color: secondaryColor }] : []),
    ];
    return <DonutPieChart items={pieItems} centerLabel="Tổng 2 nhóm" centerValue={sumPri + (showSecondary ? sumSec : 0)} />;
  }

  const maxVal = Math.max(100000, ...days.map((d) => Math.max(d.primary || 0, showSecondary ? d.secondary || 0 : 0)));

  if (mode === 'bar') {
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, padding: '6px 10px', borderRadius: 8, background: 'var(--bg-canvas)', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <strong style={{ color: 'var(--text-primary)' }}>Ngày {activeDay.label}:</strong>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <span className="tabular-nums" style={{ color: primaryColor, fontWeight: 700 }}>
              ● {primaryLabel}: {formatVND(activeDay.primary || 0)}
            </span>
            {showSecondary && (
              <span className="tabular-nums" style={{ color: secondaryColor === '#93C5FD' ? '#2563EB' : secondaryColor, fontWeight: 600 }}>
                ● {secondaryLabel}: {formatVND(activeDay.secondary || 0)}
              </span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 144, paddingTop: 10, overflowX: 'auto' }}>
          {days.map((d, i) => {
            const h1 = d.primary > 0 ? Math.max(6, Math.round((d.primary / maxVal) * 102)) : 4;
            const h2 = d.secondary > 0 ? Math.max(6, Math.round((d.secondary / maxVal) * 102)) : 4;
            const isSel = i === safeIdx;
            return (
              <div
                key={d.label}
                onMouseEnter={() => setActiveIdx(i)}
                onClick={() => setActiveIdx(i)}
                style={{
                  flex: '1 0 38px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 5,
                  cursor: 'pointer',
                  padding: '4px 2px',
                  borderRadius: 8,
                  background: isSel ? 'var(--bg-canvas)' : 'transparent',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 106 }}>
                  <div
                    title={`${d.label} • ${primaryLabel}: ${formatVND(d.primary)}`}
                    style={{ width: showSecondary ? 10 : 14, height: h1, borderRadius: '4px 4px 1px 1px', background: d.primary > 0 ? primaryColor : 'var(--bg-subtle)' }}
                  />
                  {showSecondary && (
                    <div
                      title={`${d.label} • ${secondaryLabel}: ${formatVND(d.secondary)}`}
                      style={{ width: 10, height: h2, borderRadius: '4px 4px 1px 1px', background: d.secondary > 0 ? secondaryColor : 'var(--bg-subtle)' }}
                    />
                  )}
                </div>
                <span style={{ fontSize: 10.5, fontWeight: isSel ? 700 : 500, color: isSel ? primaryColor : 'var(--text-muted)' }}>
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Smooth Wave / Line chart with dashed secondary curve
  const W = 580;
  const H = 152;
  const padX = 24;
  const padTop = 16;
  const padBot = 24;
  const plotH = H - padTop - padBot;
  const stepX = days.length > 1 ? (W - padX * 2) / (days.length - 1) : 1;
  const toPts = (key) =>
    days.map((d, i) => ({
      x: padX + i * stepX,
      y: padTop + plotH - ((Number(d[key]) || 0) / maxVal) * plotH,
    }));
  const buildWave = (pts) => {
    if (!pts.length) return '';
    let path = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      path += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return path;
  };
  const pPts = toPts('primary');
  const sPts = toPts('secondary');
  const pLine = buildWave(pPts);
  const sLine = buildWave(sPts);
  const baseY = padTop + plotH;
  const pArea = pPts.length ? `${pLine} L ${pPts[pPts.length - 1].x} ${baseY} L ${pPts[0].x} ${baseY} Z` : '';

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, padding: '6px 10px', borderRadius: 8, background: 'var(--bg-canvas)', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
        <strong style={{ color: 'var(--text-primary)' }}>Ngày {activeDay.label}:</strong>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          <span className="tabular-nums" style={{ color: primaryColor, fontWeight: 700 }}>
            ─── {primaryLabel}: {formatVND(activeDay.primary || 0)}
          </span>
          {showSecondary && (
            <span className="tabular-nums" style={{ color: secondaryColor === '#93C5FD' ? '#2563EB' : secondaryColor, fontWeight: 600 }}>
              - - - {secondaryLabel}: {formatVND(activeDay.secondary || 0)}
            </span>
          )}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <linearGradient id="tsPrimaryGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={primaryColor} stopOpacity="0.24" />
            <stop offset="100%" stopColor={primaryColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((r, i) => (
          <line key={i} x1={padX} x2={W - padX} y1={padTop + plotH * r} y2={padTop + plotH * r} stroke="#E2E8F0" strokeDasharray="4 4" strokeWidth="1" />
        ))}
        {pArea && <path d={pArea} fill="url(#tsPrimaryGrad)" />}
        {showSecondary && sLine && (
          <path d={sLine} fill="none" stroke={secondaryColor} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="5 4" />
        )}
        {pLine && <path d={pLine} fill="none" stroke={primaryColor} strokeWidth="2.8" strokeLinecap="round" />}
        {days.map((d, i) => {
          const isSel = i === safeIdx;
          const showLabel = days.length <= 10 || i % 2 === 0 || i === days.length - 1;
          return (
            <g key={d.label} style={{ cursor: 'pointer' }} onMouseEnter={() => setActiveIdx(i)} onClick={() => setActiveIdx(i)}>
              <rect x={pPts[i].x - stepX / 2} y={0} width={stepX} height={H} fill="transparent" />
              {isSel && <line x1={pPts[i].x} x2={pPts[i].x} y1={padTop} y2={baseY} stroke={primaryColor} strokeWidth="1.2" strokeDasharray="3 3" />}
              <circle cx={pPts[i].x} cy={pPts[i].y} r={isSel ? 5.2 : 3} fill={primaryColor} stroke="#fff" strokeWidth="1.8" />
              {showSecondary && (
                <circle cx={sPts[i].x} cy={sPts[i].y} r={isSel ? 4.5 : 2.5} fill={secondaryColor} stroke="#fff" strokeWidth="1.5" />
              )}
              {showLabel && (
                <text x={pPts[i].x} y={H - 5} textAnchor="middle" fontSize="11" fontWeight={isSel ? '700' : '500'} fill={isSel ? primaryColor : '#64748B'}>
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
