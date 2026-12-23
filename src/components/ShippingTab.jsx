import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Link2,
  PackageCheck,
  Plus,
  Printer,
  RefreshCw,
  Send,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  estimateShippingQuotes,
  formatDots,
  formatMoneyInputValue,
  formatVND,
  parseMoney,
  printBatchShippingLabels,
} from '../data/store';

const STATUS_LABELS = {
  pending: { label: 'Chờ lấy hàng', bg: '#FEF3C7', color: '#92400E' },
  shipping: { label: 'Đang giao (COD)', bg: '#E0F2FE', color: '#0369A1' },
  delivered: { label: 'Đã đối soát COD', bg: '#DCFCE7', color: '#166534' },
  returned: { label: 'Hoàn / Bom hàng', bg: '#FEE2E2', color: '#B91C1C' },
};

export default function ShippingTab({
  settings,
  shipments = [],
  customers = [],
  transfers = [],
  expenses = [],
  onSaveShipment,
  onDeleteShipment,
  onSaveSettings,
  onRequestConfirm,
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewBatchOpen, setPreviewBatchOpen] = useState(false);
  const [carrierModalOpen, setCarrierModalOpen] = useState(false);
  const [liveQuotes, setLiveQuotes] = useState([]);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteMsg, setQuoteMsg] = useState('');
  const [pushingId, setPushingId] = useState('');
  const carrierTokens = settings?.carrierTokens || {};
  const [tokenForm, setTokenForm] = useState({
    ghtkToken: carrierTokens.ghtkToken || '',
    ghnToken: carrierTokens.ghnToken || '',
    ghnShopId: carrierTokens.ghnShopId || '',
    vtpToken: carrierTokens.vtpToken || '',
    vtpGroupAddressId: carrierTokens.vtpGroupAddressId || '',
    jtCustomerId: carrierTokens.jtCustomerId || '',
    jtKey: carrierTokens.jtKey || '',
    pickProvince: carrierTokens.pickProvince || 'Hà Nội',
    pickDistrict: carrierTokens.pickDistrict || 'Quận Cầu Giấy',
    pickAddress: carrierTokens.pickAddress || '',
    pickPhone: carrierTokens.pickPhone || '',
  });
  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    address: '',
    province: 'Hà Nội',
    district: 'Quận Hoàn Kiếm',
    itemsSummary: 'Thuốc thang Đông y',
    weightGram: 500,
    zone: 'inter',
    carrier: 'GHTK',
    shippingFee: '28.000',
    codAmount: '',
    platformFee: '',
    status: 'pending',
  });

  const quotes = useMemo(() => {
    const est = estimateShippingQuotes(form.weightGram, form.zone);
    return est.map((q) => {
      const live = liveQuotes.find((l) => l.id === q.id);
      return live ? { ...q, ...live } : q;
    }).sort((a, b) => a.fee - b.fee);
  }, [form.weightGram, form.zone, liveQuotes]);

  const hasAnyCarrier = Boolean(
    carrierTokens.ghtkToken || carrierTokens.ghnToken || carrierTokens.vtpToken || carrierTokens.jtCustomerId
  );

  const isCarrierConnected = (carrier) => {
    if (carrier === 'GHTK') return Boolean(carrierTokens.ghtkToken);
    if (carrier === 'GHN') return Boolean(carrierTokens.ghnToken && carrierTokens.ghnShopId);
    if (carrier === 'VTP') return Boolean(carrierTokens.vtpToken);
    if (carrier === 'J&T') return Boolean(carrierTokens.jtCustomerId && carrierTokens.jtKey);
    return false;
  };

  const handleFetchLiveQuotes = async () => {
    setQuoteLoading(true);
    setQuoteMsg('');
    try {
      const res = await fetch('/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          province: form.province,
          district: form.district,
          weightGram: Number(form.weightGram) || 500,
          codAmount: parseMoney(form.codAmount),
          tokens: carrierTokens,
        }),
      });
      const data = await res.json();
      if (Array.isArray(data.liveQuotes) && data.liveQuotes.length > 0) {
        setLiveQuotes(data.liveQuotes);
        setQuoteMsg(`Đã lấy giá thật từ ${data.liveQuotes.map((x) => x.id).join(', ')}!`);
      } else {
        const errs = Object.values(data.errors || {}).join('; ');
        setQuoteMsg(errs || 'Chưa kết nối Token hãng ship hoặc thiếu Tỉnh/Quận.');
      }
    } catch {
      setQuoteMsg('Không thể kết nối máy chủ lấy giá cước.');
    } finally {
      setQuoteLoading(false);
    }
  };

  const handlePushToCarrier = async (shipment) => {
    setPushingId(shipment.id);
    try {
      const res = await fetch('/api/shipping/push-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carrier: shipment.carrier || 'GHTK',
          shipment,
          tokens: carrierTokens,
          shopName: settings?.shopName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        alert(data.error || 'Không đẩy được đơn sang hãng vận chuyển.');
        return;
      }
      await onSaveShipment(shipment.id, {
        trackingCode: data.trackingCode,
        pushedToCarrier: true,
        status: 'shipping',
      });
      alert(`Đã đẩy đơn thành công sang ${shipment.carrier}! Mã vận đơn thật: ${data.trackingCode}`);
    } catch {
      alert('Lỗi kết nối khi đẩy đơn sang hãng vận chuyển.');
    } finally {
      setPushingId('');
    }
  };

  const handleSaveCarrierTokens = async (e) => {
    e.preventDefault();
    if (onSaveSettings) {
      await onSaveSettings({ carrierTokens: tokenForm });
    }
    setCarrierModalOpen(false);
  };

  const phoneRisk = useMemo(() => {
    const clean = form.customerPhone.replace(/\D/g, '');
    if (clean.length < 8) return null;
    const cust = customers.find((c) => (c.phone || '').replace(/\D/g, '') === clean);
    if (cust && (Number(cust.returnedCount) || 0) > 0) return cust.returnedCount;
    const prevReturns = shipments.filter(
      (s) => (s.customerPhone || '').replace(/\D/g, '') === clean && s.status === 'returned'
    ).length;
    return prevReturns > 0 ? prevReturns : null;
  }, [form.customerPhone, customers, shipments]);

  const codStats = useMemo(() => {
    const pendingCod = shipments
      .filter((s) => s.status === 'pending' || s.status === 'shipping')
      .reduce((sum, s) => sum + (Number(s.codAmount) || 0), 0);
    const settledCod = shipments
      .filter((s) => s.status === 'delivered')
      .reduce((sum, s) => sum + (Number(s.codAmount) || 0), 0);
    const totalShipAndPlatform = shipments.reduce(
      (sum, s) => sum + (Number(s.shippingFee) || 0) + (Number(s.platformFee) || 0),
      0
    );
    const bankRevenue = transfers.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const netProfit = bankRevenue + settledCod - totalShipAndPlatform - totalExpenses;
    return { pendingCod, settledCod, totalShipAndPlatform, bankRevenue, totalExpenses, netProfit };
  }, [shipments, transfers, expenses]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.customerName.trim()) return;
    await onSaveShipment(null, {
      trackingCode: `HVD${Math.floor(100000 + Math.random() * 900000)}`,
      customerName: form.customerName.trim(),
      customerPhone: form.customerPhone.trim(),
      address: form.address.trim(),
      province: form.province.trim(),
      district: form.district.trim(),
      itemsSummary: form.itemsSummary.trim() || 'Thuốc thang Đông y',
      weightGram: Number(form.weightGram) || 500,
      carrier: form.carrier,
      shippingFee: parseMoney(form.shippingFee),
      codAmount: parseMoney(form.codAmount),
      platformFee: parseMoney(form.platformFee),
      status: form.status,
      createdAt: new Date().toISOString(),
    });
    setModalOpen(false);
    setForm((prev) => ({ ...prev, customerName: '', customerPhone: '', address: '', codAmount: '' }));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Giao hàng, So sánh cước &amp; Đối soát COD</h2>
          <p className="page-subtitle">
            So sánh phí GHTK/GHN/J&amp;T/Viettel Post, in hàng loạt phiếu gửi, cảnh báo bom hàng &amp; tính lãi ròng
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setTokenForm({
                ghtkToken: carrierTokens.ghtkToken || '',
                ghnToken: carrierTokens.ghnToken || '',
                ghnShopId: carrierTokens.ghnShopId || '',
                vtpToken: carrierTokens.vtpToken || '',
                vtpGroupAddressId: carrierTokens.vtpGroupAddressId || '',
                jtCustomerId: carrierTokens.jtCustomerId || '',
                jtKey: carrierTokens.jtKey || '',
                pickProvince: carrierTokens.pickProvince || 'Hà Nội',
                pickDistrict: carrierTokens.pickDistrict || 'Quận Cầu Giấy',
                pickAddress: carrierTokens.pickAddress || '',
                pickPhone: carrierTokens.pickPhone || '',
              });
              setCarrierModalOpen(true);
            }}
          >
            <Link2 size={15} /> {hasAnyCarrier ? 'Đã liên kết Hãng ship' : 'Liên kết Hãng ship'}
          </button>
          {selectedIds.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setPreviewBatchOpen(true)}
            >
              <Printer size={15} /> Xem trước &amp; In ({selectedIds.length}) phiếu
            </button>
          )}
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Tạo vận đơn mới
          </button>
        </div>
      </div>

      {/* COD & Net Profit Summary */}
      <div className="stats-grid" style={{ marginBottom: 16 }}>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>COD đang chờ đối soát</div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: '#B45309', marginTop: 4 }}>
            {formatVND(codStats.pendingCod)}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>COD đã nhận về</div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: 'var(--brand-primary)', marginTop: 4 }}>
            {formatVND(codStats.settledCod)}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Phí ship + Phí sàn</div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: 'var(--danger)', marginTop: 4 }}>
            -{formatVND(codStats.totalShipAndPlatform)}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Lãi ròng (CK + COD - Ship - Chi)</div>
          <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: codStats.netProfit >= 0 ? 'var(--success)' : 'var(--danger)', marginTop: 4 }}>
            {formatVND(codStats.netProfit)}
          </div>
        </div>
      </div>

      {shipments.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
          Chưa có vận đơn nào. Bấm <strong>Tạo vận đơn mới</strong> để so sánh giá cước và in phiếu gửi hàng loạt.
        </div>
      ) : (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={selectedIds.length === shipments.length && shipments.length > 0}
                onChange={(e) => setSelectedIds(e.target.checked ? shipments.map((s) => s.id) : [])}
              />
              Chọn tất cả ({shipments.length} đơn)
            </label>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {shipments.map((s) => {
              const st = STATUS_LABELS[s.status] || STATUS_LABELS.pending;
              return (
                <div
                  key={s.id}
                  style={{
                    padding: 12,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-hairline)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1, minWidth: 230 }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(s.id)}
                      onChange={() => toggleSelect(s.id)}
                      style={{ marginTop: 4 }}
                    />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong>{s.customerName}</strong>
                        <span className="tabular-nums" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{s.customerPhone}</span>
                        <span className="badge badge-info">{s.carrier}</span>
                        <span className="badge" style={{ background: st.bg, color: st.color }}>{st.label}</span>
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                        {s.address || 'Chưa nhập địa chỉ'} • {s.itemsSummary} ({formatDots(s.weightGram || 500)}g)
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                        Mã: <code>{s.trackingCode}</code> • COD: <strong>{formatVND(s.codAmount || 0)}</strong> • Ship: {formatVND(s.shippingFee || 0)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    {!s.pushedToCarrier && isCarrierConnected(s.carrier) && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={pushingId === s.id}
                        onClick={() => handlePushToCarrier(s)}
                      >
                        <Send size={13} /> {pushingId === s.id ? 'Đang đẩy...' : `Đẩy sang ${s.carrier}`}
                      </button>
                    )}
                    <select
                      className="form-select"
                      style={{ padding: '4px 8px', fontSize: 12.5, width: 'auto' }}
                      value={s.status || 'pending'}
                      onChange={(e) => onSaveShipment(s.id, { status: e.target.value })}
                    >
                      <option value="pending">Chờ lấy hàng</option>
                      <option value="shipping">Đang giao (COD)</option>
                      <option value="delivered">Đã đối soát COD</option>
                      <option value="returned">Hoàn / Bom hàng</option>
                    </select>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--danger)' }}
                      onClick={() =>
                        onRequestConfirm({
                          title: 'Xóa vận đơn',
                          message: `Xóa vận đơn ${s.trackingCode}?`,
                          confirmLabel: 'Xóa',
                          onConfirm: () => onDeleteShipment(s.id),
                        })
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Tạo vận đơn &amp; So sánh giá ship</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Tên người nhận *</label>
                  <input className="form-input" required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Số điện thoại</label>
                  <input className="form-input tabular-nums" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} />
                </div>
              </div>

              {phoneRisk && (
                <div style={{ marginBottom: 10, padding: '8px 10px', borderRadius: 8, background: '#FEF2F2', color: '#B91C1C', fontSize: 12.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={15} /> CẢNH BÁO BOM HÀNG: SĐT này từng hoàn {phoneRisk} đơn! Nên yêu cầu cọc trước.
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Địa chỉ giao hàng</label>
                <input className="form-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Tỉnh / Thành nhận</label>
                  <input className="form-input" placeholder="Hà Nội / TP.HCM" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Quận / Huyện nhận</label>
                  <input className="form-input" placeholder="Quận Hoàn Kiếm" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Khối lượng (gram)</label>
                  <input type="number" className="form-input tabular-nums" value={form.weightGram} onChange={(e) => setForm({ ...form, weightGram: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tuyến giao</label>
                  <select className="form-select" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })}>
                    <option value="local">Nội tỉnh</option>
                    <option value="inter">Liên tỉnh</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: 'var(--bg-subtle)' }}>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Truck size={14} color="var(--brand-primary)" /> So sánh giá cước ({liveQuotes.length ? 'Giá thật + Ước tính' : 'Ước tính'}):
                  </span>
                  {hasAnyCarrier && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '3px 8px', fontSize: 11.5 }}
                      disabled={quoteLoading}
                      onClick={handleFetchLiveQuotes}
                    >
                      <RefreshCw size={12} /> {quoteLoading ? 'Đang lấy...' : 'Lấy cước thật'}
                    </button>
                  )}
                </div>
                {quoteMsg && (
                  <div style={{ fontSize: 11.5, color: 'var(--brand-primary)', marginBottom: 6 }}>{quoteMsg}</div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {quotes.map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setForm({ ...form, carrier: q.id, shippingFee: formatDots(q.fee) })}
                      style={{
                        textAlign: 'left',
                        padding: '7px 9px',
                        borderRadius: 6,
                        border: form.carrier === q.id ? '2px solid var(--brand-primary)' : '1px solid var(--border-hairline)',
                        background: '#fff',
                        cursor: 'pointer',
                        fontSize: 12,
                      }}
                    >
                      <div style={{ fontWeight: 700 }}>
                        {q.id} {q.live && <span style={{ color: '#0369A1' }}>(Thật)</span>} {idx === 0 && <span style={{ color: 'var(--success)' }}>(Rẻ nhất)</span>}
                      </div>
                      <div className="tabular-nums">{formatVND(q.fee)} • {q.eta}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Tiền thu hộ COD</label>
                  <input className="form-input tabular-nums" value={form.codAmount} onChange={(e) => setForm({ ...form, codAmount: formatMoneyInputValue(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phí ship</label>
                  <input className="form-input tabular-nums" value={form.shippingFee} onChange={(e) => setForm({ ...form, shippingFee: formatMoneyInputValue(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phí sàn / QC</label>
                  <input className="form-input tabular-nums" value={form.platformFee} onChange={(e) => setForm({ ...form, platformFee: formatMoneyInputValue(e.target.value) })} />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                <PackageCheck size={16} /> Tạo vận đơn
              </button>
            </form>
          </div>
        </div>
      )}

      {previewBatchOpen && (
        <div className="modal-backdrop" onClick={() => setPreviewBatchOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
                Xem trước {selectedIds.length} phiếu gửi hàng
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setPreviewBatchOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10, maxHeight: '60vh', overflowY: 'auto' }}>
              {shipments
                .filter((s) => selectedIds.includes(s.id))
                .map((s) => (
                  <div key={s.id} style={{ border: '1.5px solid #333', borderRadius: 8, padding: 10, fontSize: 12, background: '#fff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #999', paddingBottom: 4, marginBottom: 6 }}>
                      <strong>{settings.shopName || 'Quản lý bán hàng thông minh'}</strong>
                      <span>{s.carrier || 'GHTK'} • {s.trackingCode}</span>
                    </div>
                    <div><strong>Người nhận:</strong> {s.customerName} — {s.customerPhone}</div>
                    <div><strong>Địa chỉ:</strong> {s.address || 'Nhận tại quầy'}</div>
                    <div><strong>Hàng:</strong> {s.itemsSummary} ({s.weightGram || 500}g)</div>
                    <div style={{ marginTop: 6, padding: 5, background: '#F3F4F6', textAlign: 'center', fontWeight: 700 }}>
                      THU HỘ (COD): {formatVND(s.codAmount || 0)}
                    </div>
                  </div>
                ))}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setPreviewBatchOpen(false)}>
                Đóng
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() =>
                  printBatchShippingLabels(
                    shipments.filter((s) => selectedIds.includes(s.id)),
                    settings.shopName
                  )
                }
              >
                <Printer size={15} /> In tất cả ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {carrierModalOpen && (
        <div className="modal-backdrop" onClick={() => setCarrierModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Liên kết Tài khoản Hãng vận chuyển</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setCarrierModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveCarrierTokens}>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 10 }}>
                Dán API Token từ tài khoản shop của bạn để lấy cước thật và đẩy vận đơn trực tiếp sang cả 4 hãng: <strong>GHTK, GHN, Viettel Post, J&amp;T Express</strong>.
              </div>
              <div className="form-group">
                <label className="form-label">API Token GHTK (Giao Hàng Tiết Kiệm)</label>
                <input className="form-input" placeholder="Dán Token từ khachhang.giaohangtietkiem.vn" value={tokenForm.ghtkToken} onChange={(e) => setTokenForm({ ...tokenForm, ghtkToken: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">API Token GHN</label>
                  <input className="form-input" placeholder="Token từ khachhang.ghn.vn" value={tokenForm.ghnToken} onChange={(e) => setTokenForm({ ...tokenForm, ghnToken: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Shop ID GHN</label>
                  <input className="form-input" placeholder="VD: 123456" value={tokenForm.ghnShopId} onChange={(e) => setTokenForm({ ...tokenForm, ghnShopId: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">API Token Viettel Post</label>
                  <input className="form-input" placeholder="Token từ partner.viettelpost.vn" value={tokenForm.vtpToken} onChange={(e) => setTokenForm({ ...tokenForm, vtpToken: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">GroupAddress ID (VTP)</label>
                  <input className="form-input" placeholder="Mã kho Viettel Post" value={tokenForm.vtpGroupAddressId} onChange={(e) => setTokenForm({ ...tokenForm, vtpGroupAddressId: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Customer ID (J&amp;T Express)</label>
                  <input className="form-input" placeholder="Mã KH J&T" value={tokenForm.jtCustomerId} onChange={(e) => setTokenForm({ ...tokenForm, jtCustomerId: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">API Key (J&amp;T Express)</label>
                  <input className="form-input" placeholder="Key ký MD5 J&T" value={tokenForm.jtKey} onChange={(e) => setTokenForm({ ...tokenForm, jtKey: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Tỉnh lấy hàng</label>
                  <input className="form-input" value={tokenForm.pickProvince} onChange={(e) => setTokenForm({ ...tokenForm, pickProvince: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Quận lấy hàng</label>
                  <input className="form-input" value={tokenForm.pickDistrict} onChange={(e) => setTokenForm({ ...tokenForm, pickDistrict: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Địa chỉ lấy hàng</label>
                  <input className="form-input" value={tokenForm.pickAddress} onChange={(e) => setTokenForm({ ...tokenForm, pickAddress: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">SĐT kho lấy hàng</label>
                  <input className="form-input" value={tokenForm.pickPhone} onChange={(e) => setTokenForm({ ...tokenForm, pickPhone: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Lưu liên kết Hãng vận chuyển
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
