import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

/**
 * Renders a scannable QR pass locally on the client using the `qrcode` library
 * (no external third-party QR image endpoint or data leakage).
 */
export default function NightlifeQrCode({ value, size = 180, className = '' }) {
  const [dataUrl, setDataUrl] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    if (!value) {
      setDataUrl('');
      return () => { active = false; };
    }
    QRCode.toDataURL(String(value), {
      width: size * 2,
      margin: 1,
      color: {
        dark: '#18181B',
        light: '#FFFFFF'
      }
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!value || error) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-[#ECECEF] bg-[#F8F9FA] text-[11px] font-mono text-[#686D76] p-3 text-center ${className}`}
        style={{ width: size, height: size }}
      >
        {value || 'QR Pending'}
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        className={`animate-pulse rounded-xl bg-[#F3F4F6] ${className}`}
        style={{ width: size, height: size }}
        aria-label="Generating QR code"
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={`QR gate pass for ${String(value).slice(0, 12)}`}
      width={size}
      height={size}
      className={`rounded-xl bg-white p-1.5 border border-[#ECECEF] object-contain select-none ${className}`}
    />
  );
}

