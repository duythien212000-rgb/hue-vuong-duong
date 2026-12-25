import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Clock,
  Download,
  Package,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { exportTransactionsCSV, formatDots, formatVND, getCustomerTier, getDaysUntilExpiry } from '../data/store';
import {
  CHART_PALETTE,
  ChartModeToggle,
  DonutPieChart,
  HorizontalComparisonChart,
  TimeSeriesCompareChart,
} from './AnalyticsCharts';

function pctDelta(cur, prev) {
  if (!prev || prev === 0) return cur > 0 ? 100 : 0;
  return Math.round(((cur - prev) / Math.abs(prev)) * 1000) / 10;
}

export default function ReportsTab({
  transfers = [],
  expenses = [],
  supplies = [],
  shipments = [],
  customers = [],
  staff = [],
  hideCost = false,
}) {
  const [subTab, setSubTab] = useState('overview'); // 'overview' | 'sales_staff' | 'profit' | 'inventory' | 'returns' | 'customers'
  const [range, setRange] = useState('30d'); // 'today' | '7d' | '30d' | 'all'
  const [comparePrev, setComparePrev] = useState(true);

  // Interactive chart modes matching & beating Sapo (Wave / Clustered Bar / Donut Pie)
  const [mainChartMode, setMainChartMode] = useState('bar'); // 'wave' | 'bar' | 'pie'
  const [compareTarget, setCompareTarget] = useState('prev'); // 'prev' | 'expense'
  const [channelChartMode, setChannelChartMode] = useState('pie'); // 'pie' | 'bar'
  const [staffChartMode, setStaffChartMode] = useState('pie'); // 'pie' | 'bar'
  const [hourChartMode, setHourChartMode] = useState('bar'); // 'bar' | 'pie'
  const [profitChartMode, setProfitChartMode] = useState('pie'); // 'pie' | 'bar'
  const [carrierChartMode, setCarrierChartMode] = useState('pie'); // 'pie' | 'bar'

  const { cur, prev } = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    let curStart = 0;
    let prevStart = 0;
    let prevEnd = 0;

    if (range === 'today') {
      curStart = startOfToday;
      prevStart = startOfToday - 86400000;
      prevEnd = startOfToday;
    } else if (range === '7d') {
      curStart = Date.now() - 7 * 86400000;
      prevStart = Date.now() - 14 * 86400000;
      prevEnd = curStart;
    } else if (range === '30d') {
      curStart = Date.now() - 30 * 86400000;
      prevStart = Date.now() - 60 * 86400000;
      prevEnd = curStart;
    }

    const inCur = (iso) => {
      if (range === 'all') return true;
      const t = iso ? new Date(iso).getTime() : 0;
      return t >= curStart;
    };
    const inPrev = (iso) => {
      if (range === 'all') return false;
      const t = iso ? new Date(iso).getTime() : 0;
      return t >= prevStart && t < prevEnd;
    };

    const validTr = transfers.filter((x) => x.source !== 'fund_transfer');
    const validEx = expenses.filter((x) => x.source !== 'fund_transfer');

    return {
      cur: {
        tr: validTr.filter((x) => inCur(x.createdAt)),
        ex: validEx.filter((x) => inCur(x.createdAt)),
        sh: shipments.filter((x) => inCur(x.createdAt)),
      },
      prev: {
        tr: validTr.filter((x) => inPrev(x.createdAt)),
        ex: validEx.filter((x) => inPrev(x.createdAt)),
        sh: shipments.filter((x) => inPrev(x.createdAt)),
      },
    };
  }, [transfers, expenses, shipments, range]);

  const metrics = useMemo(() => {
    const calcPeriod = (bucket) => {
      const rev = bucket.tr.reduce((s, x) => s + (Number(x.amount) || 0), 0);
      const cost = bucket.ex.reduce((s, x) => s + (Number(x.amount) || 0), 0);
      const profit = rev - cost;
      const posOrders = bucket.tr.filter((x) => (Number(x.amount) || 0) > 0);
      const count = posOrders.length;
      const avg = count > 0 ? Math.round(rev / count) : 0;
      const margin = rev > 0 ? Math.round((profit / rev) * 1000) / 10 : 0;
      return { rev, cost, profit, count, avg, margin };
    };
    const c = calcPeriod(cur);
    const p = calcPeriod(prev);
    const stockValue = supplies.reduce((sum, sup) => {
      const u = (sup.unit || '').toLowerCase();
      const factor = u === 'g' || u === 'gram' ? (Number(sup.stock) || 0) / 1000 : Number(sup.stock) || 0;
      return sum + Math.round(factor * (Number(sup.importPricePerKg) || 0));
    }, 0);
    return {
      ...c,
      stockValue,
      revDelta: pctDelta(c.rev, p.rev),
      profitDelta: pctDelta(c.profit, p.profit),
      countDelta: pctDelta(c.count, p.count),
    };
  }, [cur, prev, supplies]);

  // 14-day comparison series: primary = Current period revenue; secondary = Prior 14d OR Daily Expenses
  const dailySeries = useMemo(() => {
    const days = [];
    const now = new Date();
    const matchDay = (iso, targetDate) => {
      if (!iso) return false;
      const x = new Date(iso);
      return x.getDate() === targetDate.getDate() && x.getMonth() === targetDate.getMonth() && x.getFullYear() === targetDate.getFullYear();
    };
    for (let i = 13; i >= 0; i--) {
      const dCur = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dPrev = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i - 14);
      const label = `${dCur.getDate()}/${dCur.getMonth() + 1}`;
      const incCur = transfers
        .filter((t) => t.source !== 'fund_transfer' && matchDay(t.createdAt, dCur))
        .reduce((s, t) => s + Math.max(0, Number(t.amount) || 0), 0);
      const incPrev = transfers
        .filter((t) => t.source !== 'fund_transfer' && matchDay(t.createdAt, dPrev))
        .reduce((s, t) => s + Math.max(0, Number(t.amount) || 0), 0);
      const expCur = expenses
        .filter((e) => e.source !== 'fund_transfer' && matchDay(e.createdAt, dCur))
        .reduce((s, e) => s + (Number(e.amount) || 0), 0);
      days.push({
        label,
        primary: incCur,
        secondary: compareTarget === 'expense' ? expCur : incPrev,
      });
    }
    return days;
  }, [transfers, expenses, compareTarget]);

  const byChannel = useMemo(() => {
    const buckets = {
      'Chuyển khoản / VietQR': 0,
      'Tiền mặt tại quầy': 0,
      'Thu hộ COD (Vận chuyển)': 0,
      'Thẻ / Khác': 0,
    };
    cur.tr.forEach((t) => {
      const amt = Number(t.amount) || 0;
      if (amt <= 0) return;
      const pm = String(t.paymentMethod || '').toLowerCase();
      if (pm.includes('tiền mặt')) buckets['Tiền mặt tại quầy'] += amt;
      else if (pm.includes('thẻ')) buckets['Thẻ / Khác'] += amt;
      else buckets['Chuyển khoản / VietQR'] += amt;
    });
    cur.sh.forEach((s) => {
      if (s.status !== 'cancelled' && s.status !== 'returned') {
        buckets['Thu hộ COD (Vận chuyển)'] += Number(s.codAmount) || 0;
      }
    });
    const colors = ['#0066FF', '#10B981', '#F59E0B', '#8B5CF6'];
    return Object.entries(buckets).map(([label, value], idx) => ({
      label,
      value,
      color: colors[idx % colors.length],
    }));
  }, [cur]);

  const topProducts = useMemo(() => {
    const map = {};
    cur.tr.forEach((t) => {
      const amt = Number(t.amount) || 0;
      if (amt <= 0) return;
      const key = (t.serviceName || 'Đơn hàng tại quầy').split('•')[0].trim();
      if (!map[key]) map[key] = { name: key, qty: 0, revenue: 0 };
      map[key].qty += 1;
      map[key].revenue += amt;
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 8);
  }, [cur.tr]);

  const staffPerformance = useMemo(() => {
    const map = {};
    const totalRev = cur.tr.reduce((s, x) => s + Math.max(0, Number(x.amount) || 0), 0);
    cur.tr.forEach((t) => {
      const amt = Number(t.amount) || 0;
      if (amt <= 0) return;
      const key = t.staffName || (staff.find((s) => s.id === t.staffId)?.name) || 'Chủ cửa hàng';
      if (!map[key]) map[key] = { name: key, orders: 0, revenue: 0 };
      map[key].orders += 1;
      map[key].revenue += amt;
    });
    return Object.values(map)
      .map((row, idx) => ({
        ...row,
        label: row.name,
        value: row.revenue,
        color: CHART_PALETTE[idx % CHART_PALETTE.length],
        avg: row.orders > 0 ? Math.round(row.revenue / row.orders) : 0,
        share: totalRev > 0 ? Math.round((row.revenue / totalRev) * 100) : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [cur.tr, staff]);

  const hourlyStats = useMemo(() => {
    const slots = [
      { id: 'morning', label: 'Sáng (06h–12h)', count: 0, value: 0, color: '#0EA5E9' },
      { id: 'afternoon', label: 'Chiều (12h–18h)', count: 0, value: 0, color: '#0066FF' },
      { id: 'evening', label: 'Tối (18h–23h)', count: 0, value: 0, color: '#8B5CF6' },
      { id: 'night', label: 'Đêm (23h–06h)', count: 0, value: 0, color: '#64748B' },
    ];
    cur.tr.forEach((t) => {
      const amt = Number(t.amount) || 0;
      if (amt <= 0 || !t.createdAt) return;
      const h = new Date(t.createdAt).getHours();
      const idx = h >= 6 && h < 12 ? 0 : h >= 12 && h < 18 ? 1 : h >= 18 && h < 23 ? 2 : 3;
      slots[idx].count += 1;
      slots[idx].value += amt;
    });
    return slots;
  }, [cur.tr]);

  const expenseCategories = useMemo(() => {
    const map = {};
    cur.ex.forEach((e) => {
      const cat = e.category || 'Chi khác';
      map[cat] = (map[cat] || 0) + (Number(e.amount) || 0);
    });
    return Object.entries(map)
      .map(([label, value], idx) => ({ label, value, color: CHART_PALETTE[(idx + 2) % CHART_PALETTE.length] }))
      .sort((a, b) => b.value - a.value);
  }, [cur.ex]);

  const returnStats = useMemo(() => {
    const totalSh = cur.sh.length;
    const delivered = cur.sh.filter((s) => s.status === 'delivered');
    const returning = cur.sh.filter((s) => ['returning', 'wait_to_confirm', 'returned'].includes(s.status));
    const returnRate = totalSh > 0 ? Math.round((returning.length / totalSh) * 1000) / 10 : 0;
    const refunds = cur.tr.filter((t) => (Number(t.amount) || 0) < 0 || t.source === 'refund');
    const carrierMap = {};
    cur.sh.forEach((s) => {
      const key = s.carrier || 'Khác';
      if (!carrierMap[key]) carrierMap[key] = { carrier: key, count: 0, cod: 0, fee: 0, returned: 0 };
      carrierMap[key].count += 1;
      carrierMap[key].cod += Number(s.codAmount) || 0;
      carrierMap[key].fee += Number(s.shippingFee) || 0;
      if (['returning', 'wait_to_confirm', 'returned'].includes(s.status)) carrierMap[key].returned += 1;
    });
    const carriers = Object.values(carrierMap)
      .map((cb, idx) => ({
        ...cb,
        label: `${cb.carrier} (${cb.count} đơn)`,
        value: cb.cod > 0 ? cb.cod : cb.count,
        color: CHART_PALETTE[idx % CHART_PALETTE.length],
      }))
      .sort((a, b) => b.count - a.count);
    return { totalSh, deliveredCount: delivered.length, returningList: returning, returnRate, refunds, carriers };
  }, [cur.sh, cur.tr]);

  const inventoryStats = useMemo(() => {
    const lowStock = supplies.filter((s) => (Number(s.stock) || 0) <= (Number(s.minStock) || 0));
    const nearExpiry = supplies.filter((s) => {
      const d = getDaysUntilExpiry(s.expiryDate);
      return d !== null && d <= 60;
    });
    return { lowStock, nearExpiry };
  }, [supplies]);

  const customerTiersPie = useMemo(() => {
    const map = {};
    customers.forEach((c) => {
      const t = getCustomerTier(c.totalSpent || 0);
      if (!map[t.label]) map[t.label] = { label: t.label, value: 0, color: t.color || '#0066FF' };
      map[t.label].value += 1;
    });
    return Object.values(map);
  }, [customers]);

  const topCustomers = useMemo(
    () => [...customers].sort((a, b) => (Number(b.totalSpent) || 0) - (Number(a.totalSpent) || 0)).slice(0, 10),
    [customers]
  );

  const exportInventoryCSV = () => {
    const headers = ['Tên mặt hàng', 'Đơn vị', 'Tồn kho', 'Tồn tối thiểu', 'Giá nhập/kg', 'Giá trị tồn', 'Số lô', 'HSD'];
    const lines = [headers.join(',')];
    supplies.forEach((s) => {
      const u = (s.unit || '').toLowerCase();
      const factor = u === 'g' || u === 'gram' ? (Number(s.stock) || 0) / 1000 : Number(s.stock) || 0;
      const val = Math.round(factor * (Number(s.importPricePerKg) || 0));
      lines.push([
        `"${String(s.name || '').replace(/"/g, '""')}"`,
        s.unit || 'sp',
        Number(s.stock) || 0,
        Number(s.minStock) || 0,
        Number(s.importPricePerKg) || 0,
        val,
        s.batchNo || '',
        s.expiryDate || '',
      ].join(','));
    });
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bao-cao-ton-kho-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={22} color="var(--brand-primary)" /> Trung tâm Báo cáo &amp; Phân tích
          </h2>
          <p className="page-subtitle">
            So sánh đa dạng biểu đồ (Tròn, Cột ghép, Sóng) — doanh thu, nhân viên, lợi nhuận, kho, hoàn hàng &amp; khách hàng
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            className="form-select"
            style={{ width: 'auto', padding: '7px 12px', fontSize: 13 }}
            value={range}
            onChange={(e) => setRange(e.target.value)}
          >
            <option value="today">Hôm nay</option>
            <option value="7d">7 ngày qua</option>
            <option value="30d">30 ngày qua</option>
            <option value="all">Toàn thời gian</option>
          </select>
          {range !== 'all' && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', padding: '6px 10px', borderRadius: 8, background: '#fff', border: '1px solid var(--border-hairline)' }}>
              <input type="checkbox" checked={comparePrev} onChange={(e) => setComparePrev(e.target.checked)} />
              So sánh kỳ trước
            </label>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => (subTab === 'inventory' ? exportInventoryCSV() : exportTransactionsCSV(transfers, expenses))}
          >
            <Download size={15} /> Xuất Excel (CSV)
          </button>
        </div>
      </div>

      {/* 6 Report Navigation Tabs */}
      <div className="chip-row" style={{ marginBottom: 16 }}>
        {[
          { id: 'overview', label: 'Tổng quan báo cáo' },
          { id: 'sales_staff', label: 'Bán hàng & Nhân viên' },
          { id: 'profit', label: 'Lợi nhuận & Chi phí' },
          { id: 'inventory', label: `Kho & Tồn (${supplies.length})` },
          { id: 'returns', label: `Hoàn hàng & Vận chuyển (${cur.sh.length})` },
          { id: 'customers', label: `Khách hàng (${customers.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`chip ${subTab === tab.id ? 'active' : ''}`}
            onClick={() => setSubTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Top 4 KPI Cards with Period Delta */}
      <div className="kpi-grid">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Wallet size={14} color="var(--brand-primary)" /> Doanh thu thuần</span>
            {comparePrev && range !== 'all' && (
              <span className={`badge ${metrics.revDelta >= 0 ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: 10.5 }}>
                {metrics.revDelta >= 0 ? `+${metrics.revDelta}%` : `${metrics.revDelta}%`}
              </span>
            )}
          </div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: 'var(--brand-primary)', marginTop: 4 }}>
            {formatVND(metrics.rev)}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><TrendingUp size={14} color="var(--success)" /> {hideCost ? 'Đơn hoàn tất' : `Lãi gộp (${metrics.margin}%)`}</span>
            {!hideCost && comparePrev && range !== 'all' && (
              <span className={`badge ${metrics.profitDelta >= 0 ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: 10.5 }}>
                {metrics.profitDelta >= 0 ? `+${metrics.profitDelta}%` : `${metrics.profitDelta}%`}
              </span>
            )}
          </div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: hideCost ? 'var(--text-primary)' : metrics.profit >= 0 ? 'var(--success)' : 'var(--danger)', marginTop: 4 }}>
            {hideCost ? `${metrics.count} đơn` : formatVND(metrics.profit)}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><ShoppingBag size={14} color="#8B5CF6" /> Số đơn hàng</span>
            {comparePrev && range !== 'all' && (
              <span className={`badge ${metrics.countDelta >= 0 ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: 10.5 }}>
                {metrics.countDelta >= 0 ? `+${metrics.countDelta}%` : `${metrics.countDelta}%`}
              </span>
            )}
          </div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginTop: 4 }}>
            {formatDots(metrics.count)} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>({formatVND(metrics.avg)}/đơn)</span>
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Package size={14} color="#0284C7" /> {hideCost ? 'Tồn kho sẵn có' : 'Giá trị tồn kho'}
          </div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: '#0284C7', marginTop: 4 }}>
            {hideCost ? `${supplies.length} mã` : formatVND(metrics.stockValue)}
          </div>
        </div>
      </div>

      {/* Tab 1: Overview Multi-Chart Comparison (Wave / Clustered Bar / Donut Pie) */}
      {subTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                  Biểu đồ So sánh Doanh thu 14 ngày gần nhất
                </h3>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Chạm/rê chuột vào biểu đồ để xem đối chiếu chi tiết từng ngày • Chuyển đổi Sóng / Cột / Tròn
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <select
                  className="form-select"
                  style={{ width: 'auto', padding: '5px 10px', fontSize: 12 }}
                  value={compareTarget}
                  onChange={(e) => setCompareTarget(e.target.value)}
                >
                  <option value="prev">So sánh Kỳ trước</option>
                  <option value="expense">So sánh Thu vs Chi</option>
                </select>
                <ChartModeToggle value={mainChartMode} onChange={setMainChartMode} modes={['bar', 'wave', 'pie']} />
              </div>
            </div>
            <TimeSeriesCompareChart
              days={dailySeries}
              mode={mainChartMode}
              primaryLabel="Doanh thu 14 ngày nay"
              secondaryLabel={compareTarget === 'expense' ? 'Chi phí 14 ngày nay' : '14 ngày kỳ trước'}
              primaryColor="#0066FF"
              secondaryColor={compareTarget === 'expense' ? '#EF4444' : '#93C5FD'}
              showSecondary={comparePrev || compareTarget === 'expense'}
            />
          </div>

          <div className="two-col-grid">
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                  Tỷ trọng Doanh thu theo Nguồn
                </h3>
                <ChartModeToggle value={channelChartMode} onChange={setChannelChartMode} modes={['pie', 'bar']} />
              </div>
              {channelChartMode === 'pie' ? (
                <DonutPieChart items={byChannel} centerLabel="Tổng nguồn thu" />
              ) : (
                <HorizontalComparisonChart items={byChannel} />
              )}
            </div>

            <div className="card">
              <h3 style={{ margin: '0 0 12px', fontSize: 15.5, fontWeight: 700 }}>
                Top Sản phẩm / Dịch vụ bán chạy
              </h3>
              {topProducts.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Chưa có dữ liệu đơn hàng trong kỳ.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {topProducts.map((p, idx) => (
                    <div key={p.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-hairline)', gap: 8 }}>
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: 13.5 }}>#{idx + 1} {p.name}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{p.qty} lượt bán</div>
                      </div>
                      <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(p.revenue)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Sales by Staff & Golden Hours (Pie / Column Switcher) */}
      {subTab === 'sales_staff' && (
        <div className="two-col-grid">
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <UserCheck size={16} color="var(--brand-primary)" /> Doanh số theo Nhân viên
              </h3>
              <ChartModeToggle value={staffChartMode} onChange={setStaffChartMode} modes={['pie', 'bar']} />
            </div>
            {staffPerformance.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Chưa có dữ liệu bán hàng trong kỳ.</p>
            ) : staffChartMode === 'pie' ? (
              <DonutPieChart items={staffPerformance} centerLabel="Tổng DT NV" />
            ) : (
              <HorizontalComparisonChart items={staffPerformance} />
            )}
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={16} color="var(--brand-primary)" /> Doanh thu theo Khung giờ
              </h3>
              <ChartModeToggle value={hourChartMode} onChange={setHourChartMode} modes={['bar', 'pie']} />
            </div>
            {hourChartMode === 'pie' ? (
              <DonutPieChart items={hourlyStats} centerLabel="Tổng theo giờ" />
            ) : (
              <HorizontalComparisonChart items={hourlyStats} />
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Profit & Cost Analysis (Donut / Bar + P&L Card) */}
      {subTab === 'profit' && (
        <div className="two-col-grid">
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                Cơ cấu Chi phí Nhập hàng &amp; Vận hành
              </h3>
              <ChartModeToggle value={profitChartMode} onChange={setProfitChartMode} modes={['pie', 'bar']} />
            </div>
            {hideCost ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Chế độ nhân viên: Đã ẩn chi tiết giá vốn &amp; chi phí.</p>
            ) : expenseCategories.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Chưa có khoản chi phí nào trong kỳ.</p>
            ) : profitChartMode === 'pie' ? (
              <DonutPieChart items={expenseCategories} centerLabel="Tổng chi phí" />
            ) : (
              <HorizontalComparisonChart items={expenseCategories} />
            )}
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 12px', fontSize: 15.5, fontWeight: 700 }}>
              Đối chiếu Doanh thu / Chi phí / Lãi gộp
            </h3>
            {hideCost ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Chỉ Chủ cửa hàng mới xem được Lãi / Lỗ.</p>
            ) : (
              <>
                <DonutPieChart
                  centerLabel="Biên lãi"
                  centerValue={Math.max(0, metrics.profit)}
                  items={[
                    { label: 'Lợi nhuận gộp', value: Math.max(0, metrics.profit), color: '#10B981' },
                    { label: 'Chi phí nhập & Quỹ', value: metrics.cost, color: '#EF4444' },
                  ]}
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5, marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-hairline)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Tổng Doanh thu thuần</span>
                    <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(metrics.rev)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Tổng Chi phí kỳ lọc</span>
                    <strong className="tabular-nums" style={{ color: 'var(--danger)' }}>-{formatVND(metrics.cost)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}>
                    <strong>Lợi nhuận gộp</strong>
                    <strong className="tabular-nums" style={{ color: metrics.profit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                      {formatVND(metrics.profit)} ({metrics.margin}%)
                    </strong>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Inventory & Stock Valuation */}
      {subTab === 'inventory' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                Báo cáo Tồn kho, Cảnh báo Sắp hết &amp; Cận HSD
              </h3>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                Tổng {supplies.length} mã • Sắp hết: <strong style={{ color: 'var(--danger)' }}>{inventoryStats.lowStock.length}</strong> • Cận HSD &le;60 ngày: <strong style={{ color: 'var(--warning)' }}>{inventoryStats.nearExpiry.length}</strong>
              </div>
            </div>
          </div>
          {supplies.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Kho hàng chưa có mặt hàng nào.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 460, overflowY: 'auto' }}>
              {supplies.map((s) => {
                const isLow = (Number(s.stock) || 0) <= (Number(s.minStock) || 0);
                const expDays = getDaysUntilExpiry(s.expiryDate);
                const u = (s.unit || '').toLowerCase();
                const factor = u === 'g' || u === 'gram' ? (Number(s.stock) || 0) / 1000 : Number(s.stock) || 0;
                const val = Math.round(factor * (Number(s.importPricePerKg) || 0));
                return (
                  <div key={s.id} style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <strong style={{ fontSize: 13.5 }}>{s.name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                        <span>Tồn: <strong>{formatDots(s.stock)} {s.unit}</strong></span>
                        {s.batchNo && <span>• Lô: {s.batchNo}</span>}
                        {expDays !== null && <span>• HSD còn {expDays} ngày</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {isLow && <span className="badge badge-danger"><AlertTriangle size={12} /> Sắp hết</span>}
                      {!hideCost && <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(val)}</strong>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Order Returns & Shipping Carrier Pie/Bar Breakdown */}
      {subTab === 'returns' && (
        <div className="two-col-grid">
          <div className="card">
            <h3 style={{ margin: '0 0 12px', fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
              <RotateCcw size={16} color="var(--danger)" /> Thống kê Hoàn hàng &amp; Hoàn tiền
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-canvas)' }}>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Tỷ lệ hoàn / tổng vận đơn</div>
                <strong className="tabular-nums" style={{ fontSize: 20, color: returnStats.returnRate > 5 ? 'var(--danger)' : 'var(--success)' }}>
                  {returnStats.returnRate}% ({returnStats.returningList.length}/{returnStats.totalSh})
                </strong>
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-canvas)' }}>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Phiếu hoàn trả tiền mặt/CK</div>
                <strong className="tabular-nums" style={{ fontSize: 20, color: 'var(--text-primary)' }}>
                  {returnStats.refunds.length} phiếu
                </strong>
              </div>
            </div>
            {returnStats.returningList.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Tuyệt vời! Chưa có vận đơn nào đang hoàn trong kỳ.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {returnStats.returningList.map((s) => (
                  <div key={s.id} style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #FECACA', background: '#FEF2F2', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>{s.customerName}</strong> ({s.trackingCode})
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.carrier} • {s.itemsSummary}</div>
                    </div>
                    <strong className="tabular-nums" style={{ color: 'var(--danger)' }}>COD {formatVND(s.codAmount || 0)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Truck size={16} color="var(--brand-primary)" /> Tỷ trọng Hãng vận chuyển
              </h3>
              <ChartModeToggle value={carrierChartMode} onChange={setCarrierChartMode} modes={['pie', 'bar']} />
            </div>
            {returnStats.carriers.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Chưa có vận đơn nào trong kỳ.</p>
            ) : carrierChartMode === 'pie' ? (
              <DonutPieChart items={returnStats.carriers} centerLabel="Tổng COD" />
            ) : (
              <HorizontalComparisonChart items={returnStats.carriers} />
            )}
          </div>
        </div>
      )}

      {/* Tab 6: Customers Segmentation Donut + Top List */}
      {subTab === 'customers' && (
        <div className="two-col-grid">
          <div className="card">
            <h3 style={{ margin: '0 0 12px', fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Users size={16} color="var(--brand-primary)" /> Tỷ trọng Phân hạng Khách hàng
            </h3>
            {customerTiersPie.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Chưa có khách hàng nào.</p>
            ) : (
              <DonutPieChart
                items={customerTiersPie}
                centerLabel="Khách hàng"
                centerValue={customers.length}
                formatValue={(n) => `${formatDots(n)} KH`}
              />
            )}
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 12px', fontSize: 15.5, fontWeight: 700 }}>
              Top Khách hàng chi tiêu cao
            </h3>
            {topCustomers.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Chưa có hồ sơ khách hàng.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {topCustomers.map((c, idx) => {
                  const tier = getCustomerTier(c.totalSpent || 0);
                  return (
                    <div key={c.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 12px', borderRadius: 8, border: '1px solid var(--border-hairline)', gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: 13.5 }}>#{idx + 1} {c.name}</strong>
                          <span className="badge" style={{ background: tier.bg, color: tier.color, fontSize: 11 }}>{tier.label}</span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.phone} • {c.ordersCount || c.visits || 0} đơn mua</div>
                      </div>
                      <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(c.totalSpent || 0)}</strong>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
