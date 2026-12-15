'use client';

import React, { useState, useEffect, useMemo } from 'react';
import api from '@/lib/api';
import {
  X,
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Trash2,
  Sliders,
  Sparkles,
  Check,
  RefreshCw,
} from 'lucide-react';

const PRESETS_STORAGE_KEY = 'musclegreed_member_importer_presets_v1';

const DEFAULT_SELECTED_COLUMNS = [
  'name',
  'phone',
  'password',
  'account_status',
  'service',
  'plan',
  'interval_type',
  'price',
  'membership_status',
  'start_date',
  'end_date',
  'membership_id',
];

function triggerBlobDownload(blobData, filename) {
  const blob = new Blob([blobData], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export default function MemberImportModal({ isOpen, onClose, onImported }) {
  const [activeTab, setActiveTab] = useState('formatter'); // 'formatter' | 'importer' | 'preview'

  // Schema & catalog from backend
  const [loadingSchema, setLoadingSchema] = useState(false);
  const [fields, setFields] = useState([]);
  const [catalog, setCatalog] = useState({ services: [], subscriptions: {} });

  // Tab 1: XLSX Formatter state
  const [selectedCols, setSelectedCols] = useState(DEFAULT_SELECTED_COLUMNS);
  const [customHeaders, setCustomHeaders] = useState({});
  const [includeSampleRows, setIncludeSampleRows] = useState(true);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);

  // Tab 2: Upload & Importer Builder state
  const [uploadedFile, setUploadedFile] = useState(null);
  const [inspectingFile, setInspectingFile] = useState(false);
  const [fileInfo, setFileInfo] = useState(null); // { fileName, sheets, activeSheet, headers, rows }
  const [mapping, setMapping] = useState({});
  const [defaults, setDefaults] = useState({
    defaultPassword: 'MuscleGreed@123',
    duplicateMode: 'skip', // 'skip' | 'add_pass'
    createMembership: true,
    defaultServiceId: '',
    defaultPlanId: '',
    defaultInterval: 'MONTHLY',
    defaultAccountStatus: 'active',
    defaultMembershipStatus: 'active',
  });

  // Saved Custom Importer Presets (localStorage)
  const [presets, setPresets] = useState([]);
  const [newPresetName, setNewPresetName] = useState('');

  // Tab 3: Validation Preview & Execution state
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null); // { summary, rows }
  const [previewFilter, setPreviewFilter] = useState('all'); // 'all' | 'valid' | 'error'
  const [formattingXlsx, setFormattingXlsx] = useState(false);
  const [executingImport, setExecutingImport] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Load schema + presets when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setFeedback({ type: '', message: '' });
    setImportResult(null);

    try {
      const saved = localStorage.getItem(PRESETS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setPresets(parsed);
      }
    } catch {
      // ignore localStorage errors
    }

    const loadSchema = async () => {
      setLoadingSchema(true);
      try {
        const res = await api.get('/admin/members/import/schema');
        if (res.data?.success) {
          const { fields: flds, catalog: cat } = res.data.data;
          setFields(flds || []);
          setCatalog(cat || { services: [], subscriptions: {} });

          const headerDefaults = {};
          (flds || []).forEach((f) => {
            headerDefaults[f.key] = f.defaultHeader;
          });
          setCustomHeaders((prev) => (Object.keys(prev).length > 0 ? prev : headerDefaults));

          const firstSvc = cat?.services?.[0]?.id || '';
          const firstPlans = firstSvc ? cat?.subscriptions?.[firstSvc] || [] : [];
          const defaultPlan = firstPlans.find((p) => p.popular) || firstPlans[0];
          setDefaults((prev) => ({
            ...prev,
            defaultServiceId: prev.defaultServiceId || firstSvc,
            defaultPlanId: prev.defaultPlanId || defaultPlan?.id || '',
          }));
        }
      } catch (err) {
        setFeedback({
          type: 'error',
          message: err.response?.data?.message || 'Failed to load member import schema.',
        });
      } finally {
        setLoadingSchema(false);
      }
    };

    loadSchema();
  }, [isOpen]);

  const plansForSelectedService = useMemo(() => {
    if (!defaults.defaultServiceId) return [];
    return catalog.subscriptions?.[defaults.defaultServiceId] || [];
  }, [catalog, defaults.defaultServiceId]);

  const formattedColumnPayload = useMemo(() => {
    return fields
      .filter((f) => selectedCols.includes(f.key))
      .map((f) => ({
        key: f.key,
        header: (customHeaders[f.key] || f.defaultHeader).trim() || f.defaultHeader,
      }));
  }, [fields, selectedCols, customHeaders]);

  const toggleColumn = (key, required) => {
    if (required) return;
    setSelectedCols((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleDownloadTemplate = async () => {
    setDownloadingTemplate(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await api.post(
        '/admin/members/import/template',
        {
          columns: formattedColumnPayload,
          includeSampleRows,
          defaults,
        },
        { responseType: 'blob' }
      );
      triggerBlobDownload(res.data, 'MuscleGreed_Members_Template.xlsx');
      setFeedback({
        type: 'success',
        message: 'Formatted .xlsx template downloaded with dropdown validations and Services & Plans Guide.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: 'Failed to generate .xlsx template.',
      });
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const inspectFile = async (file, sheetName = '') => {
    if (!file) return;
    setInspectingFile(true);
    setFeedback({ type: '', message: '' });
    setPreviewData(null);
    setImportResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (sheetName) formData.append('sheetName', sheetName);

      const res = await api.post('/admin/members/import/inspect', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data?.success) {
        const info = res.data.data;
        setFileInfo(info);
        setMapping(info.suggestedMapping || {});
        setActiveTab('importer');
        setFeedback({
          type: 'success',
          message: `Loaded "${info.fileName}" (${info.totalRows} rows from sheet "${info.activeSheet}"). Columns auto-matched below.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Could not read spreadsheet file.',
      });
    } finally {
      setInspectingFile(false);
    }
  };

  const handleFileSelected = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFile(file);
    inspectFile(file);
  };

  const handleSheetChange = (newSheet) => {
    if (uploadedFile && newSheet) {
      inspectFile(uploadedFile, newSheet);
    }
  };

  const handleSavePreset = () => {
    const trimmed = newPresetName.trim();
    if (!trimmed) {
      setFeedback({ type: 'error', message: 'Enter a preset name before saving your custom importer.' });
      return;
    }
    const presetObj = {
      id: Date.now().toString(),
      name: trimmed,
      mapping,
      defaults,
      selectedCols,
      customHeaders,
      savedAt: new Date().toISOString(),
    };
    const next = [presetObj, ...presets.filter((p) => p.name.toLowerCase() !== trimmed.toLowerCase())];
    setPresets(next);
    setNewPresetName('');
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setFeedback({ type: 'success', message: `Saved custom importer preset "${trimmed}".` });
  };

  const handleApplyPreset = (preset) => {
    if (preset.mapping) setMapping(preset.mapping);
    if (preset.defaults) setDefaults((prev) => ({ ...prev, ...preset.defaults }));
    if (Array.isArray(preset.selectedCols)) setSelectedCols(preset.selectedCols);
    if (preset.customHeaders) setCustomHeaders(preset.customHeaders);
    setFeedback({ type: 'success', message: `Applied importer preset "${preset.name}".` });
  };

  const handleDeletePreset = (id) => {
    const next = presets.filter((p) => p.id !== id);
    setPresets(next);
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handlePreviewImport = async () => {
    if (!fileInfo?.rows?.length) {
      setFeedback({ type: 'error', message: 'Please upload a spreadsheet file first.' });
      return;
    }
    if (!mapping.name || !mapping.phone) {
      setFeedback({
        type: 'error',
        message: 'Please map both Full Name and Phone Number columns before previewing.',
      });
      return;
    }

    setPreviewLoading(true);
    setFeedback({ type: '', message: '' });
    setImportResult(null);

    try {
      const res = await api.post('/admin/members/import/preview', {
        rows: fileInfo.rows,
        mapping,
        defaults,
      });
      if (res.data?.success) {
        setPreviewData(res.data.data);
        setActiveTab('preview');
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to validate spreadsheet rows.',
      });
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDownloadFormattedXlsx = async () => {
    if (!fileInfo?.rows?.length) return;
    setFormattingXlsx(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await api.post(
        '/admin/members/import/format-xlsx',
        {
          rows: fileInfo.rows,
          mapping,
          defaults,
          columns: formattedColumnPayload,
        },
        { responseType: 'blob' }
      );
      triggerBlobDownload(res.data, 'MuscleGreed_Formatted_Members.xlsx');
      setFeedback({
        type: 'success',
        message: 'Cleaned & formatted .xlsx exported successfully.',
      });
    } catch {
      setFeedback({ type: 'error', message: 'Failed to export formatted .xlsx file.' });
    } finally {
      setFormattingXlsx(false);
    }
  };

  const handleExecuteImport = async () => {
    if (!fileInfo?.rows?.length) return;
    setExecutingImport(true);
    setFeedback({ type: '', message: '' });

    try {
      const res = await api.post('/admin/members/import/execute', {
        rows: fileInfo.rows,
        mapping,
        defaults,
      });
      if (res.data?.success) {
        setImportResult(res.data.data);
        setFeedback({ type: 'success', message: res.data.message });
        if (onImported) onImported();
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to import members.',
      });
    } finally {
      setExecutingImport(false);
    }
  };

  const filteredPreviewRows = useMemo(() => {
    if (!previewData?.rows) return [];
    if (previewFilter === 'valid') {
      return previewData.rows.filter((r) => ['create_member', 'add_pass', 'update_pass'].includes(r.action));
    }
    if (previewFilter === 'error') {
      return previewData.rows.filter((r) => r.action === 'error');
    }
    return previewData.rows;
  }, [previewData, previewFilter]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-5xl bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl text-white space-y-5 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white uppercase tracking-tight">
                Members XLSX Formatter &amp; Custom Importer
              </h3>
              <p className="text-xs text-zinc-400">
                Design your own XLSX template, map columns from any Excel/CSV file, format it cleanly, and bulk import members.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Tabs */}
        <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-zinc-950 border border-zinc-800 w-fit shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('formatter')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'formatter'
                ? 'bg-amber-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>1. XLSX Formatter</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('importer')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'importer'
                ? 'bg-amber-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>2. Build Importer &amp; Upload</span>
          </button>
          <button
            type="button"
            onClick={() => previewData && setActiveTab('preview')}
            disabled={!previewData}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase transition-colors flex items-center gap-1.5 ${
              activeTab === 'preview'
                ? 'bg-amber-500 text-zinc-950 cursor-pointer'
                : previewData
                ? 'text-zinc-400 hover:text-white cursor-pointer'
                : 'text-zinc-600 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>3. Preview &amp; Import</span>
          </button>
        </div>

        {/* Feedback Banner */}
        {feedback.message && (
          <div
            className={`p-3 rounded-xl text-xs flex items-center gap-2 shrink-0 ${
              feedback.type === 'success'
                ? 'bg-emerald-950/70 border border-emerald-500/40 text-emerald-300'
                : 'bg-red-950/70 border border-red-500/40 text-red-300'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-5">
          {loadingSchema ? (
            <div className="py-12 text-center text-xs text-zinc-400">
              Loading services, plans, and formatter schema...
            </div>
          ) : (
            <>
              {/* ===================================================== */}
              {/* TAB 1: XLSX FORMATTER & CUSTOM TEMPLATE BUILDER */}
              {/* ===================================================== */}
              {activeTab === 'formatter' && (
                <div className="space-y-5">
                  <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-white uppercase">
                          Customize Your XLSX Template Columns
                        </h4>
                        <p className="text-xs text-zinc-400">
                          Toggle the columns you want, rename column headers if needed, and download an Excel file with dropdown validations and a Services &amp; Plans reference tab.
                        </p>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={includeSampleRows}
                          onChange={(e) => setIncludeSampleRows(e.target.checked)}
                          className="rounded bg-zinc-800 border-zinc-700 text-amber-500"
                        />
                        <span>Include 2 sample rows</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {fields.map((field) => {
                        const checked = selectedCols.includes(field.key);
                        return (
                          <div
                            key={field.key}
                            className={`p-3 rounded-xl border transition-colors space-y-2 ${
                              checked
                                ? 'bg-zinc-900 border-amber-500/40'
                                : 'bg-zinc-950 border-zinc-800/80 opacity-65'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={field.required}
                                  onChange={() => toggleColumn(field.key, field.required)}
                                  className="rounded bg-zinc-800 border-zinc-700 text-amber-500"
                                />
                                <span>{field.label}</span>
                              </label>
                              {field.required ? (
                                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">
                                  Required
                                </span>
                              ) : (
                                <span className="text-[10px] font-mono uppercase text-zinc-500">
                                  Optional
                                </span>
                              )}
                            </div>

                            {checked && (
                              <input
                                type="text"
                                value={customHeaders[field.key] ?? field.defaultHeader}
                                onChange={(e) =>
                                  setCustomHeaders((prev) => ({
                                    ...prev,
                                    [field.key]: e.target.value,
                                  }))
                                }
                                placeholder={field.defaultHeader}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-zinc-200 focus:outline-none focus:border-amber-500"
                              />
                            )}
                            <p className="text-[10px] text-zinc-500 leading-snug">
                              {field.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-800">
                      <button
                        type="button"
                        onClick={handleDownloadTemplate}
                        disabled={downloadingTemplate}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black uppercase transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-4 h-4" />
                        <span>
                          {downloadingTemplate ? 'Generating XLSX...' : 'Download Formatted .xlsx Template'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('importer')}
                        className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold uppercase transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Already have an Excel/CSV file? Create Importer</span>
                        <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ===================================================== */}
              {/* TAB 2: CREATE IMPORTER (UPLOAD + MAP + DEFAULTS) */}
              {/* ===================================================== */}
              {activeTab === 'importer' && (
                <div className="space-y-5">
                  {/* Upload & Saved Presets */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="lg:col-span-2 p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase text-white">
                          Upload Spreadsheet (.xlsx or .csv)
                        </span>
                        {fileInfo?.sheets?.length > 1 && (
                          <select
                            value={fileInfo.activeSheet}
                            onChange={(e) => handleSheetChange(e.target.value)}
                            className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white"
                          >
                            {fileInfo.sheets.map((s) => (
                              <option key={s.name} value={s.name}>
                                Sheet: {s.name} ({s.rowCount} rows)
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-zinc-700 hover:border-amber-500/70 bg-zinc-900/40 cursor-pointer transition-colors">
                        <Upload className="w-6 h-6 text-amber-400" />
                        <span className="text-xs font-semibold text-zinc-200">
                          {inspectingFile
                            ? 'Reading spreadsheet...'
                            : fileInfo
                            ? `${fileInfo.fileName} (${fileInfo.totalRows} rows detected) — Click to replace`
                            : 'Click to choose an .xlsx or .csv file'}
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          Any column names work — you can map them to MuscleGreed fields below.
                        </span>
                        <input
                          type="file"
                          accept=".xlsx,.xlsm,.csv"
                          onChange={handleFileSelected}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Saved Custom Importer Presets */}
                    <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-400">
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>Saved Importer Presets</span>
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={newPresetName}
                          onChange={(e) => setNewPresetName(e.target.value)}
                          placeholder="Preset name (e.g. Front Desk)"
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500"
                        />
                        <button
                          type="button"
                          onClick={handleSavePreset}
                          className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-400 text-xs font-bold uppercase cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                      <div className="space-y-1.5 max-h-28 overflow-y-auto">
                        {presets.length === 0 ? (
                          <p className="text-[11px] text-zinc-500 italic">
                            No saved presets yet. Configure mapping &amp; defaults and save for reuse.
                          </p>
                        ) : (
                          presets.map((p) => (
                            <div
                              key={p.id}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => handleApplyPreset(p)}
                                className="text-left font-medium text-zinc-200 hover:text-amber-400 truncate flex-1 cursor-pointer"
                              >
                                {p.name}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePreset(p.id)}
                                className="text-zinc-500 hover:text-red-400 p-0.5 cursor-pointer"
                                title="Delete preset"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Column Mapping + Defaults */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Left: Column Mapper */}
                    <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold uppercase text-white">
                          Column Mapping (Spreadsheet &rarr; Member Fields)
                        </h4>
                        {fileInfo?.headers && (
                          <span className="text-[11px] font-mono text-zinc-500">
                            {fileInfo.headers.length} columns
                          </span>
                        )}
                      </div>

                      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                        {fields.map((field) => (
                          <div
                            key={field.key}
                            className="flex items-center justify-between gap-3 p-2 rounded-xl bg-zinc-900/70 border border-zinc-800/80"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                                <span>{field.label}</span>
                                {field.required && (
                                  <span className="text-amber-400 font-mono">*</span>
                                )}
                              </div>
                              <div className="text-[10px] text-zinc-500 truncate">
                                {field.description}
                              </div>
                            </div>
                            <select
                              value={mapping[field.key] || ''}
                              onChange={(e) =>
                                setMapping((prev) => ({
                                  ...prev,
                                  [field.key]: e.target.value,
                                }))
                              }
                              disabled={!fileInfo}
                              className="w-44 shrink-0 px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500 disabled:opacity-50"
                            >
                              <option value="">-- Not Mapped --</option>
                              {(fileInfo?.headers || []).map((h) => (
                                <option key={h} value={h}>
                                  {h}
                                </option>
                              ))}
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right: Importer Defaults & Rules */}
                    <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
                      <h4 className="text-xs font-bold uppercase text-white">
                        Importer Rules &amp; Fallback Defaults
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
                            Default Password (if blank)
                          </label>
                          <input
                            type="text"
                            value={defaults.defaultPassword}
                            onChange={(e) =>
                              setDefaults((prev) => ({ ...prev, defaultPassword: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
                            Existing Phone Handling
                          </label>
                          <select
                            value={defaults.duplicateMode}
                            onChange={(e) =>
                              setDefaults((prev) => ({ ...prev, duplicateMode: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500"
                          >
                            <option value="skip">Skip existing members</option>
                            <option value="add_pass">Add / Update membership pass</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
                            Default Service
                          </label>
                          <select
                            value={defaults.defaultServiceId}
                            onChange={(e) => {
                              const nextSvc = e.target.value;
                              const nextPlans = catalog.subscriptions?.[nextSvc] || [];
                              const nextPlan = nextPlans.find((p) => p.popular) || nextPlans[0];
                              setDefaults((prev) => ({
                                ...prev,
                                defaultServiceId: nextSvc,
                                defaultPlanId: nextPlan?.id || '',
                              }));
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500"
                          >
                            <option value="">-- None (Require in sheet) --</option>
                            {catalog.services.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.shortTitle || s.title}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
                            Default Plan
                          </label>
                          <select
                            value={defaults.defaultPlanId}
                            onChange={(e) =>
                              setDefaults((prev) => ({ ...prev, defaultPlanId: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500"
                          >
                            <option value="">-- Auto from Service / Interval --</option>
                            {plansForSelectedService.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title} ({p.interval} - {p.salePrice || p.basePrice})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
                            Default Interval
                          </label>
                          <select
                            value={defaults.defaultInterval}
                            onChange={(e) =>
                              setDefaults((prev) => ({ ...prev, defaultInterval: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500"
                          >
                            <option value="WEEKLY">WEEKLY (7 days)</option>
                            <option value="MONTHLY">MONTHLY (30 days)</option>
                            <option value="YEARLY">YEARLY (365 days)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
                            Default Membership Status
                          </label>
                          <select
                            value={defaults.defaultMembershipStatus}
                            onChange={(e) =>
                              setDefaults((prev) => ({
                                ...prev,
                                defaultMembershipStatus: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500"
                          >
                            <option value="active">active</option>
                            <option value="paused">paused</option>
                            <option value="pending">pending</option>
                            <option value="banned">banned</option>
                          </select>
                        </div>
                      </div>

                      <label className="flex items-center gap-2 text-xs text-zinc-300 pt-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={defaults.createMembership}
                          onChange={(e) =>
                            setDefaults((prev) => ({ ...prev, createMembership: e.target.checked }))
                          }
                          className="rounded bg-zinc-800 border-zinc-700 text-amber-500"
                        />
                        <span>
                          Automatically create membership pass for imported members (uses defaults if pass columns are omitted)
                        </span>
                      </label>

                      <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-zinc-800">
                        <button
                          type="button"
                          onClick={handleDownloadFormattedXlsx}
                          disabled={!fileInfo || formattingXlsx}
                          className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold uppercase transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                        >
                          <Download className="w-3.5 h-3.5 text-amber-400" />
                          <span>{formattingXlsx ? 'Formatting...' : 'Format & Download .xlsx'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handlePreviewImport}
                          disabled={!fileInfo || previewLoading}
                          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black uppercase transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ml-auto"
                        >
                          <span>{previewLoading ? 'Validating...' : 'Validate & Preview Import'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ===================================================== */}
              {/* TAB 3: VALIDATION PREVIEW & EXECUTE IMPORT */}
              {/* ===================================================== */}
              {activeTab === 'preview' && previewData && (
                <div className="space-y-4">
                  {/* Summary Pills */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                      <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                        TOTAL ROWS
                      </span>
                      <span className="text-lg font-black font-mono text-white">
                        {previewData.summary.totalRows}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-zinc-950 border border-emerald-500/30">
                      <span className="text-[10px] font-mono uppercase text-emerald-400 block">
                        NEW MEMBERS
                      </span>
                      <span className="text-lg font-black font-mono text-emerald-400">
                        {previewData.summary.newMembers}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-zinc-950 border border-amber-500/30">
                      <span className="text-[10px] font-mono uppercase text-amber-400 block">
                        ADD / UPDATE PASS
                      </span>
                      <span className="text-lg font-black font-mono text-amber-400">
                        {previewData.summary.addPassRows + previewData.summary.updatePassRows}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                      <span className="text-[10px] font-mono uppercase text-zinc-400 block">
                        SKIPPED
                      </span>
                      <span className="text-lg font-black font-mono text-zinc-300">
                        {previewData.summary.skippedRows}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-zinc-950 border border-red-500/30">
                      <span className="text-[10px] font-mono uppercase text-red-400 block">
                        ERRORS
                      </span>
                      <span className="text-lg font-black font-mono text-red-400">
                        {previewData.summary.invalidRows}
                      </span>
                    </div>
                  </div>

                  {/* Filter + Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      {[
                        { id: 'all', label: `All (${previewData.rows.length})` },
                        { id: 'valid', label: `Ready (${previewData.summary.validRows})` },
                        { id: 'error', label: `Errors (${previewData.summary.invalidRows})` },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPreviewFilter(tab.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase cursor-pointer ${
                            previewFilter === tab.id
                              ? 'bg-zinc-800 text-white border border-amber-500/40'
                              : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadFormattedXlsx}
                        disabled={formattingXlsx}
                        className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-amber-400" />
                        <span>Download Formatted .xlsx</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleExecuteImport}
                        disabled={executingImport || previewData.summary.validRows === 0 || Boolean(importResult)}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-black uppercase flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                      >
                        {executingImport ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {importResult
                            ? 'Import Completed'
                            : executingImport
                            ? 'Importing...'
                            : `Import ${previewData.summary.validRows} Valid Row(s)`}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Preview Table */}
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden">
                    <div className="overflow-x-auto max-h-80">
                      <table className="w-full text-left text-xs text-zinc-300">
                        <thead className="bg-zinc-900 text-[10px] font-mono uppercase text-zinc-400 border-b border-zinc-800 sticky top-0">
                          <tr>
                            <th className="px-3 py-2.5">Row</th>
                            <th className="px-3 py-2.5">Action</th>
                            <th className="px-3 py-2.5">Member</th>
                            <th className="px-3 py-2.5">Service &amp; Plan</th>
                            <th className="px-3 py-2.5">Dates &amp; Status</th>
                            <th className="px-3 py-2.5">Validation Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/70">
                          {filteredPreviewRows.map((row) => {
                            const { normalized, action, errors, warnings, rowNumber } = row;
                            const mem = normalized.membership;
                            return (
                              <tr key={rowNumber} className="hover:bg-zinc-900/50">
                                <td className="px-3 py-2.5 font-mono text-zinc-500">#{rowNumber}</td>
                                <td className="px-3 py-2.5">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                                      action === 'create_member'
                                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40'
                                        : action === 'add_pass' || action === 'update_pass'
                                        ? 'bg-amber-950 text-amber-400 border border-amber-500/40'
                                        : action === 'skip_existing'
                                        ? 'bg-zinc-800 text-zinc-400'
                                        : 'bg-red-950 text-red-400 border border-red-500/40'
                                    }`}
                                  >
                                    {action.replace('_', ' ')}
                                  </span>
                                </td>
                                <td className="px-3 py-2.5">
                                  <div className="font-semibold text-white">
                                    {normalized.name || <span className="text-red-400 italic">Missing</span>}
                                  </div>
                                  <div className="font-mono text-[11px] text-zinc-400">
                                    {normalized.phone || <span className="text-red-400 italic">No phone</span>}
                                  </div>
                                </td>
                                <td className="px-3 py-2.5">
                                  {mem ? (
                                    <div>
                                      <div className="text-zinc-200 font-medium">{mem.planTitle}</div>
                                      <div className="text-[10px] text-zinc-500 font-mono">
                                        {mem.serviceTitle} &bull; {mem.intervalType} &bull; {mem.price}
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-zinc-500 italic">Account only</span>
                                  )}
                                </td>
                                <td className="px-3 py-2.5 font-mono text-[11px]">
                                  {mem ? (
                                    <div>
                                      <div className="text-zinc-300">
                                        {mem.startDate || 'N/A'} &rarr; {mem.endDate || 'N/A'}
                                      </div>
                                      <div className="text-[10px] text-zinc-500 uppercase">
                                        Pass: {mem.status}
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-zinc-500">Acct: {normalized.accountStatus}</span>
                                  )}
                                </td>
                                <td className="px-3 py-2.5 text-[11px]">
                                  {errors.length > 0 ? (
                                    <div className="text-red-400 space-y-0.5">
                                      {errors.map((err, i) => (
                                        <div key={i} className="flex items-start gap-1">
                                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                          <span>{err}</span>
                                        </div>
                                      ))}
                                    </div>
                                  ) : warnings.length > 0 ? (
                                    <div className="text-amber-300 space-y-0.5">
                                      {warnings.map((w, i) => (
                                        <div key={i} className="flex items-start gap-1">
                                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                          <span>{w}</span>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-emerald-400">Ready</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
