import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Download,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { formatVND, parseBankSmsLines } from '../data/store';

const SAMPLE_MESSAGES = [
  {
    label: 'Vietcombank',
    text: 'SD TK 9866606791 +450,000VND luc 21-12-2026 08:15:10. SD 18,450,000VND. Ref FT2635501928 NGUYEN THI LAN chuyen tien thuoc thang bo khi huyet',
  },
  {
    label: 'Techcombank',
    text: 'Techcombank: +850,000 VND vao TK. CT tu 1903829102 TRAN VAN MINH toi 9866606791 - Thanh toan don thuoc xuong khop',
  },
  {
    label: 'MB Bank',
    text: 'MBBank: TK +1,200,000VND luc 21/12 09:05. ND: LE THU HA chuyen khoan Hue Vuong Duong',
  },
];

export default function BankSyncTab({
  user,
  settings,
  transfers,
  onAddParsedTransfers,
  onNavigate,
  onRegenerateWebhookToken,
  onTestWebhook,
  onCopy,
}) {
  const [rawText, setRawText] = useState('');
  const [edits, setEdits] = useState({});
  const [saving, setSaving] = useState(false);
  const [phonePlatform, setPhonePlatform] = useState('iphone');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [clipboardError, setClipboardError] = useState('');

  const webhookUrl = user
    ? `${window.location.origin}/api/webhook/bank/${user.uid}`
    : '';
  const quickWebhookUrl = user && settings.webhookToken
    ? `${window.location.origin}/api/webhook/quick/${user.uid}/${settings.webhookToken}`
    : '';
  const androidDeepLink = user && settings.webhookToken
    ? `hvdnoti://config?url=${encodeURIComponent(webhookUrl)}&token=${encodeURIComponent(settings.webhookToken)}`
    : '';

  const parsedItems = useMemo(() => {
    const base = parseBankSmsLines(rawText);
    return base.map((item) => {
      const patch = edits[item.id] || {};
      const merged = { ...item, ...patch };
      const isDuplicate = transfers.some(
        (t) =>
          (merged.bankRef && t.bankRef && t.bankRef === merged.bankRef) ||
          (Number(t.amount) === Number(merged.amount) &&
            t.transferContent &&
            merged.transferContent &&
            t.transferContent.trim().toLowerCase() === merged.transferContent.trim().toLowerCase())
      );
      return { ...merged, isDuplicate };
    });
  }, [rawText, edits, transfers]);

  const validItems = parsedItems.filter((i) => i.valid && !i.isDuplicate);
  const validTotal = validItems.reduce((s, i) => s + (Number(i.amount) || 0), 0);

  const handlePasteFromClipboard = async () => {
    setClipboardError('');
    try {
      if (!navigator.clipboard?.readText) {
        setClipboardError('Trình duyệt không hỗ trợ đọc tự động. Vui lòng nhấn giữ ô bên dưới rồi chọn Dán (Paste).');
        return;
      }
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        setClipboardError('Bộ nhớ tạm đang trống. Hãy sao chép (Copy) tin nhắn ngân hàng trước.');
        return;
      }
      setRawText((prev) => (prev.trim() ? `${prev.trim()}\n${text.trim()}` : text.trim()));
    } catch {
      setClipboardError('Trình duyệt chưa cấp quyền đọc bộ nhớ tạm. Bạn hãy chạm vào ô bên dưới và chọn Dán (Paste).');
    }
  };

  const handleSaveSingle = async (item) => {
    if (!item.valid || saving) return;
    setSaving(true);
    try {
      await onAddParsedTransfers([item]);
      const remaining = rawText
        .split(/\r?\n+/)
        .filter((l) => l.trim() && l.trim() !== item.raw.trim())
        .join('\n');
      setRawText(remaining);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAll = async () => {
    if (!validItems.length || saving) return;
    setSaving(true);
    try {
      await onAddParsedTransfers(validItems);
      setRawText('');
      setEdits({});
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Đọc tin nhắn Chuyển khoản</h2>
          <p className="page-subtitle">
            Thay thế hoàn toàn MacroDroid — Dán tin nhắn biến động số dư để app tự bóc tách số tiền, tên khách và cộng vào Tiền vào TK
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onNavigate('bank')}
        >
          Xem sổ Tiền vào TK <ArrowRight size={15} />
        </button>
      </div>

      <div className="card" style={{ marginBottom: 16, border: '1px solid var(--brand-primary)', background: '#F6FBF7' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={20} color="var(--brand-primary)" />
            <span style={{ fontWeight: 700, fontSize: 15.5, color: 'var(--brand-primary)' }}>
              Tự động cộng tiền từ Điện thoại (iPhone &amp; Android)
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${phonePlatform === 'iphone' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPhonePlatform('iphone')}
            >
              iPhone (iOS)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${phonePlatform === 'android' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPhonePlatform('android')}
            >
              Android (.APK)
            </button>
          </div>
        </div>

        {phonePlatform === 'iphone' ? (
          <div style={{ background: '#fff', padding: 12, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-hairline)', fontSize: 13, color: 'var(--text-secondary)' }}>
            <div style={{ fontWeight: 700, color: 'var(--brand-primary)', marginBottom: 6 }}>
              Tối giản cho iPhone (không cần Headers, không cần JSON):
            </div>
            <ol style={{ margin: '0 0 10px', paddingLeft: 18, lineHeight: 1.65 }}>
              <li>Mở app <strong>Phím tắt → Tự động hóa → + → Tin nhắn</strong> → chỉ điền <em>Tin nhắn chứa</em> <code>VND</code> (bỏ trống Người gửi) → chọn <strong>Chạy ngay lập tức</strong> → <strong>Tiếp → Tạo phím tắt mới</strong>.</li>
              <li>Chọn tác vụ <strong>Lấy nội dung của URL</strong> → dán <strong>Link 1 chạm cho iPhone</strong> bên dưới vào ô <code>URL</code>.</li>
              <li>Bấm mũi tên <strong>&gt;</strong> bên cạnh: đổi <strong>Phương thức</strong> thành <code>POST</code> → <strong>Phần nội dung yêu cầu</strong> chọn <code>Tệp</code> → chạm chọn <strong>Đầu vào phím tắt</strong> → bấm <strong>Xong</strong>!</li>
            </ol>
            {user && quickWebhookUrl && (
              <div style={{ background: '#F6FBF7', padding: 10, borderRadius: 'var(--radius-sm)', border: '1px solid var(--brand-primary)' }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--brand-primary)' }}>Link 1 chạm cho iPhone (đã gắn sẵn mã bảo mật)</div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
                  <code style={{ fontSize: 11.5, wordBreak: 'break-all', color: 'var(--text-primary)' }}>{quickWebhookUrl}</code>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onCopy(quickWebhookUrl, 'Đã sao chép Link 1 chạm cho iPhone')}
                  >
                    <Copy size={14} /> Sao chép
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              <strong>Chỉ 2 bước trên Android (tự động 100%, không cần copy-paste):</strong>
              <ol style={{ margin: '4px 0 0', paddingLeft: 18, lineHeight: 1.6 }}>
                <li>Bấm <strong>1. Tải App Android (.APK)</strong> bên dưới để cài đặt → mở app bấm nút <em>Cấp quyền Đọc thông báo</em>.</li>
                <li>Quay lại đây bấm nút <strong>2. Tự động điền cấu hình (1 chạm)</strong> là app Android tự điền sẵn Link &amp; Mã bảo mật và kích hoạt ngay!</li>
              </ol>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <a
                href="/HueVuongDuong-DocCK.apk"
                download="HueVuongDuong-DocCK.apk"
                className="btn btn-primary"
                style={{ textDecoration: 'none' }}
              >
                <Download size={16} /> 1. Tải App Android (.APK)
              </a>
              {androidDeepLink && (
                <a
                  href={androidDeepLink}
                  className="btn btn-secondary"
                  style={{ textDecoration: 'none' }}
                >
                  <Zap size={16} /> 2. Tự động điền cấu hình (1 chạm)
                </a>
              )}
            </div>
          </div>
        )}

        {user && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10, marginTop: 12 }}>
            <div style={{ background: '#fff', padding: 10, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)' }}>Link Webhook</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
                <code style={{ fontSize: 12, wordBreak: 'break-all', color: 'var(--brand-primary)' }}>{webhookUrl}</code>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onCopy(webhookUrl, 'Đã sao chép Link Webhook')}
                >
                  <Copy size={14} />
                </button>
              </div>
            </div>
            <div style={{ background: '#fff', padding: 10, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)' }}>Mã bảo mật (x-webhook-secret)</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
                <code style={{ fontSize: 12, wordBreak: 'break-all', color: 'var(--text-primary)' }}>
                  {settings.webhookToken || 'Đang tạo...'}
                </code>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onCopy(settings.webhookToken || '', 'Đã sao chép Mã bảo mật')}
                >
                  <Copy size={14} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageSquareText size={20} color="var(--brand-primary)" />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15.5, color: 'var(--text-primary)' }}>
                Dán tin nhắn / thông báo ngân hàng (hỗ trợ nhiều dòng cùng lúc)
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Hỗ trợ Vietcombank, Techcombank, MB, BIDV, VietinBank, ACB, TPBank, VPBank, MoMo...
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handlePasteFromClipboard}
          >
            <ClipboardPaste size={16} /> Dán từ Bộ nhớ tạm (1 chạm)
          </button>
        </div>

        {clipboardError && (
          <div
            style={{
              marginBottom: 10,
              padding: '8px 12px',
              borderRadius: 'var(--radius-sm)',
              background: '#FEF3C7',
              color: '#92400E',
              fontSize: 12.5,
            }}
          >
            {clipboardError}
          </div>
        )}

        <textarea
          className="input"
          rows={5}
          placeholder="Ví dụ: SD TK 9866606791 +450,000VND luc 21-12-2026 08:15. Ref NGUYEN THI LAN chuyen tien thuoc thang..."
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          style={{ width: '100%', fontFamily: 'inherit', fontSize: 13.5, resize: 'vertical' }}
        />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Mẫu thử nhanh:</span>
            {SAMPLE_MESSAGES.map((s) => (
              <button
                key={s.label}
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  setRawText((prev) => (prev.trim() ? `${prev.trim()}\n${s.text}` : s.text))
                }
              >
                <Sparkles size={13} /> + {s.label}
              </button>
            ))}
          </div>

          {rawText.trim() && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--danger)' }}
              onClick={() => {
                setRawText('');
                setEdits({});
              }}
            >
              <Trash2 size={14} /> Xóa ô nhập
            </button>
          )}
        </div>
      </div>

      {parsedItems.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                Kết quả nhận diện ({validItems.length}/{parsedItems.length} giao dịch hợp lệ)
              </h3>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                Tổng tiền sắp cộng: <strong style={{ color: 'var(--brand-primary)' }}>{formatVND(validTotal)}</strong>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!validItems.length || saving}
              onClick={handleSaveAll}
            >
              <CheckCircle2 size={16} />
              {saving ? 'Đang lưu...' : `Cộng tất cả (${validItems.length}) vào Tiền vào TK`}
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {parsedItems.map((item) => (
              <div
                key={item.id}
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-md)',
                  border: `1px solid ${
                    item.isDuplicate
                      ? '#F59E0B'
                      : item.valid
                        ? 'var(--brand-primary)'
                        : 'var(--border-hairline)'
                  }`,
                  background: item.valid ? '#FAFDFB' : '#FEF2F2',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                      {item.valid ? (
                        <span className="badge badge-success">
                          +{formatVND(item.amount)}
                        </span>
                      ) : (
                        <span className="badge" style={{ background: '#FEE2E2', color: '#B91C1C' }}>
                          {item.isDebit ? 'Giao dịch trừ tiền (Bỏ qua)' : 'Chưa đọc được số tiền'}
                        </span>
                      )}
                      {item.senderBank && (
                        <span className="badge badge-info">{item.senderBank}</span>
                      )}
                      {item.isDuplicate && (
                        <span className="badge" style={{ background: '#FEF3C7', color: '#92400E', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <AlertTriangle size={12} /> Đã có trong sổ (Có thể trùng)
                        </span>
                      )}
                    </div>

                    {item.valid && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8, marginTop: 8 }}>
                        <div>
                          <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>
                            Khách hàng / Người chuyển
                          </label>
                          <input
                            className="input"
                            value={item.customerName}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [item.id]: { ...(prev[item.id] || {}), customerName: e.target.value },
                              }))
                            }
                            style={{ padding: '6px 10px', fontSize: 13 }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>
                            Bài thuốc / Ghi chú
                          </label>
                          <input
                            className="input"
                            value={item.serviceName}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [item.id]: { ...(prev[item.id] || {}), serviceName: e.target.value },
                              }))
                            }
                            style={{ padding: '6px 10px', fontSize: 13 }}
                          />
                        </div>
                      </div>
                    )}

                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 6, wordBreak: 'break-word' }}>
                      Tin gốc: {item.raw}
                    </div>
                  </div>

                  {item.valid && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={saving}
                      onClick={() => handleSaveSingle(item)}
                    >
                      <Check size={14} /> Cộng đơn này
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Optional collapsible webhook section for advanced users */}
      <div className="card" style={{ background: '#FBFDFB' }}>
        <button
          type="button"
          className="btn btn-ghost"
          style={{ width: '100%', justifyContent: 'space-between', padding: 0 }}
          onClick={() => setShowAdvanced((v) => !v)}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14.5 }}>
            <ShieldCheck size={18} color="var(--brand-primary)" />
            Kết nối Webhook tự động nâng cao (SePay / Casso / Phím tắt iPhone)
          </span>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            {showAdvanced ? 'Thu gọn ▲' : 'Mở rộng ▼'}
          </span>
        </button>

        {showAdvanced && user && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
            <div style={{ background: '#fff', padding: 10, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)' }}>Link nhận Webhook (URL POST)</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
                <code style={{ fontSize: 12, wordBreak: 'break-all', color: 'var(--brand-primary)' }}>{webhookUrl}</code>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onCopy(webhookUrl, 'Đã sao chép Link nhận thông báo')}
                >
                  <Copy size={14} />
                </button>
              </div>
            </div>

            <div style={{ background: '#fff', padding: 10, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-hairline)' }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)' }}>Mã bảo mật (Header: x-webhook-secret)</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
                <code style={{ fontSize: 12, wordBreak: 'break-all', color: 'var(--text-primary)' }}>
                  {settings.webhookToken || 'Đang tạo...'}
                </code>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onCopy(settings.webhookToken || '', 'Đã sao chép Mã bảo mật')}
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={onRegenerateWebhookToken}
                    title="Tạo mã mới"
                  >
                    <RefreshCw size={14} />
                  </button>
                </div>
              </div>
            </div>

            <button type="button" className="btn btn-secondary btn-sm" onClick={onTestWebhook}>
              <Zap size={15} /> Thử gửi 1 giao dịch mẫu vào Tiền vào TK
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
