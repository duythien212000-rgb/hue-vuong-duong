import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Copy,
  MessageSquare,
  MessageSquareText,
  Package,
  QrCode,
  Settings,
  ShoppingCart,
  Sparkles,
  TrendingDown,
  Truck,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  VIETQR_BANKS,
  formatDateTime,
  formatVND,
  isSameDay,
  isWithinDays,
} from '../data/store';

export default function OverviewTab({
  settings,
  transfers,
  expenses,
  supplies,
  shipments = [],
  onNavigate,
  onOpenQuickTransfer,
  onOpenQuickExpense,
  onOpenShopQR,
  onCopy,
  hideCost = false,
}) {
  const [period, setPeriod] = useState('today');
  const [customDate, setCustomDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [activeDayIdx, setActiveDayIdx] = useState(6);
  const [chartType, setChartType] = useState('wave'); // 'wave' | 'bar'

  const filterByPeriod = (iso) => {
    if (period === 'today') return isSameDay(iso);
    if (period === 'week') return isWithinDays(iso, 7);
    if (period === 'month') return isWithinDays(iso, 30);
    if (period === 'custom' && customDate) return isSameDay(iso, new Date(`${customDate}T12:00:00`));
    return true;
  };

  const stats = useMemo(() => {
    const filteredTr = transfers.filter((i) => filterByPeriod(i.createdAt));
    const filteredExp = expenses.filter((e) => filterByPeriod(e.createdAt));
    const positiveTr = filteredTr.filter((i) => (Number(i.amount) || 0) > 0);
    const bankTotal = filteredTr.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
    const expenseTotal = filteredExp.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const lowStockCount = supplies.filter((s) => s.stock <= s.minStock).length;
    const stockValue = supplies.reduce((sum, s) => sum + (Number(s.stock) || 0) * (Number(s.importPrice) || 0), 0);
    const avgOrderValue = positiveTr.length > 0 ? Math.round(bankTotal / positiveTr.length) : 0;
    const netProfit = bankTotal - expenseTotal;

    return {
      bankTotal,
      transferCount: filteredTr.length,
      positiveCount: positiveTr.length,
      avgOrderValue,
      expenseTotal,
      expenseCount: filteredExp.length,
      lowStockCount,
      stockValue,
      netProfit,
    };
  }, [transfers, expenses, supplies, period, customDate]);

  const shipmentQueues = useMemo(() => {
    const countOf = (st) => shipments.filter((s) => (s.status || 'pending') === st).length;
    return [
      { id: 'pending', label: 'Chờ lấy hàng', count: countOf('pending'), color: '#92400E', bg: '#FEF3C7' },
      { id: 'shipping', label: 'Đang giao hàng', count: countOf('shipping'), color: '#0369A1', bg: '#E0F2FE' },
      { id: 'wait_to_confirm', label: 'Chờ xác nhận hoàn', count: countOf('wait_to_confirm'), color: '#B91C1C', bg: '#FEE2E2' },
      { id: 'delivered', label: 'Đã giao thành công', count: countOf('delivered'), color: '#166534', bg: '#DCFCE7' },
    ];
  }, [shipments]);

  const chartDays = useMemo(() => {
    const days = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const dayIncome = transfers
        .filter((i) => isSameDay(i.createdAt, d))
        .reduce((s, i) => s + (Number(i.amount) || 0), 0);
      const dayExpense = expenses
        .filter((e) => isSameDay(e.createdAt, d))
        .reduce((s, e) => s + (Number(e.amount) || 0), 0);
      days.push({
        label: offset === 0 ? 'Nay' : d.toLocaleDateString('vi-VN', { weekday: 'short' }),
        income: dayIncome,
        expense: dayExpense,
      });
    }
    const maxVal = Math.max(100000, ...days.map((x) => Math.max(x.income, x.expense)));
    return { days, maxVal };
  }, [transfers, expenses]);

  const bankInfo = VIETQR_BANKS.find((b) => b.id === settings.bankId);
  const recentTransfers = transfers.slice(0, 4);

  const topAnalytics = useMemo(() => {
    const byService = new Map();
    const bySlot = { 'Sáng (6–12h)': 0, 'Chiều (12–18h)': 0, 'Tối (18–24h)': 0 };
    for (const t of transfers) {
      const name = (t.serviceName || 'Đơn hàng tại quầy').trim();
      const prev = byService.get(name) || { name, count: 0, amount: 0 };
      prev.count += 1;
      prev.amount += Number(t.amount) || 0;
      byService.set(name, prev);
      const hr = new Date(t.createdAt || Date.now()).getHours();
      if (hr < 12) bySlot['Sáng (6–12h)'] += 1;
      else if (hr < 18) bySlot['Chiều (12–18h)'] += 1;
      else bySlot['Tối (18–24h)'] += 1;
    }
    return {
      topServices: Array.from(byService.values()).sort((a, b) => b.amount - a.amount).slice(0, 4),
      slots: Object.entries(bySlot),
    };
  }, [transfers]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Tổng quan {settings.shopName}</h2>
          <p className="page-subtitle" style={{ fontStyle: 'italic', color: 'var(--brand-accent)' }}>
            {settings.slogan}
          </p>
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: 16, alignItems: 'center' }}>
        {[
          { id: 'today', label: 'Hôm nay' },
          { id: 'week', label: '7 ngày qua' },
          { id: 'month', label: '30 ngày qua' },
          { id: 'all', label: 'Tất cả' },
          { id: 'custom', label: 'Chọn ngày' },
        ].map((p) => (
          <button
            key={p.id}
            className={`chip ${period === p.id ? 'active' : ''}`}
            onClick={() => setPeriod(p.id)}
          >
            {p.label}
          </button>
        ))}
        {period === 'custom' && (
          <input
            type="date"
            className="form-input"
            style={{ width: 'auto', padding: '5px 10px', fontSize: 13 }}
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
          />
        )}
      </div>

      {/* Quick Visual Action Grid (Easy recognition for shop owners) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: 10,
          marginBottom: 16,
        }}
      >
        {[
          { id: 'pos', label: 'Bán hàng (POS)', icon: ShoppingCart, color: '#16A34A', bg: '#DCFCE7' },
          { id: 'omnichannel', label: 'Chat đa kênh', icon: MessageSquare, color: '#2563EB', bg: '#DBEAFE' },
          { id: 'shipping', label: 'Vận chuyển COD', icon: Truck, color: '#EA580C', bg: '#FFEDD5' },
          { id: 'supplies', label: 'Kho & Giá nhập', icon: Package, color: '#7C3AED', bg: '#EDE9FE' },
          { id: 'bank-sync', label: 'Đọc tin CK', icon: MessageSquareText, color: '#0D9488', bg: '#CCFBF1' },
          { id: 'settings', label: 'Cấu hình shop', icon: Settings, color: '#475569', bg: '#F1F5F9' },
        ].map((qa) => {
          const Icon = qa.icon;
          return (
            <button
              key={qa.id}
              type="button"
              onClick={() => onNavigate?.(qa.id)}
              className="card"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: qa.bg,
                  color: qa.color,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={17} />
              </span>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>{qa.label}</span>
            </button>
          );
        })}
      </div>

      {/* 4 Sapo-class Business KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div className="card-hero">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: 0.92, fontSize: 12.5 }}>
            <span>Doanh thu thuần (CK &amp; Tiền)</span>
            <span style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(255,255,255,0.18)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={17} />
            </span>
          </div>
          <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 700, marginTop: 8 }}>
            {formatVND(stats.bankTotal)}
          </div>
          <div style={{ fontSize: 12, opacity: 0.85, marginTop: 6 }}>
            {stats.positiveCount} đơn • TB {formatVND(stats.avgOrderValue)}/đơn
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: 12.5 }}>
            <span>{hideCost ? 'Tổng đơn hàng' : 'Lợi nhuận tạm tính'}</span>
            <span style={{ width: 32, height: 32, borderRadius: 10, background: '#DCFCE7', color: '#16A34A', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={17} />
            </span>
          </div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, marginTop: 8, color: stats.netProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {hideCost ? `${stats.positiveCount} đơn` : formatVND(stats.netProfit)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
            {hideCost ? `TB ${formatVND(stats.avgOrderValue)}/đơn` : 'Doanh thu trừ chi phí kỳ lọc'}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: 12.5 }}>
            <span>Chi phí nhập hàng &amp; Quỹ</span>
            <span style={{ width: 32, height: 32, borderRadius: 10, background: '#FEE2E2', color: 'var(--danger)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingDown size={17} />
            </span>
          </div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, marginTop: 8, color: 'var(--danger)' }}>
            {formatVND(stats.expenseTotal)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
            {stats.expenseCount} khoản chi nhập hàng
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-secondary)', fontSize: 12.5 }}>
            <span>Tồn kho &amp; Giá trị kho</span>
            <span style={{ width: 32, height: 32, borderRadius: 10, background: '#EDE9FE', color: '#7C3AED', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={17} />
            </span>
          </div>
          <div
            className="tabular-nums"
            style={{
              fontSize: 22,
              fontWeight: 700,
              marginTop: 8,
              color: stats.lowStockCount > 0 ? 'var(--warning)' : 'var(--success)',
            }}
          >
            {stats.lowStockCount > 0 ? `${stats.lowStockCount} món sắp hết` : `${supplies.length} mã đủ hàng`}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
            {hideCost ? `Đang theo dõi ${supplies.length} sản phẩm` : `Giá trị vốn tồn: ${formatVND(stats.stockValue)}`}
          </div>
        </div>
      </div>

      {/* Pending Fulfillment Queues (Sapo-style "Đơn hàng cần xử lý") */}
      <div className="card" style={{ marginBottom: 16, padding: '12px 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 6 }}>
          <strong style={{ fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Truck size={15} color="var(--brand-primary)" /> Đơn hàng &amp; Vận đơn cần xử lý
          </strong>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate?.('shipping')}>
            Mở quản lý vận đơn →
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
          {shipmentQueues.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => onNavigate?.('shipping')}
              style={{
                padding: '8px 12px',
                borderRadius: 10,
                border: '1px solid var(--border-hairline)',
                background: q.bg,
                color: q.color,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: 12.5,
              }}
            >
              <span>{q.label}</span>
              <span className="tabular-nums" style={{ fontSize: 16 }}>{q.count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="two-col-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>Dòng tiền 7 ngày gần nhất</h3>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Xanh: Doanh thu vào • Đỏ: Chi nhập &amp; vận hành</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'inline-flex', background: 'var(--bg-subtle)', padding: 3, borderRadius: 'var(--radius-full)' }}>
                  <button
                    type="button"
                    onClick={() => setChartType('wave')}
                    style={{
                      border: 'none',
                      padding: '5px 12px',
                      borderRadius: 'var(--radius-full)',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: chartType === 'wave' ? 'var(--brand-primary)' : 'transparent',
                      color: chartType === 'wave' ? '#fff' : 'var(--text-secondary)',
                    }}
                  >
                    Sóng
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartType('bar')}
                    style={{
                      border: 'none',
                      padding: '5px 12px',
                      borderRadius: 'var(--radius-full)',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: chartType === 'bar' ? 'var(--brand-primary)' : 'transparent',
                      color: chartType === 'bar' ? '#fff' : 'var(--text-secondary)',
                    }}
                  >
                    Cột
                  </button>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('pos')}>
                  <Sparkles size={15} /> Tạo đơn mới
                </button>
              </div>
            </div>

            {/* Interactive Wave / Smooth Area Chart */}
            {(() => {
              const W = 560;
              const H = 148;
              const padX = 28;
              const padTop = 18;
              const padBot = 24;
              const plotH = H - padTop - padBot;
              const stepX = (W - padX * 2) / 6;

              const toPoints = (key) =>
                chartDays.days.map((d, i) => ({
                  x: padX + i * stepX,
                  y: padTop + plotH - (d[key] / chartDays.maxVal) * plotH,
                }));

              const buildWavePath = (pts) => {
                if (!pts.length) return '';
                let d = `M ${pts[0].x} ${pts[0].y}`;
                for (let i = 0; i < pts.length - 1; i++) {
                  const p0 = pts[i];
                  const p1 = pts[i + 1];
                  const cx = (p0.x + p1.x) / 2;
                  d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
                }
                return d;
              };

              const incPts = toPoints('income');
              const expPts = toPoints('expense');
              const incLine = buildWavePath(incPts);
              const expLine = buildWavePath(expPts);
              const baseY = padTop + plotH;
              const incArea = `${incLine} L ${incPts[6].x} ${baseY} L ${incPts[0].x} ${baseY} Z`;
              const expArea = `${expLine} L ${expPts[6].x} ${baseY} L ${expPts[0].x} ${baseY} Z`;
              const selectedDay = chartDays.days[activeDayIdx] || chartDays.days[6];

              return (
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-canvas)',
                      marginBottom: 10,
                      fontSize: 12.5,
                    }}
                  >
                    <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                      {selectedDay.label}:
                    </span>
                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                      <span className="tabular-nums" style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>
                        Thu CK: {formatVND(selectedDay.income)}
                      </span>
                      <span className="tabular-nums" style={{ color: 'var(--danger)', fontWeight: 700 }}>
                        Chi: {formatVND(selectedDay.expense)}
                      </span>
                    </div>
                  </div>

                  {chartType === 'bar' ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, alignItems: 'end', height: 148, paddingTop: 14 }}>
                      {chartDays.days.map((d, idx) => {
                        const incH = Math.max(4, Math.round((d.income / chartDays.maxVal) * 106));
                        const expH = Math.max(4, Math.round((d.expense / chartDays.maxVal) * 106));
                        const isSel = idx === activeDayIdx;
                        return (
                          <div
                            key={idx}
                            onMouseEnter={() => setActiveDayIdx(idx)}
                            onClick={() => setActiveDayIdx(idx)}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: 6,
                              cursor: 'pointer',
                              padding: '4px 0',
                              borderRadius: 8,
                              background: isSel ? 'var(--bg-canvas)' : 'transparent',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 110 }}>
                              <div
                                title={`Thu CK: ${formatVND(d.income)}`}
                                style={{
                                  width: 11,
                                  height: d.income > 0 ? incH : 4,
                                  borderRadius: '5px 5px 2px 2px',
                                  background: d.income > 0 ? 'var(--brand-primary)' : 'var(--bg-subtle)',
                                }}
                              />
                              <div
                                title={`Chi: ${formatVND(d.expense)}`}
                                style={{
                                  width: 11,
                                  height: d.expense > 0 ? expH : 4,
                                  borderRadius: '5px 5px 2px 2px',
                                  background: d.expense > 0 ? 'var(--danger)' : 'var(--bg-subtle)',
                                  opacity: d.expense > 0 ? 0.85 : 1,
                                }}
                              />
                            </div>
                            <span style={{ fontSize: 11.5, color: isSel ? 'var(--brand-primary)' : 'var(--text-secondary)', fontWeight: isSel ? 700 : 500 }}>
                              {d.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <svg
                      viewBox={`0 0 ${W} ${H}`}
                      style={{ width: '100%', maxWidth: '100%', height: 'auto', display: 'block' }}
                    >
                      <defs>
                        <linearGradient id="waveIncGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0066FF" stopOpacity="0.22" />
                          <stop offset="100%" stopColor="#0066FF" stopOpacity="0.01" />
                        </linearGradient>
                        <linearGradient id="waveExpGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#EF4444" stopOpacity="0.16" />
                          <stop offset="100%" stopColor="#EF4444" stopOpacity="0.01" />
                        </linearGradient>
                      </defs>

                      {[0.25, 0.5, 0.75, 1].map((ratio, idx) => (
                        <line
                          key={idx}
                          x1={padX}
                          x2={W - padX}
                          y1={padTop + plotH * ratio}
                          y2={padTop + plotH * ratio}
                          stroke="#E2E8F0"
                          strokeDasharray="4 4"
                          strokeWidth="1"
                        />
                      ))}

                      <path d={incArea} fill="url(#waveIncGrad)" />
                      <path d={expArea} fill="url(#waveExpGrad)" />

                      <path
                        d={incLine}
                        fill="none"
                        stroke="#0066FF"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                      <path
                        d={expLine}
                        fill="none"
                        stroke="#EF4444"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeDasharray="5 4"
                      />

                      {chartDays.days.map((d, i) => {
                        const isSel = i === activeDayIdx;
                        return (
                          <g
                            key={i}
                            style={{ cursor: 'pointer' }}
                            onMouseEnter={() => setActiveDayIdx(i)}
                            onClick={() => setActiveDayIdx(i)}
                          >
                            <rect
                              x={incPts[i].x - stepX / 2}
                              y={0}
                              width={stepX}
                              height={H}
                              fill="transparent"
                            />
                            {isSel && (
                              <line
                                x1={incPts[i].x}
                                x2={incPts[i].x}
                                y1={padTop}
                                y2={baseY}
                                stroke="#0066FF"
                                strokeWidth="1.2"
                                strokeDasharray="3 3"
                              />
                            )}
                            <circle
                              cx={incPts[i].x}
                              cy={incPts[i].y}
                              r={isSel ? 5.5 : 3.5}
                              fill="#0066FF"
                              stroke="#FFFFFF"
                              strokeWidth="2"
                            />
                            <circle
                              cx={expPts[i].x}
                              cy={expPts[i].y}
                              r={isSel ? 5 : 3}
                              fill="#EF4444"
                              stroke="#FFFFFF"
                              strokeWidth="1.8"
                            />
                            <text
                              x={incPts[i].x}
                              y={H - 4}
                              textAnchor="middle"
                              fontSize="12"
                              fontWeight={isSel ? '700' : '500'}
                              fill={isSel ? '#0066FF' : '#64748B'}
                            >
                              {d.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  )}
                </div>
              );
            })()}
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                Tiền chuyển khoản vào TK mới nhất
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('bank')}>
                Xem tất cả
              </button>
            </div>

            {recentTransfers.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13.5, margin: '12px 0' }}>
                Chưa có giao dịch chuyển khoản nào.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {recentTransfers.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-canvas)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600, fontSize: 14 }}>
                          {item.customerName || 'Khách chuyển khoản'}
                        </span>
                        {item.senderBank && (
                          <span className="badge badge-neutral" style={{ fontSize: 11, maxWidth: '100%', whiteSpace: 'normal', textAlign: 'left' }}>
                            {item.senderBank}
                          </span>
                        )}
                        {item.source === 'webhook' && (
                          <span className="badge badge-success" style={{ fontSize: 11 }}>
                            <Zap size={10} /> Tự động
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: 'var(--text-secondary)',
                          marginTop: 2,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          wordBreak: 'break-word',
                        }}
                      >
                        {item.transferContent || item.serviceName}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                        {formatDateTime(item.createdAt)} {item.bankRef ? `• ${item.bankRef}` : ''}
                      </div>
                    </div>
                    <div className="tabular-nums" style={{ fontWeight: 700, color: 'var(--success)', fontSize: 14.5, flexShrink: 0 }}>
                      +{formatVND(item.amount)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ background: 'var(--brand-accent-soft)', borderColor: '#E5D3BA' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <span className="badge badge-warning" style={{ marginBottom: 8 }}>
                  Tài khoản nhận chuyển khoản
                </span>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {bankInfo ? bankInfo.name : settings.bankId}
                </h3>
                <div className="tabular-nums" style={{ fontSize: 19, fontWeight: 700, color: 'var(--brand-primary)', marginTop: 4 }}>
                  {settings.accountNumber}
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {settings.accountName}
                </div>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => onCopy(settings.accountNumber, 'Đã sao chép số tài khoản')}
                title="Sao chép số tài khoản"
              >
                <Copy size={15} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={onOpenShopQR}>
                <QrCode size={16} /> Hiện mã QR nhận tiền
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('settings')}>
                Đổi TK
              </button>
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>Cảnh báo tồn kho sắp hết</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('supplies')}>
                Quản lý kho
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {supplies.slice(0, 4).map((sup) => {
                const isLow = sup.stock <= sup.minStock;
                return (
                  <div
                    key={sup.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: isLow ? 'var(--danger-soft)' : 'var(--bg-canvas)',
                    }}
                  >
                    <span style={{ fontSize: 13.5, fontWeight: 500 }}>{sup.name}</span>
                    <span className={`badge ${isLow ? 'badge-danger' : 'badge-success'}`}>
                      Còn {sup.stock} {sup.unit}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 10px', fontSize: 15.5, fontWeight: 700 }}>
              Top bán chạy &amp; Khung giờ đông khách
            </h3>
            {topAnalytics.topServices.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Chưa có dữ liệu đơn hàng để phân tích.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {topAnalytics.topServices.map((s, idx) => (
                  <div key={s.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, paddingBottom: 4, borderBottom: '1px dashed var(--border-hairline)' }}>
                    <span><strong>#{idx + 1}</strong> {s.name} ({s.count} đơn)</span>
                    <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(s.amount)}</strong>
                  </div>
                ))}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                  {topAnalytics.slots.map(([slot, cnt]) => (
                    <span key={slot} className="badge badge-neutral">{slot}: {cnt} đơn</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
