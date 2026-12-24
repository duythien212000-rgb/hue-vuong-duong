import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Camera,
  Clock,
  Edit3,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  compressImageFile,
  formatDateTime,
  formatDots,
  formatMoneyInputValue,
  formatVND,
  getDaysInStock,
  getDaysUntilExpiry,
  parseMoney,
} from '../data/store';

export default function SuppliesTab({
  settings = {},
  branches = [],
  expenses,
  supplies,
  onOpenQuickExpense,
  onEditExpense,
  onDeleteExpense,
  onUpdateSupplyStock,
  onSaveSupplyItem,
  onDeleteSupplyItem,
  onCreateSupplyVoucher,
  onRequestConfirm,
  hideCost = false,
  onAddAuditLog,
}) {
  const [subTab, setSubTab] = useState('expenses');
  const [catFilter, setCatFilter] = useState('Tất cả');
  const [stockFilter, setStockFilter] = useState('all');
  const [auditCounts, setAuditCounts] = useState({});
  const [voucherModal, setVoucherModal] = useState(null); // 'import' | 'return_supplier' | 'branch_transfer'
  const [voucherForm, setVoucherForm] = useState({
    supplyId: '',
    qty: '100',
    amount: '',
    partnerName: '',
    branchName: '',
    note: '',
  });
  const [editingSupply, setEditingSupply] = useState(null);
  const [supForm, setSupForm] = useState({
    name: '',
    stock: 1000,
    minStock: 300,
    unit: 'g',
    importPricePerKg: '',
    sellPricePerKg: '',
    barcode: '',
    batchNo: '',
    expiryDate: '',
    imageUrl: '',
  });
  const [previewImage, setPreviewImage] = useState(null);

  const totalExpenses = useMemo(
    () => expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [expenses]
  );

  const byCategory = useMemo(() => {
    return EXPENSE_CATEGORIES.map((cat) => {
      const amount = expenses
        .filter((e) => e.category === cat)
        .reduce((s, e) => s + (Number(e.amount) || 0), 0);
      return {
        category: cat,
        amount,
        pct: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
      };
    }).filter((x) => x.amount > 0);
  }, [expenses, totalExpenses]);

  const filteredExpenses = useMemo(() => {
    if (catFilter === 'Tất cả') return expenses;
    return expenses.filter((e) => e.category === catFilter);
  }, [expenses, catFilter]);

  const totalInventoryImportValue = useMemo(() => {
    return supplies.reduce((sum, sup) => {
      const unitLower = (sup.unit || '').toLowerCase();
      const kgFactor = unitLower === 'g' || unitLower === 'gram' ? (Number(sup.stock) || 0) / 1000 : Number(sup.stock) || 0;
      return sum + Math.round(kgFactor * (Number(sup.importPricePerKg) || 0));
    }, 0);
  }, [supplies]);

  const openAddSupply = () => {
    setEditingSupply('new');
    setSupForm({
      name: '',
      stock: 1000,
      minStock: 300,
      unit: 'g',
      importPricePerKg: '',
      sellPricePerKg: '',
      barcode: '',
      batchNo: '',
      expiryDate: '',
      imageUrl: '',
    });
  };

  const openEditSupply = (sup) => {
    setEditingSupply(sup.id);
    setSupForm({
      name: sup.name,
      stock: sup.stock,
      minStock: sup.minStock,
      unit: sup.unit || 'g',
      importPricePerKg: sup.importPricePerKg ? formatDots(sup.importPricePerKg) : '',
      sellPricePerKg: sup.sellPricePerKg ? formatDots(sup.sellPricePerKg) : '',
      barcode: sup.barcode || '',
      batchNo: sup.batchNo || '',
      expiryDate: sup.expiryDate || '',
      imageUrl: sup.imageUrl || '',
    });
  };

  const handleSupplyImg = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setSupForm((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch {
      alert('Không thể đọc tệp ảnh.');
    }
  };

  const handleSaveSupply = async (e) => {
    e.preventDefault();
    if (!supForm.name.trim()) return;
    await onSaveSupplyItem(editingSupply === 'new' ? null : editingSupply, {
      name: supForm.name.trim(),
      stock: Number(supForm.stock) || 0,
      minStock: Number(supForm.minStock) || 0,
      unit: supForm.unit.trim() || 'g',
      importPricePerKg: parseMoney(supForm.importPricePerKg),
      sellPricePerKg: parseMoney(supForm.sellPricePerKg),
      barcode: supForm.barcode.trim(),
      batchNo: supForm.batchNo.trim(),
      expiryDate: supForm.expiryDate || '',
      lastRestockedAt: new Date().toISOString(),
      imageUrl: supForm.imageUrl || '',
    });
    setEditingSupply(null);
  };

  const openVoucherModal = (actionType) => {
    const firstSup = supplies[0];
    setVoucherForm({
      supplyId: firstSup?.id || '',
      qty: firstSup && ((firstSup.unit || '').toLowerCase() === 'g' || (firstSup.unit || '').toLowerCase() === 'gram') ? '500' : '10',
      amount: '',
      partnerName: '',
      branchName: branches[1]?.name || branches[0]?.name || 'Chi nhánh 2',
      note: '',
    });
    setVoucherModal(actionType);
  };

  const handleSubmitVoucher = async (e) => {
    e.preventDefault();
    const sup = supplies.find((s) => s.id === voucherForm.supplyId);
    const qty = Number(voucherForm.qty) || 0;
    if (!sup || qty <= 0) return;
    const currentStock = Number(sup.stock) || 0;
    const nextStock =
      voucherModal === 'import'
        ? currentStock + qty
        : Math.max(0, currentStock - qty);
    if (onCreateSupplyVoucher) {
      await onCreateSupplyVoucher({
        actionType: voucherModal,
        supplyId: sup.id,
        supplyName: sup.name,
        unit: sup.unit || 'sp',
        qty,
        amount: parseMoney(voucherForm.amount),
        partnerName: voucherForm.partnerName.trim(),
        branchName: voucherForm.branchName.trim(),
        note: voucherForm.note.trim(),
        newStock: nextStock,
      });
    } else {
      await onUpdateSupplyStock(sup.id, nextStock);
    }
    setVoucherModal(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Kho hàng &amp; Giá nhập</h2>
          <p className="page-subtitle">
            Quản lý giá nhập hàng hóa, Nhập/Trả Nhà cung cấp, Chuyển kho chi nhánh &amp; FEFO cận hạn
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openVoucherModal('import')}>
            <Truck size={15} /> Nhập / Trả NCC &amp; Chuyển kho
          </button>
          <button className="btn btn-secondary btn-sm" onClick={openAddSupply}>
            <Package size={15} /> Thêm mặt hàng
          </button>
          <button className="btn btn-primary btn-sm" onClick={onOpenQuickExpense}>
            <Plus size={16} /> Ghi chi nhập hàng
          </button>
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: 16 }}>
        <button
          className={`chip ${subTab === 'expenses' ? 'active' : ''}`}
          onClick={() => setSubTab('expenses')}
        >
          Sổ chi phí nhập hàng ({expenses.length})
        </button>
        <button
          className={`chip ${subTab === 'inventory' ? 'active' : ''}`}
          onClick={() => setSubTab('inventory')}
        >
          Kho hàng hóa ({supplies.length})
        </button>
        <button
          className={`chip ${subTab === 'vouchers' ? 'active' : ''}`}
          onClick={() => setSubTab('vouchers')}
        >
          Nhà cung cấp &amp; Chuyển kho
        </button>
        <button
          className={`chip ${subTab === 'audit' ? 'active' : ''}`}
          onClick={() => setSubTab('audit')}
        >
          Kiểm kho &amp; Hao hụt
        </button>
      </div>

      {subTab === 'vouchers' ? (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12, marginBottom: 16 }}>
            <div className="card" style={{ borderColor: '#BBF7D0', background: '#F0FDF4' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15, color: '#166534' }}>
                <Truck size={18} /> Nhập hàng từ Nhà cung cấp
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '6px 0 12px' }}>
                Cộng tăng tồn kho theo lô/HSD &amp; tự động ghi nhận sổ chi phí nhập hàng.
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => openVoucherModal('import')}>
                + Tạo phiếu Nhập NCC
              </button>
            </div>
            <div className="card" style={{ borderColor: '#FDE68A', background: '#FFFBEB' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15, color: '#92400E' }}>
                <RotateCcw size={18} /> Trả hàng nhập về NCC
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '6px 0 12px' }}>
                Xuất trả hàng lỗi/cận date về Nhà cung cấp &amp; hạch toán tiền NCC hoàn lại.
              </p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => openVoucherModal('return_supplier')}>
                + Lập phiếu Trả NCC
              </button>
            </div>
            <div className="card" style={{ borderColor: '#BAE6FD', background: '#F0F9FF' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15, color: '#075985' }}>
                <ArrowLeftRight size={18} /> Chuyển kho giữa Chi nhánh
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '6px 0 12px' }}>
                Điều chuyển hàng tồn từ kho hiện tại sang các chi nhánh / cơ sở khác.
              </p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => openVoucherModal('branch_transfer')}>
                + Tạo phiếu Chuyển kho
              </button>
            </div>
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 10px', fontSize: 15.5, fontWeight: 700 }}>
              Chứng từ Nhập hàng NCC gần đây
            </h3>
            {expenses.filter((e) => (e.title || '').includes('NCC') || (e.category || '').includes('Nhập')).length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                Chưa có chứng từ nhập/trả NCC nào. Bấm một trong 3 nút trên để tạo phiếu ngay!
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {expenses
                  .filter((e) => (e.title || '').includes('NCC') || (e.category || '').includes('Nhập'))
                  .slice(0, 12)
                  .map((item) => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-hairline)', gap: 10 }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {item.category} • {formatDateTime(item.createdAt)}
                        </div>
                      </div>
                      <strong className="tabular-nums" style={{ color: 'var(--danger)' }}>
                        {formatVND(item.amount)}
                      </strong>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      ) : subTab === 'audit' ? (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Kiểm kho thực tế &amp; Cân bằng hao hụt</h3>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                Nhập số lượng đếm thực tế ở kệ/tủ hàng để tính chênh lệch và cân bằng lại sổ kho
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={async () => {
                let changed = 0;
                for (const sup of supplies) {
                  const raw = auditCounts[sup.id];
                  if (raw === undefined || raw === '') continue;
                  const actual = Number(raw);
                  if (!Number.isFinite(actual) || actual < 0 || actual === Number(sup.stock)) continue;
                  await onUpdateSupplyStock(sup.id, actual);
                  changed++;
                }
                if (changed > 0) {
                  await onAddAuditLog?.(`Kiểm kho & cân bằng ${changed} mặt hàng`);
                  setAuditCounts({});
                  alert(`Đã cân bằng tồn kho cho ${changed} mặt hàng!`);
                } else {
                  alert('Chưa có mặt hàng nào thay đổi số lượng thực tế.');
                }
              }}
            >
              Cân bằng kho theo thực tế
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {supplies.map((sup) => {
              const raw = auditCounts[sup.id];
              const actual = raw !== undefined && raw !== '' ? Number(raw) : null;
              const diff = actual !== null && Number.isFinite(actual) ? actual - (Number(sup.stock) || 0) : 0;
              return (
                <div key={sup.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-hairline)' }}>
                  <div>
                    <strong>{sup.name}</strong>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      Trên sổ: <strong className="tabular-nums">{formatDots(sup.stock)} {sup.unit}</strong>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="number"
                      className="form-input tabular-nums"
                      style={{ width: 110, padding: '6px 8px' }}
                      placeholder="Thực tế..."
                      value={raw ?? ''}
                      onChange={(e) => setAuditCounts((prev) => ({ ...prev, [sup.id]: e.target.value }))}
                    />
                    {actual !== null && diff !== 0 && (
                      <span className={`badge ${diff < 0 ? 'badge-danger' : 'badge-success'}`}>
                        {diff > 0 ? `+${formatDots(diff)}` : formatDots(diff)} {sup.unit}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : subTab === 'expenses' ? (
        <div className="two-col-grid">
          <div>
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {['Tất cả', ...EXPENSE_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  className={`chip ${catFilter === cat ? 'active' : ''}`}
                  onClick={() => setCatFilter(cat)}
                >
                  {cat}
                </button>
              ))}
              <button
                type="button"
                className="chip"
                style={{ borderStyle: 'dashed', borderColor: 'var(--brand-primary)', color: 'var(--brand-primary)', fontWeight: 600 }}
                onClick={onOpenQuickExpense}
              >
                + Thêm
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredExpenses.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                  Chưa có khoản chi nào trong mục này.
                </div>
              ) : (
                filteredExpenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="card"
                    style={{
                      padding: '14px 16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                      {exp.imageUrl && (
                        <img
                          src={exp.imageUrl}
                          alt={exp.title}
                          onClick={() => setPreviewImage({ url: exp.imageUrl, title: exp.title })}
                          style={{
                            width: 52,
                            height: 52,
                            borderRadius: 10,
                            objectFit: 'cover',
                            border: '1px solid var(--border-hairline)',
                            cursor: 'pointer',
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: 14.5 }}>{exp.title}</span>
                          <span className="badge badge-neutral">{exp.category}</span>
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
                          {formatDateTime(exp.createdAt)}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                      <div className="tabular-nums" style={{ fontSize: 16, fontWeight: 700, color: 'var(--danger)' }}>
                        -{formatVND(exp.amount)}
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 8px' }}
                          onClick={() => onEditExpense(exp)}
                        >
                          <Edit3 size={13} /> Sửa
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '4px 8px', color: 'var(--danger)' }}
                          onClick={() =>
                            onRequestConfirm({
                              title: 'Xóa khoản chi vật tư',
                              message: 'Bạn có chắc chắn muốn xóa khoản chi này không?',
                              confirmLabel: 'Xóa khoản chi',
                              onConfirm: () => onDeleteExpense(exp.id),
                            })
                          }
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

          <div className="card" style={{ height: 'fit-content' }}>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Tổng chi phí vật tư</div>
            <div className="tabular-nums" style={{ fontSize: 26, fontWeight: 700, color: 'var(--danger)', margin: '4px 0 18px' }}>
              {formatVND(totalExpenses)}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {byCategory.map((row) => (
                <div key={row.category}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{row.category}</span>
                    <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      {formatVND(row.amount)} ({row.pct}%)
                    </span>
                  </div>
                  <div style={{ height: 8, borderRadius: 99, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${row.pct}%`,
                        height: '100%',
                        background: 'var(--brand-accent)',
                        borderRadius: 99,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div>
          <div className="card" style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            {!hideCost ? (
              <div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Tổng giá trị tồn kho (theo Giá nhập)</div>
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: 'var(--brand-primary)', marginTop: 2 }}>
                  {formatVND(totalInventoryImportValue)}
                </div>
                {settings?.fefoEnabled !== false && (
                  <div style={{ fontSize: 11.5, color: '#0369A1', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                    <Clock size={12} /> FEFO đang bật: Sắp xếp ưu tiên xuất lô cận hạn sử dụng trước
                  </div>
                )}
              </div>
            ) : (
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>
                Chế độ nhân viên: Đã ẩn giá vốn nhập kho
              </div>
            )}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: `Tất cả (${supplies.length})` },
                { id: 'low', label: `Sắp hết (${supplies.filter((s) => s.stock <= s.minStock).length})` },
                { id: 'expiring', label: `Sắp hết hạn (${supplies.filter((s) => { const d = getDaysUntilExpiry(s.expiryDate); return d !== null && d <= 60; }).length})` },
                { id: 'slow', label: `Tồn lâu >60 ngày (${supplies.filter((s) => getDaysInStock(s.lastRestockedAt) >= 60).length})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`btn btn-sm ${stockFilter === f.id ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setStockFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="services-grid">
            {[...supplies]
              .sort((a, b) => {
                if (settings?.fefoEnabled === false) return 0;
                const da = getDaysUntilExpiry(a.expiryDate);
                const db = getDaysUntilExpiry(b.expiryDate);
                if (da !== null && db !== null) return da - db;
                if (da !== null) return -1;
                if (db !== null) return 1;
                return 0;
              })
              .filter((sup) => {
                if (stockFilter === 'low') return sup.stock <= sup.minStock;
                if (stockFilter === 'expiring') {
                  const d = getDaysUntilExpiry(sup.expiryDate);
                  return d !== null && d <= 60;
                }
                if (stockFilter === 'slow') return getDaysInStock(sup.lastRestockedAt) >= 60;
                return true;
              })
              .map((sup) => {
              const isLow = sup.stock <= sup.minStock;
              const expDays = getDaysUntilExpiry(sup.expiryDate);
              const isExpiring = expDays !== null && expDays <= 60;
              const daysInStock = getDaysInStock(sup.lastRestockedAt);
              const isSlow = daysInStock >= 60;
              const isGram = (sup.unit || '').toLowerCase() === 'g' || (sup.unit || '').toLowerCase() === 'gram';
              const step = isGram ? 100 : 1;
              const importKg = Number(sup.importPricePerKg) || 0;
              const sellKg = Number(sup.sellPricePerKg) || 0;
              return (
                <div
                  key={sup.id}
                  className="card"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    borderColor: isLow || isExpiring ? '#E9B9B4' : 'var(--border-hairline)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                    {sup.imageUrl && (
                      <img
                        src={sup.imageUrl}
                        alt={sup.name}
                        onClick={() => setPreviewImage({ url: sup.imageUrl, title: sup.name })}
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 10,
                          objectFit: 'cover',
                          border: '1px solid var(--border-hairline)',
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{sup.name}</div>
                      {(sup.batchNo || sup.barcode) && (
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                          {sup.batchNo && <span>Lô: <strong>{sup.batchNo}</strong></span>}
                          {sup.batchNo && sup.barcode && ' • '}
                          {sup.barcode && <span>Mã: <strong>{sup.barcode}</strong></span>}
                        </div>
                      )}
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {!hideCost && (
                          <span>
                            Giá nhập: <strong className="tabular-nums" style={{ color: 'var(--danger)' }}>{importKg > 0 ? `${formatVND(importKg)}/kg` : 'Chưa nhập'}</strong>
                            {importKg > 0 && <span style={{ color: 'var(--text-muted)' }}> ({formatDots(Math.round(importKg / 1000))}₫/g)</span>}
                          </span>
                        )}
                        {sellKg > 0 && (
                          <span>
                            Giá bán: <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(sellKg)}/kg</strong>
                            <span style={{ color: 'var(--text-muted)' }}> ({formatDots(Math.round(sellKg / 1000))}₫/g)</span>
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                        <span className={`badge ${isLow ? 'badge-danger' : 'badge-success'}`}>
                          {isLow && <AlertTriangle size={12} />}
                          {isLow ? 'Sắp hết hàng' : 'Đủ dùng'}
                        </span>
                        {isExpiring && (
                          <span className="badge badge-danger">
                            {expDays <= 0 ? 'Đã hết hạn' : `HSD còn ${expDays} ngày`}
                          </span>
                        )}
                        {isSlow && (
                          <span className="badge" style={{ background: '#FEF3C7', color: '#92400E' }}>
                            Tồn {daysInStock} ngày (Cần xả)
                          </span>
                        )}
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '2px 6px', fontSize: 12 }}
                          onClick={() => openEditSupply(sup)}
                        >
                          <Edit3 size={12} /> Sửa
                        </button>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '6px 9px' }}
                      title={`Giảm ${step}${sup.unit}`}
                      onClick={() => onUpdateSupplyStock(sup.id, Math.max(0, sup.stock - step))}
                    >
                      <Minus size={14} />
                    </button>
                    <div style={{ minWidth: 54, textAlign: 'center' }}>
                      <div className="tabular-nums" style={{ fontWeight: 700, fontSize: 16 }}>
                        {formatDots(sup.stock)}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sup.unit}</div>
                    </div>
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '6px 9px' }}
                      title={`Tăng ${step}${sup.unit}`}
                      onClick={() => onUpdateSupplyStock(sup.id, sup.stock + step)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add/Edit Supply Modal */}
      {editingSupply && (
        <div className="modal-backdrop" onClick={() => setEditingSupply(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                {editingSupply === 'new' ? 'Thêm mặt hàng vào kho' : 'Chỉnh sửa mặt hàng'}
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditingSupply(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveSupply}>
              <div className="form-group">
                <label className="form-label">Tên mặt hàng / Sản phẩm *</label>
                <input
                  className="form-input"
                  required
                  placeholder="VD: Đương quy thái lát (khô)"
                  value={supForm.name}
                  onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Giá nhập (VNĐ / kg)</label>
                  <input
                    className="form-input tabular-nums"
                    inputMode="numeric"
                    placeholder="420.000"
                    value={supForm.importPricePerKg}
                    onChange={(e) => setSupForm({ ...supForm, importPricePerKg: formatMoneyInputValue(e.target.value) })}
                  />
                  {parseMoney(supForm.importPricePerKg) > 0 && (
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3 }}>
                      ≈ {formatDots(Math.round(parseMoney(supForm.importPricePerKg) / 1000))}₫ / 1g khô
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Giá bán lẻ (VNĐ / kg)</label>
                  <input
                    className="form-input tabular-nums"
                    inputMode="numeric"
                    placeholder="680.000"
                    value={supForm.sellPricePerKg}
                    onChange={(e) => setSupForm({ ...supForm, sellPricePerKg: formatMoneyInputValue(e.target.value) })}
                  />
                  {parseMoney(supForm.sellPricePerKg) > 0 && (
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3 }}>
                      ≈ {formatDots(Math.round(parseMoney(supForm.sellPricePerKg) / 1000))}₫ / 1g khô
                    </div>
                  )}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Tồn hiện tại</label>
                  <input
                    type="number"
                    className="form-input tabular-nums"
                    value={supForm.stock}
                    onChange={(e) => setSupForm({ ...supForm, stock: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Báo sắp hết</label>
                  <input
                    type="number"
                    className="form-input tabular-nums"
                    value={supForm.minStock}
                    onChange={(e) => setSupForm({ ...supForm, minStock: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Đơn vị</label>
                  <input
                    className="form-input"
                    placeholder="Chai"
                    value={supForm.unit}
                    onChange={(e) => setSupForm({ ...supForm, unit: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Mã vạch</label>
                  <input
                    className="form-input"
                    placeholder="VD: 893..."
                    value={supForm.barcode}
                    onChange={(e) => setSupForm({ ...supForm, barcode: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Số lô</label>
                  <input
                    className="form-input"
                    placeholder="VD: LO-2026"
                    value={supForm.batchNo}
                    onChange={(e) => setSupForm({ ...supForm, batchNo: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hạn sử dụng</label>
                  <input
                    type="date"
                    className="form-input"
                    value={supForm.expiryDate}
                    onChange={(e) => setSupForm({ ...supForm, expiryDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Hình ảnh sản phẩm (tùy chọn)</label>
                <label
                  style={{
                    display: 'block',
                    border: '1.5px dashed var(--border-strong)',
                    borderRadius: 'var(--radius-md)',
                    padding: 12,
                    textAlign: 'center',
                    background: 'var(--bg-canvas)',
                    cursor: 'pointer',
                  }}
                >
                  <input type="file" accept="image/*" hidden onChange={handleSupplyImg} />
                  {supForm.imageUrl ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                      <img src={supForm.imageUrl} alt="Preview" style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover' }} />
                      <button
                        type="button"
                        className="btn btn-danger-soft btn-sm"
                        onClick={(e) => {
                          e.preventDefault();
                          setSupForm((prev) => ({ ...prev, imageUrl: '' }));
                        }}
                      >
                        Xóa ảnh
                      </button>
                    </div>
                  ) : (
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Camera size={16} /> Chạm để tải ảnh từ điện thoại / máy tính
                    </span>
                  )}
                </label>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {editingSupply !== 'new' && (
                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    onClick={() =>
                      onRequestConfirm({
                        title: 'Xóa vật tư kho',
                        message: 'Bạn có chắc chắn muốn xóa vật tư này khỏi kho không?',
                        confirmLabel: 'Xóa vật tư',
                        onConfirm: () => {
                          onDeleteSupplyItem(editingSupply);
                          setEditingSupply(null);
                        },
                      })
                    }
                  >
                    Xóa
                  </button>
                )}
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  {editingSupply === 'new' ? 'Thêm vào kho' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Image Preview Modal */}
      {previewImage && (
        <div className="modal-backdrop" onClick={() => setPreviewImage(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>{previewImage.title}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setPreviewImage(null)}>
                <X size={18} />
              </button>
            </div>
            <img src={previewImage.url} alt={previewImage.title} style={{ maxWidth: '100%', maxHeight: '65dvh', borderRadius: 12 }} />
          </div>
        </div>
      )}

      {/* NCC Import / Return & Branch Transfer Modal */}
      {voucherModal && (
        <div className="modal-backdrop" onClick={() => setVoucherModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17.5, fontWeight: 700 }}>
                {voucherModal === 'import'
                  ? 'Phiếu Nhập hàng Nhà cung cấp'
                  : voucherModal === 'return_supplier'
                    ? 'Phiếu Trả hàng nhập về NCC'
                    : 'Phiếu Chuyển kho Chi nhánh'}
              </h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setVoucherModal(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitVoucher}>
              <div className="form-group">
                <label className="form-label">Chọn loại phiếu</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {[
                    { id: 'import', label: 'Nhập hàng NCC' },
                    { id: 'return_supplier', label: 'Trả hàng NCC' },
                    { id: 'branch_transfer', label: 'Chuyển kho' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`chip ${voucherModal === opt.id ? 'active' : ''}`}
                      onClick={() => setVoucherModal(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Mặt hàng trong kho *</label>
                <select
                  className="form-select"
                  value={voucherForm.supplyId}
                  onChange={(e) => setVoucherForm({ ...voucherForm, supplyId: e.target.value })}
                >
                  {supplies.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (Tồn: {formatDots(s.stock)} {s.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Số lượng *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    className="form-input tabular-nums"
                    value={voucherForm.qty}
                    onChange={(e) => setVoucherForm({ ...voucherForm, qty: e.target.value })}
                  />
                </div>
                {voucherModal !== 'branch_transfer' ? (
                  <div className="form-group">
                    <label className="form-label">
                      {voucherModal === 'import' ? 'Tiền nhập hàng (VNĐ)' : 'Tiền NCC hoàn lại (VNĐ)'}
                    </label>
                    <input
                      className="form-input tabular-nums"
                      placeholder="1.500.000"
                      value={voucherForm.amount}
                      onChange={(e) => setVoucherForm({ ...voucherForm, amount: formatMoneyInputValue(e.target.value) })}
                    />
                  </div>
                ) : (
                  <div className="form-group">
                    <label className="form-label">Chi nhánh nhận</label>
                    <input
                      className="form-input"
                      placeholder="VD: Chi nhánh Q.1"
                      value={voucherForm.branchName}
                      onChange={(e) => setVoucherForm({ ...voucherForm, branchName: e.target.value })}
                    />
                  </div>
                )}
              </div>
              {voucherModal !== 'branch_transfer' && (
                <div className="form-group">
                  <label className="form-label">Nhà cung cấp (NCC)</label>
                  <input
                    className="form-input"
                    placeholder="VD: Công ty Dược Liệu Minh Tâm"
                    value={voucherForm.partnerName}
                    onChange={(e) => setVoucherForm({ ...voucherForm, partnerName: e.target.value })}
                  />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Ghi chú / Số hóa đơn</label>
                <input
                  className="form-input"
                  placeholder="Số lô, lý do trả/chuyển..."
                  value={voucherForm.note}
                  onChange={(e) => setVoucherForm({ ...voucherForm, note: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Xác nhận cập nhật kho
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
