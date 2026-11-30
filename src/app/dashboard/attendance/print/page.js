'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Printer, RefreshCw, AlertCircle, Dumbbell } from 'lucide-react';
import api from '@/lib/api';
import { PosterVisual, printPosterIframe } from '@/components/attendance/PosterTemplate';

export default function AttendancePrintPage() {
  const [qrSettings, setQrSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    fetchQRSettings();
  }, []);

  const fetchQRSettings = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/attendance/qr-settings');
      if (res.data?.success && res.data?.data) {
        setQrSettings(res.data.data);
      } else {
        setError(res.data?.message || 'Failed to retrieve attendance QR settings.');
      }
    } catch (err) {
      console.error('Error loading QR settings for print:', err);
      setError(
        err.response?.data?.message ||
        err.message ||
        'Could not load attendance scanner data from server.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    if (!qrSettings) return;
    setPrinting(true);
    printPosterIframe(qrSettings);
    setTimeout(() => {
      setPrinting(false);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-start p-4 sm:p-8 print:p-0 print:m-0 print:bg-white print:text-black">
      {/* Floating Action Bar (Hidden when printing) */}
      <div className="w-full max-w-3xl mb-6 flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-xl print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/attendance"
            className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Dashboard</span>
          </Link>
          <div className="h-4 w-px bg-zinc-800 hidden sm:block" />
          <div>
            <h1 className="text-sm font-black uppercase tracking-wide text-white">
              Official A4 Attendance Poster
            </h1>
            <p className="text-[11px] text-zinc-400">
              Standard A4 Paper (210mm &times; 297mm)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchQRSettings}
            disabled={loading}
            title="Reload latest QR token"
            className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handlePrint}
            disabled={loading || !qrSettings || printing}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{printing ? 'Preparing...' : 'Print A4 Poster'}</span>
          </button>
        </div>
      </div>

      {/* Main Print Container */}
      <div className="w-full max-w-3xl flex justify-center print:max-w-none print:w-full">
        {loading ? (
          <div className="py-24 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-zinc-400 font-mono">Loading QR scanner poster...</p>
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-red-950/40 border border-red-500/30 text-red-300 max-w-md text-center space-y-4">
            <AlertCircle className="w-8 h-8 text-red-400 mx-auto" />
            <div className="text-sm font-semibold">{error}</div>
            <button
              onClick={fetchQRSettings}
              className="px-4 py-2 rounded-xl bg-red-900/60 hover:bg-red-800/80 text-white text-xs font-bold uppercase transition-colors"
            >
              Retry
            </button>
          </div>
        ) : (
          <PosterVisual qrSettings={qrSettings} />
        )}
      </div>

      {/* Print Page Styles */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          html, body {
            background: #ffffff !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 210mm !important;
            height: 297mm !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          /* Hide all non-printable elements */
          body * {
            visibility: hidden;
          }
          #printable-a4-sheet,
          #printable-a4-sheet * {
            visibility: visible;
          }
          #printable-a4-sheet {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 210mm !important;
            height: 297mm !important;
            max-width: 210mm !important;
            max-height: 297mm !important;
            margin: 0 !important;
            padding: 12mm 16mm 10mm 16mm !important;
            border: 8px solid #000000 !important;
            box-shadow: none !important;
            background: #ffffff !important;
            z-index: 9999999 !important;
          }
        }
      `}</style>
    </div>
  );
}
