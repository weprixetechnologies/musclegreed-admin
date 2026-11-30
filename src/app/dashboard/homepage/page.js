'use client';

import React, { useState, useEffect } from 'react';
import api from '@/lib/api';
import { convertImageToAvifOrWebp } from '@/lib/imageConverter';
import { useBranding, COLOR_SCHEMES, hexToRgba, adjustHexBrightness } from '@/context/BrandingContext';
import {
  Save,
  RotateCcw,
  Upload,
  Loader2,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Eye,
  Sparkles,
  Image as ImageIcon,
  Video,
  Layers,
  Target,
  Compass,
  MessageSquare,
  BarChart2,
  HelpCircle,
  Link as LinkIcon,
  ExternalLink,
  Palette,
  Check,
} from 'lucide-react';

export default function HomepageCustomisePage() {
  const { refreshBranding } = useBranding();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeTab, setActiveTab] = useState('hero');
  const [uploadState, setUploadState] = useState({ key: null, phase: null }); // phase: 'converting' | 'uploading' | null

  // Fetch current config on mount & check query params
  useEffect(() => {
    fetchHomepageData();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'branding') {
        setActiveTab('branding');
      }
    }
  }, []);

  const fetchHomepageData = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const res = await api.get('/homepage');
      if (res.data?.success && res.data?.data) {
        const d = res.data.data;
        if (!d.branding) {
          d.branding = {
            logoUrl: '',
            logoText: 'MUSCLE',
            logoHighlight: 'GREED',
            tagline: 'ELITE ATHLETIC SANCTUARY',
            displayMode: 'text',
            colorScheme: 'red',
            primaryColor: '#FF1018',
            primaryHover: '#ff2b32',
            primaryDark: '#B90000',
            primaryGlow: 'rgba(255, 16, 24, 0.4)',
          };
        }
        setData(d);
      }
    } catch (err) {
      console.error('Error fetching homepage data:', err);
      setErrorMessage('Could not load homepage data. Check that the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(false);
    setErrorMessage('');
    try {
      const res = await api.put('/admin/homepage', data);
      if (res.data?.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
        refreshBranding();
      }
    } catch (err) {
      console.error('Error updating homepage data:', err);
      setErrorMessage(err.response?.data?.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset all homepage customizations back to default values?')) {
      return;
    }
    setSaving(true);
    setErrorMessage('');
    try {
      const res = await api.post('/admin/homepage/reset');
      if (res.data?.success && res.data?.data) {
        setData(res.data.data);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (err) {
      setErrorMessage('Failed to reset defaults.');
    } finally {
      setSaving(false);
    }
  };

  // Helper for uploading single media file with AVIF/WebP conversion & status
  const handleFileUpload = async (file, onUploaded, uploadKey = 'default') => {
    if (!file) return;

    setUploadState({ key: uploadKey, phase: 'converting' });

    try {
      // 1. Convert image to AVIF (fallback WebP) on client before upload
      let fileToUpload = file;
      if (file.type && file.type.startsWith('image/')) {
        fileToUpload = await convertImageToAvifOrWebp(file);
      }

      // 2. Upload converted file
      setUploadState({ key: uploadKey, phase: 'uploading' });
      const formData = new FormData();
      formData.append('file', fileToUpload);

      const res = await api.post('/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success && res.data?.url) {
        onUploaded(res.data.url);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'File upload failed. Please try again.');
    } finally {
      setUploadState({ key: null, phase: null });
    }
  };

  const renderUploadBtnContent = (uploadKey, defaultLabel, iconClass = 'w-3.5 h-3.5') => {
    const isThisUploading = uploadState.key === uploadKey;
    if (isThisUploading) {
      return (
        <>
          <Loader2 className={`${iconClass} animate-spin`} />
          <span>{uploadState.phase === 'converting' ? 'Converting Image...' : 'Uploading Image...'}</span>
        </>
      );
    }
    return (
      <>
        <Upload className={iconClass} />
        <span>{defaultLabel}</span>
      </>
    );
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-zinc-500 font-medium">Loading homepage configurations from Redis / MySQL...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 text-center bg-zinc-900 rounded-2xl border border-zinc-800">
        <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-white mb-1">Configuration Unavailable</h3>
        <p className="text-sm text-zinc-400 mb-4">{errorMessage || 'Unable to connect to backend'}</p>
        <button
          onClick={fetchHomepageData}
          className="px-4 py-2 bg-amber-500 text-zinc-950 rounded-xl text-xs font-semibold"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const tabs = [
    { id: 'branding', name: '0. Logo & Color Schemes', icon: Palette },
    { id: 'hero', name: '1. Hero Background & Text', icon: Sparkles },
    { id: 'reviews-tiles', name: '2. Review Avatars & Scrolling Tiles', icon: ImageIcon },
    { id: 'services', name: '3. Services Cards', icon: Layers },
    { id: 'mission-goals', name: '4. Our Mission & Goals', icon: Compass },
    { id: 'about', name: '5. About Story', icon: Target },
    { id: 'testimonials', name: '6. Testimonials', icon: MessageSquare },
    { id: 'culture', name: '7. Gym Culture & Video', icon: Video },
    { id: 'stats', name: '8. Stats Banner', icon: BarChart2 },
  ];

  return (
    <div className="space-y-8 pb-20 w-full min-w-0">
      {/* Sticky Header with Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-10 py-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Content Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Homepage Customise
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Manage all 10 homepage sections. Changes update MySQL and Redis cache for instant 60s ISR delivery.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-zinc-950 text-xs sm:text-sm font-semibold transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin"></div>
                <span>Saving to Redis...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Notifications */}
      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-emerald-300 text-xs sm:text-sm flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>Homepage saved successfully! MySQL and Redis cache have been updated. ISR will regenerate on next cycle.</span>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-800/60 text-red-300 text-xs sm:text-sm flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 border-b border-zinc-800/80 w-full min-w-0">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* TAB 0: BRANDING, LOGO & COLOR SCHEMES                         */}
      {/* ============================================================== */}
      {activeTab === 'branding' && (
        <div className="space-y-6">
          {/* Section 1: Logo & Visual Identity */}
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <Palette className="w-4 h-4 text-amber-400" />
                  <span>Gym Logo & Brand Identity</span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Upload your gym's official logo or customize stylized typography. Updates both public website and admin portal.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              {/* Left: Upload Image Logo */}
              <div className="space-y-4 p-5 rounded-xl bg-zinc-950/60 border border-zinc-800">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Official Image Logo
                </label>
                <div className="relative h-32 rounded-xl bg-zinc-900/80 border-2 border-dashed border-zinc-800 hover:border-amber-500/50 transition-colors flex flex-col items-center justify-center p-4 overflow-hidden group">
                  {data.branding?.logoUrl ? (
                    <div className="relative w-full h-full flex items-center justify-center">
                      <img
                        src={data.branding.logoUrl}
                        alt="Gym Logo"
                        className="max-h-24 max-w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="text-center space-y-1">
                      <ImageIcon className="w-8 h-8 mx-auto text-zinc-600" />
                      <p className="text-xs text-zinc-400 font-medium">No custom image logo uploaded</p>
                      <p className="text-[10px] text-zinc-600">SVG, PNG, WebP, AVIF up to 10MB</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <label className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-md">
                    {renderUploadBtnContent('brand-logo', 'Upload Logo File')}
                    <input
                      type="file"
                      accept="image/*,.svg"
                      className="hidden"
                      disabled={uploadState.key === 'brand-logo'}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleFileUpload(
                            file,
                            (url) => {
                              setData((prev) => ({
                                ...prev,
                                branding: {
                                  ...(prev.branding || {}),
                                  logoUrl: url,
                                  displayMode: 'image',
                                },
                              }));
                            },
                            'brand-logo'
                          );
                        }
                      }}
                    />
                  </label>

                  {data.branding?.logoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setData((prev) => ({
                          ...prev,
                          branding: {
                            ...(prev.branding || {}),
                            logoUrl: '',
                            displayMode: 'text',
                          },
                        }));
                      }}
                      className="px-3 py-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 border border-red-800/60 text-red-300 text-xs font-bold transition-colors flex items-center gap-1.5"
                      title="Remove uploaded logo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-zinc-400 mb-1">Direct Logo URL (CDN/External)</label>
                  <input
                    type="text"
                    value={data.branding?.logoUrl || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setData((prev) => ({
                        ...prev,
                        branding: {
                          ...(prev.branding || {}),
                          logoUrl: val,
                        },
                      }));
                    }}
                    placeholder="https://.../logo.png"
                    className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              </div>

              {/* Right: Typography & Text Logo Fallback */}
              <div className="space-y-4 p-5 rounded-xl bg-zinc-950/60 border border-zinc-800 flex flex-col justify-between">
                <div className="space-y-3.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Stylized Text Logo Configuration
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1">Logo Name (Line 1)</label>
                      <input
                        type="text"
                        value={data.branding?.logoText || 'MUSCLE'}
                        onChange={(e) => {
                          const val = e.target.value;
                          setData((prev) => ({
                            ...prev,
                            branding: {
                              ...(prev.branding || {}),
                              logoText: val,
                            },
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white uppercase font-bold focus:outline-none focus:border-amber-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1">Highlight Word</label>
                      <input
                        type="text"
                        value={data.branding?.logoHighlight || 'GREED'}
                        onChange={(e) => {
                          const val = e.target.value;
                          setData((prev) => ({
                            ...prev,
                            branding: {
                              ...(prev.branding || {}),
                              logoHighlight: val,
                            },
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white uppercase font-bold focus:outline-none focus:border-amber-500 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">Tagline / Sub-Text</label>
                    <input
                      type="text"
                      value={data.branding?.tagline || 'ELITE ATHLETIC SANCTUARY'}
                      onChange={(e) => {
                        const val = e.target.value;
                        setData((prev) => ({
                          ...prev,
                          branding: {
                            ...(prev.branding || {}),
                            tagline: val,
                          },
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>
                </div>

                {/* Live Logo Preview Box */}
                <div className="p-4 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                    Live Logo Display Preview
                  </span>
                  <div className="h-14 flex items-center justify-between px-4 rounded-lg bg-black/60 border border-zinc-800/80">
                    {data.branding?.logoUrl ? (
                      <img
                        src={data.branding.logoUrl}
                        alt="Logo Preview"
                        className="h-8 max-w-[160px] object-contain"
                      />
                    ) : (
                      <div className="flex items-center gap-1.5 text-lg font-black uppercase tracking-tight">
                        <span className="text-white">{data.branding?.logoText || 'MUSCLE'}</span>
                        <span style={{ color: data.branding?.primaryColor || '#FF1018' }}>
                          {data.branding?.logoHighlight || 'GREED'}
                        </span>
                      </div>
                    )}
                    <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                      PREVIEW
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Color Schemes & Palette */}
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Theme & Color Schemes</span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Select a high-performance athletic color palette or specify a custom hex code. Dynamic global CSS variables immediately adapt all buttons, glowing borders, hero typography, and badges.
                </p>
              </div>
            </div>

            {/* Preset Swatches Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 mb-6">
              {Object.values(COLOR_SCHEMES).map((scheme) => {
                const isSelected =
                  data.branding?.colorScheme === scheme.id ||
                  (!data.branding?.colorScheme && scheme.id === 'red');

                return (
                  <button
                    key={scheme.id}
                    type="button"
                    onClick={() => {
                      setData((prev) => ({
                        ...prev,
                        branding: {
                          ...(prev.branding || {}),
                          colorScheme: scheme.id,
                          primaryColor: scheme.primaryColor,
                          primaryHover: scheme.primaryHover,
                          primaryDark: scheme.primaryDark,
                          primaryGlow: scheme.primaryGlow,
                          primarySubtle: scheme.primarySubtle,
                          primaryBorder: scheme.primaryBorder,
                        },
                      }));
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between h-28 ${
                      isSelected
                        ? 'border-white bg-zinc-800/90 shadow-xl ring-2 ring-white/20'
                        : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 hover:bg-zinc-900/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="w-5 h-5 rounded-full border border-white/20 shadow-lg"
                        style={{ backgroundColor: scheme.previewColor }}
                      />
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-white text-zinc-950 flex items-center justify-center text-[10px] font-black">
                          ✓
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white tracking-tight">{scheme.name.split('(')[0]}</p>
                      <p className="text-[10px] font-mono text-zinc-400">{scheme.primaryColor}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom Color Selector & Live Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-zinc-800/80">
              {/* Custom Color Inputs */}
              <div className="p-5 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Custom Accent Hex Color
                </label>
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-zinc-700 shrink-0 shadow-lg cursor-pointer">
                    <input
                      type="color"
                      value={data.branding?.primaryColor || '#FF1018'}
                      onChange={(e) => {
                        const hex = e.target.value;
                        const hover = adjustHexBrightness(hex, 15);
                        const dark = adjustHexBrightness(hex, -15);
                        const glow = hexToRgba(hex, 0.4);
                        const subtle = hexToRgba(hex, 0.12);
                        const border = hexToRgba(hex, 0.3);

                        setData((prev) => ({
                          ...prev,
                          branding: {
                            ...(prev.branding || {}),
                            colorScheme: 'custom',
                            primaryColor: hex,
                            primaryHover: hover,
                            primaryDark: dark,
                            primaryGlow: glow,
                            primarySubtle: subtle,
                            primaryBorder: border,
                          },
                        }));
                      }}
                      className="absolute -inset-2 w-16 h-16 cursor-pointer"
                    />
                  </div>

                  <div className="flex-1">
                    <label className="block text-[10px] font-mono text-zinc-500 uppercase mb-1">
                      Hex Code (e.g. #FF1018, #f59e0b)
                    </label>
                    <input
                      type="text"
                      value={data.branding?.primaryColor || '#FF1018'}
                      onChange={(e) => {
                        const hex = e.target.value;
                        const hover = adjustHexBrightness(hex, 15);
                        const dark = adjustHexBrightness(hex, -15);
                        const glow = hexToRgba(hex, 0.4);
                        const subtle = hexToRgba(hex, 0.12);
                        const border = hexToRgba(hex, 0.3);

                        setData((prev) => ({
                          ...prev,
                          branding: {
                            ...(prev.branding || {}),
                            colorScheme: 'custom',
                            primaryColor: hex,
                            primaryHover: hover,
                            primaryDark: dark,
                            primaryGlow: glow,
                            primarySubtle: subtle,
                            primaryBorder: border,
                          },
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white font-mono uppercase focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs font-mono text-zinc-400 pt-1">
                  <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800">
                    <span className="text-[10px] text-zinc-500 block">Computed Hover</span>
                    <span className="text-white font-bold">{data.branding?.primaryHover || '#ff2b32'}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800">
                    <span className="text-[10px] text-zinc-500 block">Computed Dark</span>
                    <span className="text-white font-bold">{data.branding?.primaryDark || '#B90000'}</span>
                  </div>
                </div>
              </div>

              {/* Live Interactive Component Theme Preview */}
              <div className="p-5 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Live Component Adaptation Preview
                </label>

                <div className="p-4 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-4">
                  {/* Buttons preview */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">Button Variants</span>
                    <div className="flex items-center gap-3 flex-wrap">
                      <button
                        type="button"
                        style={{
                          backgroundColor: data.branding?.primaryColor || '#FF1018',
                          boxShadow: `0 4px 20px ${data.branding?.primaryGlow || 'rgba(255,16,24,0.4)'}`,
                        }}
                        className="px-4 py-2 rounded-lg text-white font-bold text-xs uppercase tracking-wider shadow-lg transition-transform hover:scale-105"
                      >
                        Connect Now
                      </button>

                      <button
                        type="button"
                        style={{
                          borderColor: data.branding?.primaryColor || '#FF1018',
                          color: data.branding?.primaryColor || '#FF1018',
                          backgroundColor: hexToRgba(data.branding?.primaryColor || '#FF1018', 0.1),
                        }}
                        className="px-4 py-2 rounded-lg border font-bold text-xs uppercase tracking-wider transition-all"
                      >
                        View Services
                      </button>
                    </div>
                  </div>

                  {/* Badges preview */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">Badges & Indicators</span>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        style={{
                          backgroundColor: hexToRgba(data.branding?.primaryColor || '#FF1018', 0.15),
                          borderColor: hexToRgba(data.branding?.primaryColor || '#FF1018', 0.35),
                          color: data.branding?.primaryColor || '#FF1018',
                        }}
                        className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border flex items-center gap-1.5 font-mono"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full animate-pulse"
                          style={{ backgroundColor: data.branding?.primaryColor || '#FF1018' }}
                        />
                        <span>FACILITY LIVE</span>
                      </span>

                      <span
                        style={{
                          borderColor: hexToRgba(data.branding?.primaryColor || '#FF1018', 0.3),
                          color: '#ffffff',
                        }}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-mono border bg-zinc-950 font-bold"
                      >
                        CSS Var: <strong style={{ color: data.branding?.primaryColor || '#FF1018' }}>--brand-primary</strong>
                      </span>
                    </div>
                  </div>

                  {/* Typography glow preview */}
                  <div className="pt-2 border-t border-zinc-800">
                    <p className="text-sm font-extrabold uppercase tracking-tight text-white">
                      REACH YOUR{' '}
                      <span
                        style={{
                          color: data.branding?.primaryColor || '#FF1018',
                          textShadow: `0 0 20px ${data.branding?.primaryGlow || 'rgba(255,16,24,0.4)'}`,
                        }}
                      >
                        FITNESS GOALS
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 1: HERO SECTION BACKGROUND & TEXTS                         */}
      {/* ============================================================== */}
      {activeTab === 'hero' && (
        <div className="space-y-6">
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
            <h2 className="text-base font-semibold text-white mb-1">1. Hero Section Background Images</h2>
            <p className="text-xs text-zinc-400 mb-6">
              Desktop and Mobile images are separate for perfect responsiveness and high-DPI displays.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Desktop Background */}
              <div className="space-y-3">
                <label className="block text-xs font-medium text-zinc-300">
                  Desktop Background Image
                </label>
                <div className="relative aspect-video rounded-xl overflow-hidden bg-zinc-950 border border-zinc-800 flex items-center justify-center group">
                  {data.hero?.bgDesktop ? (
                    <img
                      src={data.hero.bgDesktop}
                      alt="Hero Desktop Background"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-zinc-600">No desktop image selected</span>
                  )}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <label className="px-3 py-1.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold cursor-pointer hover:bg-amber-400 transition-colors flex items-center gap-1.5 shadow-md">
                      {renderUploadBtnContent('hero-bgDesktop', 'Upload to BunnyCDN')}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadState.key === 'hero-bgDesktop'}
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(e.target.files[0], (url) =>
                            setData({ ...data, hero: { ...data.hero, bgDesktop: url } }),
                            'hero-bgDesktop'
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
                <input
                  type="text"
                  value={data.hero?.bgDesktop || ''}
                  onChange={(e) =>
                    setData({ ...data, hero: { ...data.hero, bgDesktop: e.target.value } })
                  }
                  placeholder="/images/hero-bg.jpg or https://cly-pull.b-cdn.net/..."
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Mobile Background */}
              <div className="space-y-3">
                <label className="block text-xs font-medium text-zinc-300">
                  Mobile Background Image
                </label>
                <div className="relative aspect-video rounded-xl overflow-hidden bg-zinc-950 border border-zinc-800 flex items-center justify-center group">
                  {data.hero?.bgMobile ? (
                    <img
                      src={data.hero.bgMobile}
                      alt="Hero Mobile Background"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-zinc-600">No mobile image selected</span>
                  )}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <label className="px-3 py-1.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold cursor-pointer hover:bg-amber-400 transition-colors flex items-center gap-1.5 shadow-md">
                      {renderUploadBtnContent('hero-bgMobile', 'Upload to BunnyCDN')}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadState.key === 'hero-bgMobile'}
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(e.target.files[0], (url) =>
                            setData({ ...data, hero: { ...data.hero, bgMobile: url } }),
                            'hero-bgMobile'
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
                <input
                  type="text"
                  value={data.hero?.bgMobile || ''}
                  onChange={(e) =>
                    setData({ ...data, hero: { ...data.hero, bgMobile: e.target.value } })
                  }
                  placeholder="/images/hero-bg.jpg or https://cly-pull.b-cdn.net/..."
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Hero Texts */}
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 space-y-5">
            <h2 className="text-base font-semibold text-white">2. Hero Section Texts</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Heading Line 1
                </label>
                <input
                  type="text"
                  value={data.hero?.headingLine1 || ''}
                  onChange={(e) =>
                    setData({ ...data, hero: { ...data.hero, headingLine1: e.target.value } })
                  }
                  placeholder="REACH YOUR"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Highlighted Word (Red Accent)
                </label>
                <input
                  type="text"
                  value={data.hero?.headingHighlight || ''}
                  onChange={(e) =>
                    setData({ ...data, hero: { ...data.hero, headingHighlight: e.target.value } })
                  }
                  placeholder="FITNESS"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-[#FF1018] font-bold focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Heading Line 2 Suffix
                </label>
                <input
                  type="text"
                  value={data.hero?.headingLine2Suffix || ''}
                  onChange={(e) =>
                    setData({ ...data, hero: { ...data.hero, headingLine2Suffix: e.target.value } })
                  }
                  placeholder="GOALS"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Review Count Text
                </label>
                <input
                  type="text"
                  value={data.hero?.reviewCount || ''}
                  onChange={(e) =>
                    setData({ ...data, hero: { ...data.hero, reviewCount: e.target.value } })
                  }
                  placeholder="95+"
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Review Label Text
                </label>
                <input
                  type="text"
                  value={data.hero?.reviewLabel || ''}
                  onChange={(e) =>
                    setData({ ...data, hero: { ...data.hero, reviewLabel: e.target.value } })
                  }
                  placeholder="Reviews"
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Hero Subtext / Headline
              </label>
              <textarea
                rows={3}
                value={data.hero?.subText || ''}
                onChange={(e) =>
                  setData({ ...data, hero: { ...data.hero, subText: e.target.value } })
                }
                placeholder="REDEFINE YOUR LIFE WITH THE BEST GUIDANCE..."
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  CTA Button Text
                </label>
                <input
                  type="text"
                  value={data.hero?.ctaText || ''}
                  onChange={(e) =>
                    setData({ ...data, hero: { ...data.hero, ctaText: e.target.value } })
                  }
                  placeholder="Connect Now"
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  CTA Button Link
                </label>
                <input
                  type="text"
                  value={data.hero?.ctaLink || ''}
                  onChange={(e) =>
                    setData({ ...data, hero: { ...data.hero, ctaLink: e.target.value } })
                  }
                  placeholder="/contact"
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: HERO REVIEWS AVATARS & SCROLLING TILES                  */}
      {/* ============================================================== */}
      {activeTab === 'reviews-tiles' && (
        <div className="space-y-6">
          {/* Review Avatars */}
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-white">3. Hero Review Avatars</h2>
                <p className="text-xs text-zinc-400">Small avatar circular icons shown above the reviews count.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const current = data.hero?.reviewAvatars || [];
                  setData({
                    ...data,
                    hero: { ...data.hero, reviewAvatars: [...current, '/images/avatar-1.jpg'] },
                  });
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-amber-400 font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Avatar</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {(data.hero?.reviewAvatars || []).map((avatarUrl, idx) => (
                <div key={idx} className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full overflow-hidden border border-zinc-700 bg-zinc-900 shrink-0">
                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <label className="text-[11px] text-zinc-400 block mb-1">Avatar #{idx + 1}</label>
                    <label className="px-2 py-1 rounded bg-zinc-800 text-zinc-300 text-[10px] cursor-pointer hover:bg-zinc-700 inline-flex items-center gap-1">
                      {renderUploadBtnContent(`hero-avatar-${idx}`, 'Upload', 'w-3 h-3')}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadState.key === `hero-avatar-${idx}`}
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(e.target.files[0], (url) => {
                            const updated = [...(data.hero?.reviewAvatars || [])];
                            updated[idx] = url;
                            setData({ ...data, hero: { ...data.hero, reviewAvatars: updated } });
                          }, `hero-avatar-${idx}`)
                        }
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = (data.hero?.reviewAvatars || []).filter((_, i) => i !== idx);
                      setData({ ...data, hero: { ...data.hero, reviewAvatars: updated } });
                    }}
                    className="p-1.5 text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Scrolling Tiles */}
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-white">4. Hero Scrolling Tiles Images</h2>
                <p className="text-xs text-zinc-400">
                  Horizontally scrollable gym photo strip displayed in the hero section.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const current = data.hero?.scrollingTiles || [];
                  const newTile = {
                    id: Date.now(),
                    src: '/images/hero-card-1-hd.jpg',
                    alt: 'New gym training highlight',
                  };
                  setData({
                    ...data,
                    hero: { ...data.hero, scrollingTiles: [...current, newTile] },
                  });
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-amber-400 font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Tile</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(data.hero?.scrollingTiles || []).map((tile, idx) => (
                <div key={tile.id || idx} className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl space-y-3">
                  <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800 group">
                    <img src={tile.src} alt={tile.alt} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <label className="px-3 py-1.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold cursor-pointer hover:bg-amber-400 flex items-center gap-1.5 shadow-md">
                        {renderUploadBtnContent(`hero-tile-${idx}`, 'Upload New Image')}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadState.key === `hero-tile-${idx}`}
                          className="hidden"
                          onChange={(e) =>
                            handleFileUpload(e.target.files[0], (url) => {
                              const updated = [...(data.hero?.scrollingTiles || [])];
                              updated[idx] = { ...updated[idx], src: url };
                              setData({ ...data, hero: { ...data.hero, scrollingTiles: updated } });
                            }, `hero-tile-${idx}`)
                          }
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Alt Description</label>
                    <input
                      type="text"
                      value={tile.alt || ''}
                      onChange={(e) => {
                        const updated = [...(data.hero?.scrollingTiles || [])];
                        updated[idx] = { ...updated[idx], alt: e.target.value };
                        setData({ ...data, hero: { ...data.hero, scrollingTiles: updated } });
                      }}
                      className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="flex justify-between items-center pt-1">
                    <span className="text-[10px] text-zinc-500">Tile #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = (data.hero?.scrollingTiles || []).filter((_, i) => i !== idx);
                        setData({ ...data, hero: { ...data.hero, scrollingTiles: updated } });
                      }}
                      className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: SERVICES CARDS                                          */}
      {/* ============================================================== */}
      {activeTab === 'services' && (
        <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">5. Services Cards</h2>
              <p className="text-xs text-zinc-400">
                Card images, titles, and links displayed in the interactive animated services gallery.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const current = data.services || [];
                const newCard = {
                  id: `service-${Date.now()}`,
                  title: 'NEW PROGRAM',
                  imageSrc: '/images/service-muscle-hd.jpg',
                  link: '/services',
                };
                setData({ ...data, services: [...current, newCard] });
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-400 text-zinc-950 font-semibold text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Service Card</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {(data.services || []).map((service, idx) => (
              <div key={service.id || idx} className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl space-y-3">
                <div className="relative aspect-[3/4] rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800 group">
                  <img src={service.imageSrc} alt={service.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <label className="px-3 py-1.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold cursor-pointer hover:bg-amber-400 flex items-center gap-1.5 shadow-md">
                      {renderUploadBtnContent(`service-card-${idx}`, 'Upload Card Image')}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadState.key === `service-card-${idx}`}
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(e.target.files[0], (url) => {
                            const updated = [...(data.services || [])];
                            updated[idx] = { ...updated[idx], imageSrc: url };
                            setData({ ...data, services: updated });
                          }, `service-card-${idx}`)
                        }
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Card Title</label>
                  <input
                    type="text"
                    value={service.title || ''}
                    onChange={(e) => {
                      const updated = [...(data.services || [])];
                      updated[idx] = { ...updated[idx], title: e.target.value };
                      setData({ ...data, services: updated });
                    }}
                    className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs font-bold text-white focus:outline-none focus:border-amber-500 uppercase"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Link Destination</label>
                  <input
                    type="text"
                    value={service.link || ''}
                    onChange={(e) => {
                      const updated = [...(data.services || [])];
                      updated[idx] = { ...updated[idx], link: e.target.value };
                      setData({ ...data, services: updated });
                    }}
                    placeholder="/services"
                    className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex justify-between items-center pt-1 border-t border-zinc-900">
                  <span className="text-[10px] text-zinc-500 font-mono">{service.id}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = (data.services || []).filter((_, i) => i !== idx);
                      setData({ ...data, services: updated });
                    }}
                    className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: OUR MISSION & OUR GOALS                                 */}
      {/* ============================================================== */}
      {activeTab === 'mission-goals' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* OUR MISSION */}
            <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#FF1018] uppercase tracking-wider">
                <Compass className="w-4 h-4" />
                <span>Card 1: Our Mission</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Badge Tag</label>
                <input
                  type="text"
                  value={data.mission?.badge || ''}
                  onChange={(e) =>
                    setData({ ...data, mission: { ...data.mission, badge: e.target.value } })
                  }
                  className="w-full px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Title</label>
                <input
                  type="text"
                  value={data.mission?.title || ''}
                  onChange={(e) =>
                    setData({ ...data, mission: { ...data.mission, title: e.target.value } })
                  }
                  className="w-full px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm font-bold text-white uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Tagline</label>
                <input
                  type="text"
                  value={data.mission?.tagline || ''}
                  onChange={(e) =>
                    setData({ ...data, mission: { ...data.mission, tagline: e.target.value } })
                  }
                  className="w-full px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-[#FF1018] font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Description / Subtext</label>
                <textarea
                  rows={3}
                  value={data.mission?.description || ''}
                  onChange={(e) =>
                    setData({ ...data, mission: { ...data.mission, description: e.target.value } })
                  }
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300"
                />
              </div>

              {/* Mission List Items */}
              <div className="pt-2 border-t border-zinc-800/80">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-xs font-semibold text-white">Mission Core Points</label>
                  <button
                    type="button"
                    onClick={() => {
                      const items = data.mission?.items || [];
                      setData({
                        ...data,
                        mission: {
                          ...data.mission,
                          items: [...items, { title: 'New Point:', text: 'Point explanation.' }],
                        },
                      });
                    }}
                    className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {(data.mission?.items || []).map((item, idx) => (
                    <div key={idx} className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl space-y-2">
                      <div className="flex justify-between items-center">
                        <input
                          type="text"
                          value={item.title || ''}
                          onChange={(e) => {
                            const updated = [...(data.mission?.items || [])];
                            updated[idx] = { ...updated[idx], title: e.target.value };
                            setData({ ...data, mission: { ...data.mission, items: updated } });
                          }}
                          placeholder="Point Title"
                          className="px-2 py-1 bg-zinc-900 border border-zinc-800 rounded text-xs text-white font-bold w-2/3"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = (data.mission?.items || []).filter((_, i) => i !== idx);
                            setData({ ...data, mission: { ...data.mission, items: updated } });
                          }}
                          className="text-zinc-500 hover:text-red-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={item.text || ''}
                        onChange={(e) => {
                          const updated = [...(data.mission?.items || [])];
                          updated[idx] = { ...updated[idx], text: e.target.value };
                          setData({ ...data, mission: { ...data.mission, items: updated } });
                        }}
                        placeholder="Point description..."
                        className="w-full px-2 py-1 bg-zinc-900 border border-zinc-800 rounded text-xs text-zinc-300"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* OUR GOALS */}
            <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#FF1018] uppercase tracking-wider">
                <Target className="w-4 h-4" />
                <span>Card 2: Our Goals</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Badge Tag</label>
                <input
                  type="text"
                  value={data.goals?.badge || ''}
                  onChange={(e) =>
                    setData({ ...data, goals: { ...data.goals, badge: e.target.value } })
                  }
                  className="w-full px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Title</label>
                <input
                  type="text"
                  value={data.goals?.title || ''}
                  onChange={(e) =>
                    setData({ ...data, goals: { ...data.goals, title: e.target.value } })
                  }
                  className="w-full px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm font-bold text-white uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Tagline</label>
                <input
                  type="text"
                  value={data.goals?.tagline || ''}
                  onChange={(e) =>
                    setData({ ...data, goals: { ...data.goals, tagline: e.target.value } })
                  }
                  className="w-full px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-[#FF1018] font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Description / Subtext</label>
                <textarea
                  rows={3}
                  value={data.goals?.description || ''}
                  onChange={(e) =>
                    setData({ ...data, goals: { ...data.goals, description: e.target.value } })
                  }
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300"
                />
              </div>

              {/* Goals List Items */}
              <div className="pt-2 border-t border-zinc-800/80">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-xs font-semibold text-white">Goal Benchmarks</label>
                  <button
                    type="button"
                    onClick={() => {
                      const items = data.goals?.items || [];
                      setData({
                        ...data,
                        goals: {
                          ...data.goals,
                          items: [...items, { title: 'New Benchmark:', text: 'Goal explanation.' }],
                        },
                      });
                    }}
                    className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {(data.goals?.items || []).map((item, idx) => (
                    <div key={idx} className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl space-y-2">
                      <div className="flex justify-between items-center">
                        <input
                          type="text"
                          value={item.title || ''}
                          onChange={(e) => {
                            const updated = [...(data.goals?.items || [])];
                            updated[idx] = { ...updated[idx], title: e.target.value };
                            setData({ ...data, goals: { ...data.goals, items: updated } });
                          }}
                          placeholder="Benchmark Title"
                          className="px-2 py-1 bg-zinc-900 border border-zinc-800 rounded text-xs text-white font-bold w-2/3"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = (data.goals?.items || []).filter((_, i) => i !== idx);
                            setData({ ...data, goals: { ...data.goals, items: updated } });
                          }}
                          className="text-zinc-500 hover:text-red-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={item.text || ''}
                        onChange={(e) => {
                          const updated = [...(data.goals?.items || [])];
                          updated[idx] = { ...updated[idx], text: e.target.value };
                          setData({ ...data, goals: { ...data.goals, items: updated } });
                        }}
                        placeholder="Benchmark description..."
                        className="w-full px-2 py-1 bg-zinc-900 border border-zinc-800 rounded text-xs text-zinc-300"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 5: ABOUT SECTION TITLE & SUBTEXT                           */}
      {/* ============================================================== */}
      {activeTab === 'about' && (
        <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-white">7. About Section Title & Subtext</h2>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">Badge Title</label>
            <input
              type="text"
              value={data.about?.badge || ''}
              onChange={(e) =>
                setData({ ...data, about: { ...data.about, badge: e.target.value } })
              }
              placeholder="ABOUT MUSCLEGREED"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-[#FF1018] font-bold"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Heading Line 1</label>
              <input
                type="text"
                value={data.about?.headingLine1 || ''}
                onChange={(e) =>
                  setData({ ...data, about: { ...data.about, headingLine1: e.target.value } })
                }
                placeholder="BUILT FOR ATHLETES WHO"
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white uppercase font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Heading Outline Word</label>
              <input
                type="text"
                value={data.about?.headingOutline || ''}
                onChange={(e) =>
                  setData({ ...data, about: { ...data.about, headingOutline: e.target.value } })
                }
                placeholder="REFUSE"
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white uppercase font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Heading Highlight Word</label>
              <input
                type="text"
                value={data.about?.headingHighlight || ''}
                onChange={(e) =>
                  setData({ ...data, about: { ...data.about, headingHighlight: e.target.value } })
                }
                placeholder="MEDIOCRITY"
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-[#FF1018] uppercase font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">About Story Subtext</label>
            <textarea
              rows={4}
              value={data.about?.subText || ''}
              onChange={(e) =>
                setData({ ...data, about: { ...data.about, subText: e.target.value } })
              }
              placeholder="Founded in 2019 as the unapologetic antidote..."
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-300 leading-relaxed"
            />
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 6: TESTIMONIALS                                            */}
      {/* ============================================================== */}
      {activeTab === 'testimonials' && (
        <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">8. Testimonials</h2>
              <p className="text-xs text-zinc-400">Quotes and member avatars rotating in the testimonials 3D fan carousel.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                const current = data.testimonials || [];
                const newT = {
                  id: Date.now(),
                  avatar: '/images/avatar-1.jpg',
                  quote: '"The training energy here is unmatched."',
                  author: '- Member Name, Athlete',
                };
                setData({ ...data, testimonials: [...current, newT] });
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-400 text-zinc-950 font-semibold text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Testimonial</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(data.testimonials || []).map((t, idx) => (
              <div key={t.id || idx} className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-zinc-900 border border-zinc-700 shrink-0">
                    <img src={t.avatar} alt="Author" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <label className="px-2 py-1 rounded bg-zinc-800 text-zinc-300 text-[10px] cursor-pointer hover:bg-zinc-700 inline-flex items-center gap-1">
                      {renderUploadBtnContent(`testimonial-avatar-${idx}`, 'Upload Avatar', 'w-3 h-3')}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadState.key === `testimonial-avatar-${idx}`}
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(e.target.files[0], (url) => {
                            const updated = [...(data.testimonials || [])];
                            updated[idx] = { ...updated[idx], avatar: url };
                            setData({ ...data, testimonials: updated });
                          }, `testimonial-avatar-${idx}`)
                        }
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = (data.testimonials || []).filter((_, i) => i !== idx);
                      setData({ ...data, testimonials: updated });
                    }}
                    className="p-1.5 text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Quote</label>
                  <textarea
                    rows={2}
                    value={t.quote || ''}
                    onChange={(e) => {
                      const updated = [...(data.testimonials || [])];
                      updated[idx] = { ...updated[idx], quote: e.target.value };
                      setData({ ...data, testimonials: updated });
                    }}
                    className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Author & Credential</label>
                  <input
                    type="text"
                    value={t.author || ''}
                    onChange={(e) => {
                      const updated = [...(data.testimonials || [])];
                      updated[idx] = { ...updated[idx], author: e.target.value };
                      setData({ ...data, testimonials: updated });
                    }}
                    className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-amber-400 font-medium"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 7: CULTURE AT MUSCLE GREED (IMAGE OR VIDEO)                */}
      {/* ============================================================== */}
      {activeTab === 'culture' && (
        <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">9. Culture at MuscleGreed (Images & Videos)</h2>
              <p className="text-xs text-zinc-400">
                Highlights shown in the culture section with horizontal scroll, supporting video loops and photos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const current = data.culture || [];
                const newItem = {
                  id: `card-${Date.now()}`,
                  type: 'image',
                  src: '/images/culture-card-1-hd.jpg',
                  title: 'New Culture Highlight',
                };
                setData({ ...data, culture: [...current, newItem] });
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-400 text-zinc-950 font-semibold text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Culture Item</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(data.culture || []).map((item, idx) => (
              <div key={item.id || idx} className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-zinc-500 uppercase font-mono">Type:</span>
                    <select
                      value={item.type || 'image'}
                      onChange={(e) => {
                        const updated = [...(data.culture || [])];
                        updated[idx] = { ...updated[idx], type: e.target.value };
                        setData({ ...data, culture: updated });
                      }}
                      className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-xs text-white"
                    >
                      <option value="image">Image</option>
                      <option value="video">Video Loop</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const updated = (data.culture || []).filter((_, i) => i !== idx);
                      setData({ ...data, culture: updated });
                    }}
                    className="text-zinc-500 hover:text-red-400 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Media Preview */}
                <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800 group">
                  {item.type === 'video' ? (
                    <video
                      src={item.src}
                      poster={item.poster}
                      muted
                      loop
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img src={item.src} alt={item.title} className="w-full h-full object-cover" />
                  )}

                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2">
                    <label className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold cursor-pointer hover:bg-amber-400 flex items-center gap-1.5 shadow-md">
                      {renderUploadBtnContent(`culture-media-${idx}`, `Upload ${item.type === 'video' ? 'Video' : 'Image'}`, 'w-3 h-3')}
                      <input
                        type="file"
                        accept={item.type === 'video' ? 'video/mp4,video/webm' : 'image/*'}
                        disabled={uploadState.key === `culture-media-${idx}`}
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(e.target.files[0], (url) => {
                            const updated = [...(data.culture || [])];
                            updated[idx] = { ...updated[idx], src: url };
                            setData({ ...data, culture: updated });
                          }, `culture-media-${idx}`)
                        }
                      />
                    </label>

                    {item.type === 'video' && (
                      <label className="px-2.5 py-1 rounded-lg bg-zinc-800 text-zinc-200 text-[10px] cursor-pointer hover:bg-zinc-700 flex items-center gap-1 shadow-md">
                        {renderUploadBtnContent(`culture-poster-${idx}`, 'Upload Poster', 'w-3 h-3')}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadState.key === `culture-poster-${idx}`}
                          className="hidden"
                          onChange={(e) =>
                            handleFileUpload(e.target.files[0], (url) => {
                              const updated = [...(data.culture || [])];
                              updated[idx] = { ...updated[idx], poster: url };
                              setData({ ...data, culture: updated });
                            }, `culture-poster-${idx}`)
                          }
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Highlight Title</label>
                  <input
                    type="text"
                    value={item.title || ''}
                    onChange={(e) => {
                      const updated = [...(data.culture || [])];
                      updated[idx] = { ...updated[idx], title: e.target.value };
                      setData({ ...data, culture: updated });
                    }}
                    className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-white"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 8: STATS CARD CONTENT IN HOMEPAGE                          */}
      {/* ============================================================== */}
      {activeTab === 'stats' && (
        <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">10. Stats Card Content in Homepage</h2>
              <p className="text-xs text-zinc-400">
                Key numerical achievements (e.g. 18,000 Sq Ft Iron Floor, 40,000+ Lbs Steel).
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const current = data.stats || [];
                const newStat = {
                  value: '100+',
                  label: 'Competition Racks',
                  highlight: false,
                };
                setData({ ...data, stats: [...current, newStat] });
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-400 text-zinc-950 font-semibold text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Stat Card</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(data.stats || []).map((stat, idx) => (
              <div key={idx} className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-zinc-500 uppercase font-mono">Card #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = (data.stats || []).filter((_, i) => i !== idx);
                      setData({ ...data, stats: updated });
                    }}
                    className="text-zinc-500 hover:text-red-400 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Figure / Value</label>
                  <input
                    type="text"
                    value={stat.value || ''}
                    onChange={(e) => {
                      const updated = [...(data.stats || [])];
                      updated[idx] = { ...updated[idx], value: e.target.value };
                      setData({ ...data, stats: updated });
                    }}
                    placeholder="18,000"
                    className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-lg font-black text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Label</label>
                  <input
                    type="text"
                    value={stat.label || ''}
                    onChange={(e) => {
                      const updated = [...(data.stats || [])];
                      updated[idx] = { ...updated[idx], label: e.target.value };
                      setData({ ...data, stats: updated });
                    }}
                    placeholder="Sq Ft Iron Floor"
                    className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-zinc-900">
                  <span className="text-xs text-zinc-400">Red Highlight</span>
                  <input
                    type="checkbox"
                    checked={!!stat.highlight}
                    onChange={(e) => {
                      const updated = [...(data.stats || [])];
                      updated[idx] = { ...updated[idx], highlight: e.target.checked };
                      setData({ ...data, stats: updated });
                    }}
                    className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 bg-zinc-900 border-zinc-700 cursor-pointer"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
