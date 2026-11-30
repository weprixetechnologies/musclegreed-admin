'use client';

import React from 'react';
import { Dumbbell, MapPin, ShieldCheck, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';

/**
 * Generates self-contained, print-optimized HTML string for standard A4 paper (210mm x 297mm).
 * Zero external CSS or network dependencies needed for instant, isolated printing.
 */
export function generatePosterHtml(qrSettings) {
  const token = qrSettings?.qrToken || 'MG-ATT-SCANNER';
  const qrImage = qrSettings?.qrImageData || '';
  const locationName = qrSettings?.locationName || 'MuscleGreed Main Facility';
  const radius = qrSettings?.geofenceRadiusMeters || 100;
  const attendanceUrl = qrSettings?.attendanceUrl || `https://adminmuscle.weprixe.in/attendance?token=${token}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>MuscleGreed - Official A4 Attendance Scanner Poster</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 210mm;
      height: 297mm;
      background: #ffffff;
      color: #09090b;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      overflow: hidden;
    }
    .a4-sheet {
      width: 210mm;
      height: 297mm;
      max-width: 210mm;
      max-height: 297mm;
      padding: 12mm 16mm 10mm 16mm;
      margin: 0 auto;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      background: #ffffff;
      border: 8px solid #000000;
    }
    .inner-gold-border {
      position: absolute;
      top: 4mm;
      left: 4mm;
      right: 4mm;
      bottom: 4mm;
      border: 2px solid #f59e0b;
      pointer-events: none;
      border-radius: 4px;
    }
    .header {
      text-align: center;
      padding-bottom: 4mm;
      border-bottom: 3.5px solid #000000;
      position: relative;
      z-index: 1;
    }
    .brand-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      margin-bottom: 4px;
    }
    .brand-icon {
      width: 44px;
      height: 44px;
      background: #000000;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #f59e0b;
      box-shadow: 0 4px 10px rgba(0,0,0,0.15);
    }
    .brand-icon svg {
      width: 26px;
      height: 26px;
      stroke: #f59e0b;
      fill: none;
      stroke-width: 2.2;
    }
    .brand-title-wrap {
      text-align: left;
    }
    .brand-title {
      font-size: 34px;
      font-weight: 900;
      letter-spacing: -1px;
      text-transform: uppercase;
      line-height: 1;
      margin: 0;
      color: #000000;
    }
    .brand-title span {
      color: #d97706;
    }
    .brand-subtitle {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 2.5px;
      text-transform: uppercase;
      color: #4b5563;
      margin-top: 3px;
      display: block;
    }
    .badge-pill {
      display: inline-block;
      margin-top: 6px;
      background: #000000;
      color: #ffffff;
      padding: 5px 20px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    .badge-sub {
      font-size: 11px;
      color: #6b7280;
      font-weight: 600;
      margin-top: 4px;
    }
    .qr-section {
      text-align: center;
      padding: 3mm 0 1mm 0;
      position: relative;
      z-index: 1;
    }
    .qr-frame {
      display: inline-block;
      padding: 12px;
      background: #ffffff;
      border: 4px solid #000000;
      border-radius: 20px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.1);
      margin-bottom: 8px;
    }
    .qr-img {
      width: 240px;
      height: 240px;
      display: block;
      object-fit: contain;
    }
    .scan-tagline {
      font-size: 13.5px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #000000;
      margin: 0 0 5px 0;
    }
    .token-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #f3f4f6;
      border: 1.5px solid #d1d5db;
      padding: 4px 14px;
      border-radius: 8px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      font-weight: 700;
      color: #111827;
      margin-bottom: 3px;
    }
    .url-text {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 10px;
      color: #4b5563;
      margin: 2px 0 0 0;
      word-break: break-all;
    }
    .instructions-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      padding: 10px 14px;
      background: #f9fafb;
      border: 2px solid #e5e7eb;
      border-radius: 12px;
      position: relative;
      z-index: 1;
    }
    .instruction-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .step-title {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      color: #111827;
    }
    .step-num {
      width: 18px;
      height: 18px;
      background: #000000;
      color: #ffffff;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 800;
      flex-shrink: 0;
    }
    .step-desc {
      font-size: 10px;
      line-height: 1.35;
      color: #4b5563;
      margin: 0;
      padding-left: 24px;
    }
    .notice-box {
      background: #fffbeb;
      border: 1.5px solid #fcd34d;
      border-radius: 10px;
      padding: 7px 14px;
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 10px;
      color: #92400e;
      line-height: 1.3;
      position: relative;
      z-index: 1;
    }
    .notice-box strong {
      font-weight: 800;
      text-transform: uppercase;
    }
    .footer {
      border-top: 2px solid #e5e7eb;
      padding-top: 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 9.5px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      color: #6b7280;
      position: relative;
      z-index: 1;
    }
    .footer-left {
      display: flex;
      align-items: center;
      gap: 4px;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="a4-sheet">
    <div class="inner-gold-border"></div>

    <!-- Header -->
    <div class="header">
      <div class="brand-row">
        <div class="brand-icon">
          <svg viewBox="0 0 24 24">
            <path d="m6.5 6.5 11 11" />
            <path d="m21 21-1-1" />
            <path d="m3 3 1 1" />
            <path d="m18 22 4-4" />
            <path d="m2 6 4-4" />
            <path d="m3 10 7-7" />
            <path d="m14 21 7-7" />
          </svg>
        </div>
        <div class="brand-title-wrap">
          <h1 class="brand-title">MUSCLE<span>GREED</span></h1>
          <span class="brand-subtitle">ELITE GYM &bull; ATHLETIC CLUB</span>
        </div>
      </div>
      <div>
        <span class="badge-pill">OFFICIAL ATTENDANCE PUNCH STATION</span>
        <div class="badge-sub">Trainers, Receptionists &amp; Members &bull; Check-IN / Check-OUT</div>
      </div>
    </div>

    <!-- QR Section -->
    <div class="qr-section">
      <div class="qr-frame">
        ${qrImage ? `<img src="${qrImage}" alt="Attendance QR Code" class="qr-img" />` : '<div style="width:240px;height:240px;display:flex;align-items:center;justify-content:center;font-size:12px;color:#9ca3af;">Generating QR...</div>'}
      </div>
      <p class="scan-tagline">POINT CAMERA OR STAFF SCANNER TO PUNCH</p>
      <div>
        <div class="token-pill">
          <span>&#128274; Security Token: ${token}</span>
        </div>
        <p class="url-text">Direct Scanner Link: ${attendanceUrl}</p>
      </div>
    </div>

    <!-- 4 Step Instructions -->
    <div class="instructions-grid">
      <div class="instruction-item">
        <div class="step-title">
          <span class="step-num">1</span>
          <span>Open Scanner</span>
        </div>
        <p class="step-desc">
          Scan using any mobile camera or the <strong>Camera Scanner</strong> button inside your staff portal.
        </p>
      </div>

      <div class="instruction-item">
        <div class="step-title">
          <span class="step-num">2</span>
          <span>Quick Login</span>
        </div>
        <p class="step-desc">
          Log in with your Trainer / Receptionist credentials (or Member phone) if not already logged in.
        </p>
      </div>

      <div class="instruction-item">
        <div class="step-title">
          <span class="step-num">3</span>
          <span>GPS Geofence</span>
        </div>
        <p class="step-desc">
          Allow device location. Punches are verified and only accepted within official gym premises.
        </p>
      </div>

      <div class="instruction-item">
        <div class="step-title">
          <span class="step-num">4</span>
          <span>Auto IN / OUT</span>
        </div>
        <p class="step-desc">
          First scan punches IN, next scan punches OUT. Your daily worked hours accumulate automatically.
        </p>
      </div>
    </div>

    <!-- Security Notice -->
    <div class="notice-box">
      <span>&#9888;&#65039;</span>
      <div>
        <strong>Geofence Enforced:</strong> Remote or proxy punches outside the gym facility are automatically rejected.
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <div class="footer-left">
        <span>&#128205; Location: ${locationName} (Radius: ${radius}m)</span>
      </div>
      <div>Official MuscleGreed Document &bull; Standard A4 Printout</div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Triggers printing using an invisible iframe containing ONLY the pure A4 poster HTML.
 * Completely isolates the print dialog from the surrounding web UI.
 */
export function printPosterIframe(qrSettings) {
  if (typeof window === 'undefined') return;

  // Clean up any existing iframe
  const existingFrame = document.getElementById('poster-print-iframe');
  if (existingFrame) {
    existingFrame.remove();
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'poster-print-iframe';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(generatePosterHtml(qrSettings));
  doc.close();

  const executePrint = () => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (e) {
      console.error('Error triggering iframe print:', e);
      window.print();
    }
    setTimeout(() => {
      if (iframe && iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 2000);
  };

  const img = doc.querySelector('img');
  if (img && !img.complete) {
    img.onload = executePrint;
    img.onerror = executePrint;
  } else {
    setTimeout(executePrint, 250);
  }
}

/**
 * React Component for rendering the pixel-perfect visual poster preview on screen
 */
export function PosterVisual({ qrSettings }) {
  const token = qrSettings?.qrToken || 'MG-ATT-SCANNER';
  const qrImage = qrSettings?.qrImageData || '';
  const locationName = qrSettings?.locationName || 'MuscleGreed Main Facility';
  const radius = qrSettings?.geofenceRadiusMeters || 100;
  const attendanceUrl = qrSettings?.attendanceUrl || `https://adminmuscle.weprixe.in/attendance?token=${token}`;

  return (
    <div
      id="printable-a4-sheet"
      className="mx-auto bg-white text-zinc-950 rounded-xl border-8 border-black shadow-2xl relative p-8 sm:p-12 flex flex-col justify-between"
      style={{
        width: '100%',
        maxWidth: '720px',
        aspectRatio: '1 / 1.414',
      }}
    >
      {/* Gold Inner Border */}
      <div className="absolute inset-2 sm:inset-3 border-2 border-amber-500 rounded pointer-events-none" />

      {/* Header */}
      <div className="text-center pb-4 border-b-4 border-black relative z-10">
        <div className="flex items-center justify-center gap-3 mb-1.5">
          <div className="w-11 h-11 rounded-xl bg-black text-amber-400 flex items-center justify-center shadow-md">
            <Dumbbell className="w-6 h-6" />
          </div>
          <div className="text-left">
            <h1 className="text-3xl font-black uppercase tracking-tight text-black leading-none">
              MUSCLE<span className="text-amber-500">GREED</span>
            </h1>
            <span className="text-[10px] font-bold tracking-widest text-zinc-600 uppercase block mt-0.5">
              ELITE GYM &bull; ATHLETIC CLUB
            </span>
          </div>
        </div>

        <div className="pt-1">
          <span className="inline-block px-4 py-1 rounded-full bg-black text-white font-mono font-bold text-xs uppercase tracking-wider">
            OFFICIAL ATTENDANCE PUNCH STATION
          </span>
          <p className="text-[11px] text-zinc-600 font-medium mt-1">
            Trainers, Receptionists &bull; Check-IN / Check-OUT
          </p>
        </div>
      </div>

      {/* QR Code Center Stage */}
      <div className="py-4 text-center relative z-10 flex flex-col items-center justify-center">
        <div className="p-3 bg-white border-4 border-black rounded-2xl shadow-lg inline-block mb-2">
          {qrImage ? (
            <img
              src={qrImage}
              alt="Attendance QR Code"
              className="w-56 h-56 sm:w-64 sm:h-64 object-contain mx-auto"
            />
          ) : (
            <div className="w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center bg-zinc-100 text-zinc-400 font-mono text-xs">
              Loading QR...
            </div>
          )}
        </div>

        <p className="text-xs sm:text-sm font-black uppercase tracking-wide text-zinc-950 mb-1">
          POINT CAMERA OR STAFF SCANNER TO PUNCH
        </p>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-zinc-100 border border-zinc-300 rounded-md text-[11px] font-mono text-zinc-800">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Security Token: {token}</span>
        </div>

        {attendanceUrl && (
          <p className="text-[10px] font-mono text-zinc-500 mt-1 select-all break-all max-w-md">
            Direct Link: {attendanceUrl}
          </p>
        )}
      </div>

      {/* 4 Step Instructions */}
      <div className="grid grid-cols-2 gap-2.5 p-3.5 bg-zinc-50 border-2 border-zinc-200 rounded-xl relative z-10 text-left">
        <div className="space-y-0.5">
          <div className="font-bold uppercase text-[10.5px] text-zinc-950 flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-black text-white flex items-center justify-center text-[9px] font-bold shrink-0">1</span>
            <span>Open Scanner</span>
          </div>
          <p className="text-[10px] text-zinc-600 leading-snug pl-5">
            Scan using your phone camera or the <strong>Camera Scanner</strong> button in your portal.
          </p>
        </div>

        <div className="space-y-0.5">
          <div className="font-bold uppercase text-[10.5px] text-zinc-950 flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-black text-white flex items-center justify-center text-[9px] font-bold shrink-0">2</span>
            <span>Quick Login</span>
          </div>
          <p className="text-[10px] text-zinc-600 leading-snug pl-5">
            Sign in with your Trainer or Receptionist credentials if not already logged in.
          </p>
        </div>

        <div className="space-y-0.5">
          <div className="font-bold uppercase text-[10.5px] text-zinc-950 flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-black text-white flex items-center justify-center text-[9px] font-bold shrink-0">3</span>
            <span>GPS Geofence</span>
          </div>
          <p className="text-[10px] text-zinc-600 leading-snug pl-5">
            Allow location. Punches are only accepted while inside gym premises.
          </p>
        </div>

        <div className="space-y-0.5">
          <div className="font-bold uppercase text-[10.5px] text-zinc-950 flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-black text-white flex items-center justify-center text-[9px] font-bold shrink-0">4</span>
            <span>Auto IN / OUT</span>
          </div>
          <p className="text-[10px] text-zinc-600 leading-snug pl-5">
            First scan punches IN, next scan punches OUT. Hours accumulate automatically.
          </p>
        </div>
      </div>

      {/* Notice */}
      <div className="mt-2.5 p-2 bg-amber-50 border border-amber-300 rounded-lg flex items-center gap-2 text-[9.5px] text-amber-900 relative z-10 text-left">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span><strong>Geofence Enforced:</strong> Punches recorded outside gym premises will be rejected.</span>
      </div>

      {/* Footer Info */}
      <div className="mt-3 pt-3 border-t-2 border-zinc-200 flex items-center justify-between text-[9.5px] font-mono text-zinc-500 relative z-10">
        <div className="flex items-center gap-1">
          <MapPin className="w-3 h-3 text-zinc-700" />
          <span>Location: {locationName} (Radius: {radius}m)</span>
        </div>
        <span>Official MuscleGreed Document &bull; Standard A4 Printout</span>
      </div>
    </div>
  );
}
