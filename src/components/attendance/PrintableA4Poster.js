'use client';

import React, { useEffect, useState } from 'react';
import { Printer, X, ExternalLink, Sparkles, FileText } from 'lucide-react';
import { PosterVisual, printPosterIframe } from './PosterTemplate';

export default function PrintableA4Poster({ qrSettings, isOpen = true, onClose }) {
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.classList.add('printing-poster');
    }
    return () => {
      document.body.classList.remove('printing-poster');
    };
  }, [isOpen]);

  if (!isOpen || !qrSettings) return null;

  const handlePrint = () => {
    setPrinting(true);
    printPosterIframe(qrSettings);
    setTimeout(() => {
      setPrinting(false);
    }, 1500);
  };

  const handleOpenNewTab = () => {
    window.open('/dashboard/attendance/print', '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto">
      {/* Outer Card */}
      <div className="relative w-full max-w-4xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-4 sm:p-6 my-auto print:hidden">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 mb-5 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-wide">
                  A4 Attendance Scanner Poster
                </h2>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-mono font-bold uppercase">
                  <Sparkles className="w-3 h-3" />
                  <span>210mm &times; 297mm</span>
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Exact standard A4 proportions. Prints isolated without web UI or dashboard elements.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={handleOpenNewTab}
              title="Open standalone printable page in a new browser tab"
              className="px-3.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold uppercase transition-all flex items-center gap-1.5 cursor-pointer border border-zinc-700/60"
            >
              <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
              <span>Open in Tab</span>
            </button>
            <button
              onClick={handlePrint}
              disabled={printing}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{printing ? 'Preparing...' : 'Print A4 Poster'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Poster WYSIWYG Scrollable Container */}
        <div className="max-h-[75vh] overflow-y-auto p-2 sm:p-4 rounded-xl bg-zinc-950/60 border border-zinc-800/80 flex justify-center">
          <PosterVisual qrSettings={qrSettings} />
        </div>
      </div>
    </div>
  );
}
