import React from 'react';

export default function CarrierLogo({ carrierId }) {
  switch (carrierId) {
    case 'EXPRESS_ALL':
      return (
        <svg viewBox="0 0 132 36" width="132" height="36" aria-label="Cổng Gộp All-in-One">
          <defs>
            <linearGradient id="allGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0066FF" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
          </defs>
          <rect x="0" y="3" width="30" height="30" rx="8" fill="url(#allGrad)" />
          <path d="M8 18h14M16 11l7 7-7 7" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <text x="38" y="17" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="800" fontSize="13" fill="#0F172A">All-in-One</text>
          <text x="38" y="29" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="600" fontSize="9.5" fill="#0066FF">6 Hãng • 1 Ví COD</text>
        </svg>
      );
    case 'VNPOST':
      return (
        <svg viewBox="0 0 132 36" width="132" height="36" aria-label="Vietnam Post">
          <path d="M4 12h26l-5 5H9l-5-5zm6 8h18l-5 5H15l-5-5z" fill="#F59E0B" />
          <path d="M23 7l10 5-9 10 3-8-4-7z" fill="#FBBF24" />
          <text x="38" y="18" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="800" fontSize="11.5" fill="#1E3A8A" letterSpacing="0.02em">VIETNAM</text>
          <text x="38" y="30" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="800" fontSize="12" fill="#D97706" letterSpacing="0.04em">POST</text>
        </svg>
      );
    case 'BEST':
      return (
        <svg viewBox="0 0 132 36" width="132" height="36" aria-label="BEST Express">
          <text x="2" y="20" fontFamily="Arial Black, sans-serif" fontWeight="900" fontSize="17" fill="#1E3A8A" letterSpacing="-0.5">BEST</text>
          <rect x="2" y="23" width="66" height="9" rx="2" fill="#DC2626" />
          <text x="9" y="30.5" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="800" fontSize="7.5" fill="#FFFFFF" letterSpacing="1.6">EXPRESS</text>
        </svg>
      );
    case 'SPX':
      return (
        <svg viewBox="0 0 132 36" width="132" height="36" aria-label="SPX Express">
          <text x="2" y="23" fontFamily="Arial Black, sans-serif" fontStyle="italic" fontWeight="900" fontSize="22" fill="#EE4D2D" letterSpacing="-1">SPX</text>
          <path d="M52 10h24l-4 4H52zm0 7h18l-3 3.5H52z" fill="#EE4D2D" opacity="0.85" />
          <text x="4" y="33" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="800" fontSize="8.5" fill="#EE4D2D" letterSpacing="2">EXPRESS</text>
        </svg>
      );
    case 'GHN':
      return (
        <svg viewBox="0 0 132 36" width="132" height="36" aria-label="GiaoHangNhanh">
          <rect x="0" y="6" width="24" height="24" rx="5" fill="#F26522" />
          <path d="M6 15h12v7H6z" fill="#fff" opacity="0.92" />
          <path d="M5 13l7-3 7 3" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <text x="30" y="18" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="800" fontSize="11" fill="#F26522">GiaoHangNhanh</text>
          <text x="30" y="28.5" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="600" fontSize="8.5" fill="#0284C7">Giao siêu nhanh • Thu hộ COD</text>
        </svg>
      );
    case 'GHTK':
      return (
        <svg viewBox="0 0 132 36" width="132" height="36" aria-label="GHTK">
          <circle cx="14" cy="18" r="12" fill="#069255" />
          <circle cx="11" cy="15" r="1.8" fill="#fff" />
          <circle cx="17" cy="15" r="1.8" fill="#fff" />
          <path d="M9.5 20.5c1.5 2.2 7.5 2.2 9 0" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" />
          <text x="32" y="24" fontFamily="Arial Black, sans-serif" fontWeight="900" fontSize="19" fill="#0F172A" letterSpacing="-0.5">GHTK</text>
        </svg>
      );
    case 'GRAB':
      return (
        <svg viewBox="0 0 132 36" width="132" height="36" aria-label="GrabExpress">
          <text x="2" y="19" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="900" fontSize="18" fill="#00B14F" letterSpacing="-0.5">Grab</text>
          <text x="2" y="31" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="700" fontSize="11" fill="#16A34A">Express</text>
        </svg>
      );
    case 'VTP':
      return (
        <svg viewBox="0 0 132 36" width="132" height="36" aria-label="Viettel Post">
          <text x="2" y="21" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="800" fontSize="19" fill="#E11D48" letterSpacing="-0.8">viettel</text>
          <text x="63" y="31" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="700" fontSize="11.5" fill="#475569">post</text>
        </svg>
      );
    case 'AHAMOVE':
      return (
        <svg viewBox="0 0 132 36" width="132" height="36" aria-label="Ahamove">
          <path d="M14 4L4 23h7l3-6 3 6h7L14 4z" fill="#F97316" />
          <text x="30" y="24" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="800" fontSize="15.5" fill="#0F172A" letterSpacing="-0.4">Ahamove</text>
        </svg>
      );
    case 'J&T':
      return (
        <svg viewBox="0 0 132 36" width="132" height="36" aria-label="J&T Express">
          <text x="2" y="24" fontFamily="Arial Black, sans-serif" fontWeight="900" fontSize="19" fill="#DC2626" letterSpacing="-0.8">J&amp;T</text>
          <text x="44" y="23" fontFamily="Be Vietnam Pro, sans-serif" fontStyle="italic" fontWeight="800" fontSize="12" fill="#475569">EXPRESS</text>
        </svg>
      );
    case 'GREENSM':
    default:
      return (
        <svg viewBox="0 0 132 36" width="132" height="36" aria-label="Xanh SM">
          <path d="M6 8l8 15L22 8h-5l-3 6-3-6H6z" fill="#0D9488" />
          <text x="28" y="21" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="800" fontSize="13.5" fill="#0F766E">GREEN SM</text>
          <text x="28" y="31" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="600" fontSize="8.5" fill="#0D9488">Giao nhanh xe điện</text>
        </svg>
      );
  }
}
