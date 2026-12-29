"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface QrCodeProps {
  value: string;
  size?: number;
  label?: string;
}

export function QrCode({ value, size = 160, label = "Deposit QR Code" }: QrCodeProps) {
  const [dataUrl, setDataUrl] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setError(false);
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      color: { dark: "#05070A", light: "#F8FAFC" },
      errorCorrectionLevel: "M",
    })
      .then((url) => { if (active) setDataUrl(url); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [value, size]);

  if (error) {
    return (
      <div
        className="flex items-center justify-center rounded-md bg-[#0B0F15] border border-[#1C2632] font-mono text-xs text-slate-400 text-center p-3"
        style={{ width: size, height: size }}
      >
        QR unavailable
      </div>
    );
  }

  return (
    <div
      className="rounded-lg bg-slate-50 p-2 inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      {dataUrl ? (
        <img src={dataUrl} alt={label} className="w-full h-full object-contain rounded" />
      ) : (
        <div className="w-full h-full animate-pulse bg-slate-200 rounded" />
      )}
    </div>
  );
}