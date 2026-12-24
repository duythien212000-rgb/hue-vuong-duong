import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Package,
  ShoppingBag,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { exportTransactionsCSV, formatDots, formatVND } from '../data/store';

export default function ReportsTab({
  transfers = [],
  expenses = [],
  supplies = [],
  shipments = [],
  customers = [],
}) {
  const [subTab, setSubTab] = useState('overview'); // 'overview' | 'revenue' | 'customers'
  const [range, setRange] = useState('30d'); // 'today' | '7d' | '30d' | 'all'

  const filtered = useMemo(() => {
    const now = Date.now();
    const within = (iso) => {
      if (range === 'all') return true;
      const t = iso ? new Date(iso).getTime() : 0;
      if (!t) return false;
      if (range === 'today') {
        const d = new Date(t);
        const n = new Date();
        return d.getDate() === n.getDate() && d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
      }
      const days = range === '7d' ? 7 : 30;
      return now - t <= days * 86400000;
    };
    return {
      tr: transfers.filter((x) => within(x.createdAt) && x.source !== 'fund_transfer'),
      ex: expenses.filter((x) => within(x.createdAt) && x.source !== 'fund_transfer'),
      sh: shipments.filter((x) => within(x.createdAt)),
    };
  }, [transfers, expenses, shipments, range]);

  const metrics = useMemo(() => {
    const netRevenue = filtered.tr.reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const totalCost = filtered.ex.reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const grossProfit = netRevenue - totalCost;
    const profitMargin = netRevenue > 0 ? Math.round((grossProfit / netRevenue) * 1000) / 10 : 0;
    const positiveOrders = filtered.tr.filter((x) => (Number(x.amount) || 0) > 0);
    const avgOrderVal = positiveOrders.length > 0 ? Math.round(netRevenue / positiveOrders.length) : 0;
    const stockValue = supplies.reduce((sum, sup) => {
      const unitLower = (sup.unit || '').toLowerCase();
      const factor = unitLower === 'g' || unitLower === 'gram' ? (Number(sup.stock) || 0) / 1000 : Number(sup.stock) || 0;
      return sum + Math.round(factor * (Number(sup.importPricePerKg) || 0));
    }, 0);
    return {
      netRevenue,
      totalCost,
      grossProfit,
      profitMargin,
      orderCount: positiveOrders.length,
      avgOrderVal,
      stockValue,
    };
  }, [filtered, supplies]);

  const byChannel = useMemo(() => {
    const buckets = {
      'Chuyển khoản / VietQR': 0,
      'Tiền mặt tại quầy': 0,
      'Thu hộ COD (Vận chuyển)': 0,
    };
    filtered.tr.forEach((t) => {
      const amt = Number(t.amount) || 0;
      if (amt <= 0) return;
      if (String(t.paymentMethod || '').toLowerCase().includes('tiền mặt')) {
        buckets['Tiền mặt tại quầy'] += amt;
      } else {
        buckets['Chuyển khoản / VietQR'] += amt;
      }
    });
    filtered.sh.forEach((s) => {
      if (s.status !== 'cancelled' && s.status !== 'returned') {
        buckets['Thu hộ COD (Vận chuyển)'] += Number(s.codAmount) || 0;
      }
    });
    const total = Object.values(buckets).reduce((a, b) => a + b, 0);
    return Object.entries(buckets).map(([name, value]) => ({
      name,
      value,
      pct: total > 0 ? Math.round((value / total) * 100) : 0,
    }));
  }, [filtered]);

  const topProducts = useMemo(() => {
    const map = {};
    filtered.tr.forEach((t) => {
      const amt = Number(t.amount) || 0;
      if (amt <= 0) return;
      const key = (t.serviceName || 'Đơn hàng tại quầy').split('•')[0].trim();
      if (!map[key]) map[key] = { name: key, qty: 0, revenue: 0 };
      map[key].qty += 1;
      map[key].revenue += amt;
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 6);
  }, [filtered.tr]);

  const topCustomers = useMemo(() => {
    return [...customers]
      .sort((a, b) => (Number(b.totalSpent) || 0) - (Number(a.totalSpent) || 0))
      .slice(0, 8);
  }, [customers]);

  const carrierBreakdown = useMemo(() => {
    const map = {};
    filtered.sh.forEach((s) => {
      const key = s.carrier || 'Khác';
      if (!map[key]) map[key] = { carrier: key, count: 0, cod: 0, fee: 0 };
      map[key].count += 1;
      map[key].cod += Number(s.codAmount) || 0;
      map[key].fee += Number(s.shippingFee) || 0;
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [filtered.sh]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={22} color="var(--brand-primary)" /> Tổng quan Báo cáo &amp; Phân tích
          </h2>
          <p className="page-subtitle">
            Báo cáo doanh thu thuần, tỷ suất lợi nhuận, hiệu quả kênh bán &amp; phân tích khách hàng theo thời gian thực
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
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => exportTransactionsCSV(transfers, expenses)}
          >
            <Download size={15} /> Xuất Excel (CSV)
          </button>
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: 16 }}>
        {[
          { id: 'overview', label: 'Tổng quan báo cáo' },
          { id: 'revenue', label: 'Phân tích Doanh thu & Lợi nhuận' },
          { id: 'customers', label: 'Phân tích Khách hàng & Vận đơn' },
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

      {/* KPI Strip */}
      <div className="kpi-grid">
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Wallet size={14} color="var(--brand-primary)" /> Doanh thu thuần
          </div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: 'var(--brand-primary)', marginTop: 4 }}>
            {formatVND(metrics.netRevenue)}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <TrendingUp size={14} color="var(--success)" /> Lợi nhuận gộp ({metrics.profitMargin}%)
          </div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: metrics.grossProfit >= 0 ? 'var(--success)' : 'var(--danger)', marginTop: 4 }}>
            {formatVND(metrics.grossProfit)}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShoppingBag size={14} color="#8B5CF6" /> Số đơn &amp; Giá trị TB
          </div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginTop: 4 }}>
            {formatDots(metrics.orderCount)} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>({formatVND(metrics.avgOrderVal)}/đơn)</span>
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Package size={14} color="#0284C7" /> Giá trị tồn kho hiện tại
          </div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: '#0284C7', marginTop: 4 }}>
            {formatVND(metrics.stockValue)}
          </div>
        </div>
      </div>

      {subTab !== 'customers' ? (
        <div className="two-col-grid">
          <div className="card">
            <h3 style={{ margin: '0 0 12px', fontSize: 15.5, fontWeight: 700 }}>
              Tỷ trọng doanh thu theo Phương thức / Nguồn đơn
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {byChannel.map((row) => (
                <div key={row.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{row.name}</span>
                    <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      {formatVND(row.value)} ({row.pct}%)
                    </span>
                  </div>
                  <div style={{ height: 8, borderRadius: 99, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                    <div style={{ width: `${row.pct}%`, height: '100%', background: 'var(--brand-primary)', borderRadius: 99 }} />
                  </div>
                </div>
              ))}
            </div>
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
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{p.qty} giao dịch</div>
                    </div>
                    <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(p.revenue)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="two-col-grid">
          <div className="card">
            <h3 style={{ margin: '0 0 12px', fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Users size={16} color="var(--brand-primary)" /> Top Khách hàng chi tiêu cao
            </h3>
            {topCustomers.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Chưa có hồ sơ khách hàng.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {topCustomers.map((c, idx) => (
                  <div key={c.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-hairline)', gap: 8 }}>
                    <div>
                      <strong style={{ fontSize: 13.5 }}>{c.name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.phone} • {c.visits || 0} lượt mua</div>
                    </div>
                    <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(c.totalSpent || 0)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 12px', fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Truck size={16} color="var(--brand-primary)" /> Hiệu quả Hãng vận chuyển trong kỳ
            </h3>
            {carrierBreakdown.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Chưa có vận đơn nào trong kỳ.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {carrierBreakdown.map((cb) => (
                  <div key={cb.carrier} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-hairline)', gap: 8 }}>
                    <div>
                      <strong style={{ fontSize: 13.5 }}>{cb.carrier}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{cb.count} vận đơn • Ship: {formatVND(cb.fee)}</div>
                    </div>
                    <strong className="tabular-nums" style={{ color: 'var(--success)' }}>COD {formatVND(cb.cod)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
