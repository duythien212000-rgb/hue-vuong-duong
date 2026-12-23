import React, { useEffect, useState } from 'react';
import { Camera, CheckCircle2, Palette, RotateCcw, Save, Sparkles } from 'lucide-react';
import { APP_THEMES, applyTheme, compressImageFile, getSavedThemeId } from '../data/store';

export default function ThemeTab({ settings, defaultLogo, onSaveSettings }) {
  const [activeTheme, setActiveTheme] = useState(() => getSavedThemeId());
  const [saving, setSaving] = useState(false);
  const [brandForm, setBrandForm] = useState({
    shopName: settings?.shopName || '',
    slogan: settings?.slogan || '',
    customLogo: settings?.customLogo || '',
  });

  useEffect(() => {
    setBrandForm({
      shopName: settings?.shopName || '',
      slogan: settings?.slogan || '',
      customLogo: settings?.customLogo || '',
    });
  }, [settings?.shopName, settings?.slogan, settings?.customLogo]);

  const handleSelectTheme = (id) => {
    const next = applyTheme(id);
    setActiveTheme(next);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setBrandForm((prev) => ({ ...prev, customLogo: dataUrl }));
    } catch {
      alert('Không thể đọc tệp ảnh logo.');
    }
  };

  const handleSaveBrand = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSaveSettings?.({
        shopName: brandForm.shopName.trim() || settings?.shopName || 'Nhà thuốc Đông y',
        slogan: brandForm.slogan.trim(),
        customLogo: brandForm.customLogo || '',
      });
    } finally {
      setSaving(false);
    }
  };

  const current = APP_THEMES.find((t) => t.id === activeTheme) || APP_THEMES[0];
  const previewLogo = brandForm.customLogo || defaultLogo;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Chủ đề &amp; Giao diện</h2>
          <p className="page-subtitle">
            Tùy chỉnh Logo, Slogan cửa hàng &amp; bảng màu sáng sang trọng (tối đa 3 màu cho mỗi giao diện)
          </p>
        </div>
      </div>

      <div className="two-col-grid">
        {/* Left: Color Themes */}
        <div className="card">
          <h3 style={{ margin: '0 0 12px', fontSize: 16.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Palette size={18} color="var(--brand-primary)" /> Bảng màu giao diện
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {APP_THEMES.map((t) => {
              const isSelected = activeTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTheme(t.id)}
                  style={{
                    textAlign: 'left',
                    padding: '14px',
                    borderRadius: 'var(--radius-md)',
                    border: isSelected ? `2px solid ${t.colors[1]}` : '1px solid var(--border-hairline)',
                    background: isSelected ? t.colors[0] : 'var(--bg-surface)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {t.colors.map((hex) => (
                        <span
                          key={hex}
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            background: hex,
                            border: '1px solid rgba(0,0,0,0.12)',
                          }}
                        />
                      ))}
                    </div>
                    {isSelected && <CheckCircle2 size={17} color={t.colors[1]} />}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>{t.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>{t.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Logo & Slogan Editor + Live Preview */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form className="card" onSubmit={handleSaveBrand}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={18} color="var(--brand-accent)" /> Sửa Logo &amp; Slogan
            </h3>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
              <img
                src={previewLogo}
                alt="Logo cửa hàng"
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  objectFit: 'cover',
                  border: '1px solid var(--border-hairline)',
                  boxShadow: 'var(--shadow-xs)',
                  flexShrink: 0,
                }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', width: 'fit-content' }}>
                  <Camera size={15} /> Đổi ảnh Logo
                  <input type="file" accept="image/*" hidden onChange={handleLogoUpload} />
                </label>
                {brandForm.customLogo && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ width: 'fit-content', padding: '2px 6px', fontSize: 12, color: 'var(--text-muted)' }}
                    onClick={() => setBrandForm((p) => ({ ...p, customLogo: '' }))}
                  >
                    <RotateCcw size={12} /> Dùng lại logo mặc định
                  </button>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Tên cửa hàng / Doanh nghiệp</label>
              <input
                className="form-input"
                value={brandForm.shopName}
                onChange={(e) => setBrandForm((p) => ({ ...p, shopName: e.target.value }))}
                placeholder="VD: Cửa hàng Minh Tâm"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Câu Slogan</label>
              <input
                className="form-input"
                value={brandForm.slogan}
                onChange={(e) => setBrandForm((p) => ({ ...p, slogan: e.target.value }))}
                placeholder="VD: Giải pháp bán hàng, kho vận & tài chính toàn diện"
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={saving}>
              <Save size={16} /> {saving ? 'Đang lưu...' : 'Lưu Logo & Slogan'}
            </button>
          </form>

          <div className="card">
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Xem trước chủ đề: <strong>{current.name}</strong>
            </div>
            <div style={{ background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)', padding: 14, border: '1px solid var(--border-hairline)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <img src={previewLogo} alt="" style={{ width: 34, height: 34, borderRadius: 9, objectFit: 'cover' }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--brand-primary)' }}>
                    {brandForm.shopName || 'Quản lý bán hàng thông minh'}
                  </div>
                  <div style={{ fontSize: 11.5, fontStyle: 'italic', color: 'var(--brand-accent)' }}>
                    {brandForm.slogan || 'Giải pháp bán hàng, kho vận & tài chính toàn diện'}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                  Nút chính
                </button>
                <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                  Nút phụ
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
