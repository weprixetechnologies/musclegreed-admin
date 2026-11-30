'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';

export const COLOR_SCHEMES = {
  red: {
    id: 'red',
    name: 'Crimson Red (MuscleGreed Signature)',
    primaryColor: '#FF1018',
    primaryHover: '#ff2b32',
    primaryDark: '#B90000',
    primaryGlow: 'rgba(255, 16, 24, 0.35)',
    primarySubtle: 'rgba(255, 16, 24, 0.12)',
    primaryBorder: 'rgba(255, 16, 24, 0.3)',
    previewColor: '#FF1018',
  },
  gold: {
    id: 'gold',
    name: 'Championship Gold / Amber',
    primaryColor: '#f59e0b',
    primaryHover: '#fbbf24',
    primaryDark: '#d97706',
    primaryGlow: 'rgba(245, 158, 11, 0.35)',
    primarySubtle: 'rgba(245, 158, 11, 0.12)',
    primaryBorder: 'rgba(245, 158, 11, 0.3)',
    previewColor: '#f59e0b',
  },
  emerald: {
    id: 'emerald',
    name: 'Savage Emerald Green',
    primaryColor: '#10b981',
    primaryHover: '#34d399',
    primaryDark: '#059669',
    primaryGlow: 'rgba(16, 185, 129, 0.35)',
    primarySubtle: 'rgba(16, 185, 129, 0.12)',
    primaryBorder: 'rgba(16, 185, 129, 0.3)',
    previewColor: '#10b981',
  },
  cyan: {
    id: 'cyan',
    name: 'Electric Cyan / Titanium Blue',
    primaryColor: '#06b6d4',
    primaryHover: '#22d3ee',
    primaryDark: '#0891b2',
    primaryGlow: 'rgba(6, 182, 212, 0.35)',
    primarySubtle: 'rgba(6, 182, 212, 0.12)',
    primaryBorder: 'rgba(6, 182, 212, 0.3)',
    previewColor: '#06b6d4',
  },
  purple: {
    id: 'purple',
    name: 'Royal Power Purple',
    primaryColor: '#8b5cf6',
    primaryHover: '#a78bfa',
    primaryDark: '#7c3aed',
    primaryGlow: 'rgba(139, 92, 246, 0.35)',
    primarySubtle: 'rgba(139, 92, 246, 0.12)',
    primaryBorder: 'rgba(139, 92, 246, 0.3)',
    previewColor: '#8b5cf6',
  },
  orange: {
    id: 'orange',
    name: 'Blaze Orange / Forge Flame',
    primaryColor: '#f97316',
    primaryHover: '#fb923c',
    primaryDark: '#ea580c',
    primaryGlow: 'rgba(249, 115, 22, 0.35)',
    primarySubtle: 'rgba(249, 115, 22, 0.12)',
    primaryBorder: 'rgba(249, 115, 22, 0.3)',
    previewColor: '#f97316',
  },
};

export function hexToRgba(hex, alpha = 0.35) {
  if (!hex || typeof hex !== 'string') return `rgba(245, 158, 11, ${alpha})`;
  let clean = hex.replace('#', '');
  if (clean.length === 3) {
    clean = clean.split('').map((c) => c + c).join('');
  }
  const num = parseInt(clean, 16);
  if (isNaN(num)) return `rgba(245, 158, 11, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function adjustHexBrightness(hex, percent) {
  if (!hex || typeof hex !== 'string') return hex;
  let clean = hex.replace('#', '');
  if (clean.length === 3) {
    clean = clean.split('').map((c) => c + c).join('');
  }
  const num = parseInt(clean, 16);
  if (isNaN(num)) return hex;
  let r = (num >> 16) + Math.round(255 * (percent / 100));
  let g = ((num >> 8) & 255) + Math.round(255 * (percent / 100));
  let b = (num & 255) + Math.round(255 * (percent / 100));

  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));

  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const DEFAULT_BRANDING = {
  logoUrl: '',
  logoText: 'MUSCLE',
  logoHighlight: 'GREED',
  tagline: 'Control Panel',
  displayMode: 'text',
  colorScheme: 'gold', // admin defaults to gold/amber or matches
  primaryColor: '#f59e0b',
  primaryHover: '#fbbf24',
  primaryDark: '#d97706',
  primaryGlow: 'rgba(245, 158, 11, 0.35)',
  primarySubtle: 'rgba(245, 158, 11, 0.12)',
  primaryBorder: 'rgba(245, 158, 11, 0.3)',
  syncAdminTheme: true,
};

const BrandingContext = createContext({
  branding: DEFAULT_BRANDING,
  loading: true,
  refreshBranding: () => {},
  saveBranding: async () => {},
});

export function BrandingProvider({ children }) {
  const [branding, setBranding] = useState(DEFAULT_BRANDING);
  const [loading, setLoading] = useState(true);

  const applyCssVariables = useCallback((b) => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;

    // Determine color
    const primary = b.primaryColor || '#f59e0b';
    const hover = b.primaryHover || adjustHexBrightness(primary, 15);
    const dark = b.primaryDark || adjustHexBrightness(primary, -15);
    const glow = b.primaryGlow || hexToRgba(primary, 0.35);
    const subtle = b.primarySubtle || hexToRgba(primary, 0.12);
    const border = b.primaryBorder || hexToRgba(primary, 0.3);

    root.style.setProperty('--primary', primary);
    root.style.setProperty('--primary-hover', hover);
    root.style.setProperty('--primary-dark', dark);
    root.style.setProperty('--primary-glow', glow);
    root.style.setProperty('--primary-subtle', subtle);
    root.style.setProperty('--primary-border', border);

    // Dynamic Tailwind v4 overrides
    root.style.setProperty('--color-amber-400', hover);
    root.style.setProperty('--color-amber-500', primary);
    root.style.setProperty('--color-amber-600', dark);
  }, []);

  const fetchBranding = useCallback(async () => {
    try {
      const res = await api.get('/branding');
      if (res.data?.success && res.data?.data) {
        const merged = { ...DEFAULT_BRANDING, ...res.data.data };
        setBranding(merged);
        applyCssVariables(merged);
      }
    } catch (err) {
      console.warn('Could not fetch branding:', err);
    } finally {
      setLoading(false);
    }
  }, [applyCssVariables]);

  const saveBranding = async (updatedFields) => {
    const updated = { ...branding, ...updatedFields };
    setBranding(updated);
    applyCssVariables(updated);

    const res = await api.put('/admin/branding', updated);
    if (res.data?.success) {
      setBranding({ ...DEFAULT_BRANDING, ...res.data.data });
      applyCssVariables(res.data.data);
      return res.data.data;
    }
    throw new Error(res.data?.message || 'Failed to save branding.');
  };

  useEffect(() => {
    applyCssVariables(branding);
    fetchBranding();
  }, [fetchBranding, applyCssVariables]);

  return (
    <BrandingContext.Provider
      value={{
        branding,
        loading,
        refreshBranding: fetchBranding,
        saveBranding,
      }}
    >
      {children}
    </BrandingContext.Provider>
  );
}

export function useBranding() {
  return useContext(BrandingContext);
}
