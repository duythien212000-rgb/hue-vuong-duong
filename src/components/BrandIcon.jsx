import React from 'react';

export default function BrandIcon({ brand, size = 20 }) {
  const s = size;
  switch (brand) {
    case 'pos':
      return (
        <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#0088FF" />
          <path d="M5.5 9.5L7 6.5h10l1.5 3a2 2 0 01-3.3 1.5 2 2 0 01-3.2 0 2 2 0 01-3.2 0 2 2 0 01-3.3-1.5z" fill="#fff" />
          <path d="M7 12.5v5h3.5v-3h3v3H17v-5" fill="#fff" opacity="0.95" />
        </svg>
      );
    case 'website':
      return (
        <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#10B981" />
          <rect x="5" y="6" width="14" height="12" rx="2" fill="none" stroke="#fff" strokeWidth="1.8" />
          <path d="M5 9.5h14" stroke="#fff" strokeWidth="1.6" />
          <circle cx="8" cy="14" r="1.4" fill="#fff" />
          <path d="M11 14h5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#111827" />
          <path d="M6.5 9.5h11l-.9 8.5a1.5 1.5 0 01-1.5 1.3H8.9a1.5 1.5 0 01-1.5-1.3L6.5 9.5z" fill="#fff" />
          <path d="M9.5 9.5a2.5 2.5 0 015 0" stroke="#fff" strokeWidth="1.6" fill="none" />
          <path d="M13 11.2v4.3a1.7 1.7 0 11-1.4-1.67v1.1a.65.65 0 10.65.65V11.2h.95c.35.95 1.15 1.4 1.9 1.45v.95c-.8-.05-1.45-.35-2.1-.9z" fill="#EE1D52" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#1877F2" />
          <path d="M15.4 12.8l.45-2.9h-2.8V8.05c0-.8.38-1.57 1.63-1.57H16V4.03S14.84 3.8 13.73 3.8C11.4 3.8 9.9 5.2 9.9 7.75V9.9H7.3v2.9h2.6V20h3.15v-7.2h2.35z" fill="#fff" />
        </svg>
      );
    case 'lazada':
      return (
        <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
          <defs>
            <linearGradient id="lazHeart" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FF6E40" />
              <stop offset="100%" stopColor="#E11D48" />
            </linearGradient>
          </defs>
          <rect width="24" height="24" rx="6" fill="#0F146D" />
          <path d="M12 18.2l-5.8-4.1c-1.5-1.1-1.7-3.4-.4-4.7 1.2-1.2 3.1-1.1 4.2.1L12 11.4l2-1.9c1.1-1.2 3-1.3 4.2-.1 1.3 1.3 1.1 3.6-.4 4.7L12 18.2z" fill="url(#lazHeart)" />
          <text x="12" y="14.2" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="5.2" fill="#fff">Laz</text>
        </svg>
      );
    case 'shopee':
      return (
        <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#EE4D2D" />
          <path d="M6.8 9.2h10.4l-.8 9a1.4 1.4 0 01-1.4 1.3H9a1.4 1.4 0 01-1.4-1.3l-.8-9z" fill="#fff" />
          <path d="M9.4 9.2a2.6 2.6 0 015.2 0" stroke="#fff" strokeWidth="1.6" fill="none" />
          <text x="12" y="16.5" textAnchor="middle" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="800" fontSize="7.5" fill="#EE4D2D">S</text>
        </svg>
      );
    case 'tiki':
      return (
        <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#1A94FF" />
          <text x="12" y="15.2" textAnchor="middle" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="900" fontSize="7.8" fill="#fff" letterSpacing="-0.3">TIKI</text>
          <path d="M8.5 8.5c0-.8.7-1.4 1.5-1.4s1.5.6 1.5 1.4M12.5 8.5c0-.8.7-1.4 1.5-1.4s1.5.6 1.5 1.4" stroke="#fff" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'zalo':
      return (
        <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#0068FF" />
          <rect x="4.5" y="5" width="15" height="12.5" rx="5" fill="#fff" />
          <path d="M7.5 17l-1.5 2.4 3.4-1.4z" fill="#fff" />
          <text x="12" y="13.5" textAnchor="middle" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="900" fontSize="5.8" fill="#0068FF">Zalo</text>
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
          <defs>
            <linearGradient id="igGrad" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="50%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
          <rect width="24" height="24" rx="6" fill="url(#igGrad)" />
          <rect x="5.5" y="5.5" width="13" height="13" rx="3.8" fill="none" stroke="#fff" strokeWidth="1.7" />
          <circle cx="12" cy="12" r="3" fill="none" stroke="#fff" strokeWidth="1.7" />
          <circle cx="15.8" cy="8.2" r="1" fill="#fff" />
        </svg>
      );
    case 'invoice':
      return (
        <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#16A34A" />
          <path d="M7.5 6h6.8L17 8.7V18H7.5V6z" fill="#fff" />
          <path d="M9.5 11h5M9.5 13.8h5M9.5 16h3" stroke="#16A34A" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'accounting':
    default:
      return (
        <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#2563EB" />
          <rect x="6" y="5.5" width="12" height="13" rx="2" fill="#fff" />
          <rect x="8" y="7.5" width="8" height="2.6" rx="0.6" fill="#2563EB" />
          <circle cx="9" cy="12.5" r="1" fill="#2563EB" />
          <circle cx="12" cy="12.5" r="1" fill="#2563EB" />
          <circle cx="15" cy="12.5" r="1" fill="#2563EB" />
          <circle cx="9" cy="15.5" r="1" fill="#2563EB" />
          <circle cx="12" cy="15.5" r="1" fill="#2563EB" />
          <circle cx="15" cy="15.5" r="1" fill="#2563EB" />
        </svg>
      );
  }
}
