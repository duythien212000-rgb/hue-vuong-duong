import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  Building2,
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  exportTransactionsCSV,
  formatDateTime,
  formatVND,
  isSameDay,
  isWithinDays,
} from '../data/store';

export default function BankLedgerTab({
  settings,
  transfers,
  expenses,
  onEditTransfer,
  onDeleteTransfer,
  onRefundTransfer,
  onOpenQuickTransfer,
  onTestWebhook,
  onRequestConfirm,
}) {
  const [search, setSearch] = useState('');
  const [timeFilter, setTimeFilter] = useState('all');
  const [customDate, setCustomDate] = useState(() => new Date().toISOString().slice(0, 10));

  const filtered = useMemo(() => {
    return transfers.filter((item) => {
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
  }, [transfers, timeFilter, customDate, search]);

  const totalFiltered = useMemo(
    () => filtered.reduce((sum, i) => sum + (Number(i.amount) || 0), 0),
    [filtered]
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Tiền vào Tài khoản Kinh doanh</h2>
          <p className="page-subtitle">
            Tự động cập nhật từ thông báo ngân hàng trên điện thoại hoặc cộng trực tiếp theo mã CK
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={onTestWebhook}>
            <Zap size={15} /> Thử nhận tự động
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => exportTransactionsCSV(transfers, expenses)}>
            <Download size={15} /> Xuất Excel (CSV)
          </button>
          <button className="btn btn-primary btn-sm" onClick={onOpenQuickTransfer}>
            <Plus size={16} /> Cộng tiền CK
          </button>
        </div>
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
    </div>
  );
}
