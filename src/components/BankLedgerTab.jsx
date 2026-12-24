import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Building2,
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  exportTransactionsCSV,
  formatDateTime,
  formatMoneyInputValue,
  formatVND,
  isSameDay,
  isWithinDays,
  parseMoney,
} from '../data/store';

export default function BankLedgerTab({
  settings,
  transfers,
  expenses,
  onEditTransfer,
  onDeleteTransfer,
  onRefundTransfer,
  onCreateCashVoucher,
  onOpenQuickTransfer,
  onTestWebhook,
  onRequestConfirm,
}) {
  const [search, setSearch] = useState('');
  const [timeFilter, setTimeFilter] = useState('all');
  const [fundFilter, setFundFilter] = useState('all'); // 'all' | 'bank' | 'cash'
  const [customDate, setCustomDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [voucherModal, setVoucherModal] = useState(null); // null | 'in' | 'out' | 'move'
  const [voucherForm, setVoucherForm] = useState({
    fundType: 'Tiền mặt',
    targetParty: '',
    reason: '',
    amount: '',
    note: '',
  });

  const fundStats = useMemo(() => {
    const isCash = (item) => String(item.paymentMethod || '').toLowerCase().includes('tiền mặt');
    const cashIn = transfers.filter(isCash).reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const cashOut = expenses.filter(isCash).reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const bankIn = transfers.filter((i) => !isCash(i)).reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const bankOut = expenses.filter((i) => !isCash(i)).reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const cashBal = cashIn - cashOut;
    const bankBal = bankIn - bankOut;
    return { cashBal, bankBal, totalBal: cashBal + bankBal };
  }, [transfers, expenses]);

  const filtered = useMemo(() => {
    return transfers.filter((item) => {
      if (fundFilter === 'cash' && !String(item.paymentMethod || '').toLowerCase().includes('tiền mặt')) return false;
      if (fundFilter === 'bank' && String(item.paymentMethod || '').toLowerCase().includes('tiền mặt')) return false;
      if (timeFilter === 'today' && !isSameDay(item.createdAt)) return false;
      if (timeFilter === 'week' && !isWithinDays(item.createdAt, 7)) return false;
      if (timeFilter === 'month' && !isWithinDays(item.createdAt, 30)) return false;
      if (timeFilter === 'custom' && customDate && !isSameDay(item.createdAt, new Date(`${customDate}T12:00:00`))) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.customerName} ${item.senderBank || ''} ${item.transferContent} ${item.serviceName} ${item.bankRef}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transfers, timeFilter, fundFilter, customDate, search]);

  const handleSubmitVoucher = async (e) => {
    e.preventDefault();
    const amt = parseMoney(voucherForm.amount);
    if (amt <= 0) return;
    if (onCreateCashVoucher) {
      await onCreateCashVoucher({
        type: voucherModal,
        fundType: voucherForm.fundType,
        targetParty: voucherForm.targetParty.trim() || 'Khách hàng / Đối tác',
        reason: voucherForm.reason.trim() || (voucherModal === 'in' ? 'Thu tiền bán hàng / công nợ' : voucherModal === 'out' ? 'Chi vận hành / nhập hàng' : 'Chuyển quỹ nội bộ'),
        amount: amt,
        note: voucherForm.note.trim(),
      });
    }
    setVoucherModal(null);
    setVoucherForm({ fundType: 'Tiền mặt', targetParty: '', reason: '', amount: '', note: '' });
  };

  const totalFiltered = useMemo(
    () => filtered.reduce((sum, i) => sum + (Number(i.amount) || 0), 0),
    [filtered]
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wallet size={22} color="var(--brand-primary)" /> Sổ quỹ Thu Chi &amp; Tiền vào TK
          </h2>
          <p className="page-subtitle">
            Quản lý Quỹ Tiền mặt &amp; Ngân hàng, Phiếu thu/Phiếu chi, Chuyển quỹ nội bộ, Trả hàng &amp; Đối soát CK tự động
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={onTestWebhook}>
            <Zap size={15} /> Thử nhận tự động
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => exportTransactionsCSV(transfers, expenses)}>
            <Download size={15} /> Xuất Excel (CSV)
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setVoucherForm((p) => ({ ...p, fundType: 'Tiền mặt', targetParty: '', reason: '', amount: '', note: '' })); setVoucherModal('out'); }}>
            <ArrowUpRight size={15} color="var(--danger)" /> Phiếu chi
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setVoucherForm((p) => ({ ...p, fundType: 'Tiền mặt -> Ngân hàng', targetParty: 'Nội bộ', reason: 'Nộp tiền mặt vào Ngân hàng', amount: '', note: '' })); setVoucherModal('move'); }}>
            <ArrowLeftRight size={15} /> Chuyển quỹ
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => { setVoucherForm((p) => ({ ...p, fundType: 'Ngân hàng', targetParty: '', reason: '', amount: '', note: '' })); setVoucherModal('in'); }}>
            <Plus size={16} /> Phiếu thu / Cộng CK
          </button>
        </div>
      </div>

      {/* 3 Sapo Cashbook Fund Balance Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10, marginBottom: 14 }}>
        <button
          type="button"
          onClick={() => setFundFilter(fundFilter === 'all' ? 'all' : 'all')}
          className="card"
          style={{ textAlign: 'left', cursor: 'pointer', borderColor: fundFilter === 'all' ? 'var(--brand-primary)' : undefined }}
        >
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Tổng tồn Sổ quỹ (Tiền mặt + NH)</div>
          <div className="tabular-nums" style={{ fontSize: 21, fontWeight: 800, color: 'var(--brand-primary)', marginTop: 4 }}>
            {formatVND(fundStats.totalBal)}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setFundFilter(fundFilter === 'bank' ? 'all' : 'bank')}
          className="card"
          style={{ textAlign: 'left', cursor: 'pointer', borderColor: fundFilter === 'bank' ? 'var(--brand-primary)' : undefined }}
        >
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Quỹ Ngân hàng (Chuyển khoản / QR)</div>
          <div className="tabular-nums" style={{ fontSize: 21, fontWeight: 800, color: '#0284C7', marginTop: 4 }}>
            {formatVND(fundStats.bankBal)}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setFundFilter(fundFilter === 'cash' ? 'all' : 'cash')}
          className="card"
          style={{ textAlign: 'left', cursor: 'pointer', borderColor: fundFilter === 'cash' ? 'var(--brand-primary)' : undefined }}
        >
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Quỹ Tiền mặt tại quầy</div>
          <div className="tabular-nums" style={{ fontSize: 21, fontWeight: 800, color: '#16A34A', marginTop: 4 }}>
            {formatVND(fundStats.cashBal)}
          </div>
        </button>
      </div>

      <div
        className="card-hero"
        style={{
          marginBottom: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 12.5, opacity: 0.86 }}>
            Tổng tiền chuyển khoản ({filtered.length} giao dịch)
          </div>
          <div className="tabular-nums" style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
            {formatVND(totalFiltered)}
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: 13, opacity: 0.92 }}>
          <div>{settings.accountName}</div>
          <div className="tabular-nums">
            {settings.bankId}: {settings.accountNumber}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 14, padding: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
            <input
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Tìm tên khách, nội dung CK, mã FT..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="chip-row" style={{ alignItems: 'center' }}>
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'today', label: 'Hôm nay' },
              { id: 'week', label: '7 ngày' },
              { id: 'month', label: '30 ngày' },
              { id: 'custom', label: 'Chọn ngày' },
            ].map((t) => (
              <button
                key={t.id}
                className={`chip ${timeFilter === t.id ? 'active' : ''}`}
                onClick={() => setTimeFilter(t.id)}
              >
                {t.label}
              </button>
            ))}
            {timeFilter === 'custom' && (
              <input
                type="date"
                className="form-input"
                style={{ width: 'auto', padding: '5px 10px', fontSize: 13 }}
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
              />
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {filtered.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
            Chưa có giao dịch chuyển khoản nào phù hợp với bộ lọc.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="card"
              style={{
                padding: '14px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background: 'var(--success-soft)',
                    color: 'var(--success)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Building2 size={18} />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>
                      {item.customerName || 'Khách chuyển khoản'}
                    </span>
                    {item.senderBank && (
                      <span className="badge badge-neutral">
                        NH: {item.senderBank}
                      </span>
                    )}
                    <span className={`badge ${(Number(item.amount) || 0) < 0 ? 'badge-danger' : 'badge-success'}`}>
                      {(Number(item.amount) || 0) < 0
                        ? 'Trả hàng / Hoàn tiền'
                        : item.source === 'webhook'
                          ? 'Tự động từ thông báo'
                          : item.source === 'omnichannel-chat'
                            ? 'Chốt từ Chat đa kênh'
                            : 'Chuyển khoản / Đơn hàng'}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
                    {item.serviceName}
                  </div>
                  {item.transferContent && (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      ND: <strong>{item.transferContent}</strong>
                      {item.bankRef ? ` • Mã GD: ${item.bankRef}` : ''}
                    </div>
                  )}
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3 }}>
                    {formatDateTime(item.createdAt)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: 16.5,
                    fontWeight: 700,
                    color: (Number(item.amount) || 0) < 0 ? 'var(--danger)' : 'var(--success)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                >
                  <ArrowDownLeft size={15} /> {(Number(item.amount) || 0) < 0 ? `-${formatVND(Math.abs(item.amount))}` : `+${formatVND(item.amount)}`}
                </div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {(Number(item.amount) || 0) > 0 && onRefundTransfer && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 8px', color: '#B91C1C' }}
                      onClick={() =>
                        onRequestConfirm({
                          title: 'Trả hàng / Hoàn tiền đơn này?',
                          message: `Hệ thống sẽ ghi nhận hoàn tiền -${formatVND(item.amount)} cho đơn "${item.serviceName}" để trừ khỏi doanh thu.`,
                          confirmLabel: 'Xác nhận Trả hàng',
                          onConfirm: () => onRefundTransfer(item),
                        })
                      }
                    >
                      <RotateCcw size={13} /> Trả hàng
                    </button>
                  )}
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '4px 8px' }}
                    onClick={() => onEditTransfer(item)}
                  >
                    <Edit3 size={13} /> Sửa
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '4px 8px', color: 'var(--danger)' }}
                    onClick={() =>
                      onRequestConfirm({
                        title: 'Xóa giao dịch chuyển khoản',
                        message: 'Bạn có chắc chắn muốn xóa giao dịch chuyển khoản này khỏi sổ không?',
                        confirmLabel: 'Xóa giao dịch',
                        onConfirm: () => onDeleteTransfer(item.id),
                      })
                    }
                    title="Xóa giao dịch"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Sapo-style Sổ quỹ Modal (Phiếu thu / Phiếu chi / Chuyển quỹ nội bộ) */}
      {voucherModal && (
        <div className="modal-backdrop" onClick={() => setVoucherModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17.5, fontWeight: 700 }}>
                {voucherModal === 'in'
                  ? 'Tạo Phiếu thu / Cộng tiền quỹ'
                  : voucherModal === 'out'
                    ? 'Tạo Phiếu chi (Quỹ tiền mặt / Ngân hàng)'
                    : 'Chuyển quỹ nội bộ (Tiền mặt ⇄ Ngân hàng)'}
              </h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setVoucherModal(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitVoucher}>
              <div className="form-group">
                <label className="form-label">
                  {voucherModal === 'move' ? 'Hướng chuyển quỹ' : 'Loại quỹ áp dụng'}
                </label>
                <select className="form-select" value={voucherForm.fundType} onChange={(e) => setVoucherForm({ ...voucherForm, fundType: e.target.value })}>
                  {voucherModal === 'move' ? (
                    <>
                      <option value="Tiền mặt -> Ngân hàng">Nộp Tiền mặt vào Tài khoản Ngân hàng</option>
                      <option value="Ngân hàng -> Tiền mặt">Rút từ Ngân hàng về Quỹ Tiền mặt</option>
                    </>
                  ) : (
                    <>
                      <option value="Ngân hàng">Tài khoản Ngân hàng (CK / VietQR)</option>
                      <option value="Tiền mặt">Quỹ Tiền mặt tại quầy</option>
                    </>
                  )}
                </select>
              </div>
              {voucherModal !== 'move' && (
                <div className="form-group">
                  <label className="form-label">Đối tượng nộp / nhận</label>
                  <input className="form-input" placeholder="VD: Khách lẻ / NCC Minh Tâm / Nhân viên A" value={voucherForm.targetParty} onChange={(e) => setVoucherForm({ ...voucherForm, targetParty: e.target.value })} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Lý do / Hạng mục *</label>
                <input
                  className="form-input"
                  required
                  placeholder={voucherModal === 'in' ? 'VD: Thu tiền khách đặt cọc / Bán hàng' : voucherModal === 'out' ? 'VD: Chi tiền điện nước / Nhập hàng NCC' : 'VD: Nộp tiền mặt cuối ngày vào bank'}
                  value={voucherForm.reason}
                  onChange={(e) => setVoucherForm({ ...voucherForm, reason: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Số tiền (VNĐ) *</label>
                <input
                  className="form-input tabular-nums"
                  required
                  placeholder="500.000"
                  value={voucherForm.amount}
                  onChange={(e) => setVoucherForm({ ...voucherForm, amount: formatMoneyInputValue(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Diễn giải / Ghi chú</label>
                <input className="form-input" placeholder="Ghi chú thêm..." value={voucherForm.note} onChange={(e) => setVoucherForm({ ...voucherForm, note: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Xác nhận lưu phiếu
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
