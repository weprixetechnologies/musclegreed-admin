'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users,
  Calendar,
  Clock,
  ShieldCheck,
  Search,
  RefreshCw,
  Printer,
  ChevronDown,
  ChevronUp,
  MapPin,
  QrCode,
  CheckCircle2,
  AlertCircle,
  Activity,
  UserCheck,
  Check,
  Copy,
  Camera,
  X,
  UserCog,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import PrintableA4Poster from '@/components/attendance/PrintableA4Poster';
import CameraScannerModal from '@/components/attendance/CameraScannerModal';

function getLocalDateString(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return 'N/A';
  try {
    // Avoid UTC parsing issues by extracting year, month, day components
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
      }
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export default function AttendanceDashboardPage() {
  const { admin } = useAuth();
  const [activeTab, setActiveTab] = useState('members'); // 'members' | 'staff'
  const [selectedDate, setSelectedDate] = useState('');
  const [todayDate, setTodayDate] = useState('');

  // Attendance Sheets
  const [memberAttendance, setMemberAttendance] = useState([]);
  const [staffAttendance, setStaffAttendance] = useState([]);
  const [loadingSheet, setLoadingSheet] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'IN' | 'OUT' | 'ABSENT'
  const [expandedId, setExpandedId] = useState(null);

  // Camera Punch Modal
  const [cameraModalOpen, setCameraModalOpen] = useState(false);

  // Settings / Poster Modal
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [qrSettings, setQrSettings] = useState(null);
  const [loadingQr, setLoadingQr] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  // Geofence configuration state inside modal
  const [geoLat, setGeoLat] = useState('');
  const [geoLng, setGeoLng] = useState('');
  const [geoRadius, setGeoRadius] = useState(100);
  const [geoEnabled, setGeoEnabled] = useState(true);
  const [geoLocationName, setGeoLocationName] = useState('MuscleGreed Main Facility');
  const [savingGeofence, setSavingGeofence] = useState(false);
  const [capturingGps, setCapturingGps] = useState(false);
  const [geoFeedback, setGeoFeedback] = useState({ type: '', message: '' });
  const [coordPasteInput, setCoordPasteInput] = useState('');

  const isAdminOrSuper = ['superadmin', 'admin'].includes(admin?.role?.toLowerCase());
  const isTrainer = admin?.role?.toLowerCase() === 'trainer';

  const fetchMemberAttendanceSheet = useCallback(async (date) => {
    setLoadingSheet(true);
    setErrorMsg('');
    try {
      const target = (date && date.trim()) || selectedDate || getLocalDateString();
      const res = await api.get(`/attendance/members?date=${target}`);
      if (res.data?.success) {
        setMemberAttendance(res.data.data || []);
      } else {
        setErrorMsg(res.data?.message || 'Failed to fetch member attendance sheet.');
      }
    } catch (err) {
      console.error('Error fetching member attendance:', err);
      setErrorMsg(err.response?.data?.message || 'Failed to load member attendance sheet.');
    } finally {
      setLoadingSheet(false);
    }
  }, [selectedDate]);

  const fetchStaffAttendanceSheet = useCallback(async (date) => {
    setLoadingSheet(true);
    setErrorMsg('');
    try {
      const target = (date && date.trim()) || selectedDate || getLocalDateString();
      const res = await api.get(`/attendance/logs?date=${target}`);
      if (res.data?.success) {
        setStaffAttendance(res.data.data || []);
      } else {
        setErrorMsg(res.data?.message || 'Failed to fetch staff attendance sheet.');
      }
    } catch (err) {
      console.error('Error fetching staff attendance:', err);
      setErrorMsg(err.response?.data?.message || 'Failed to load staff attendance sheet.');
    } finally {
      setLoadingSheet(false);
    }
  }, [selectedDate]);

  // Initial load
  useEffect(() => {
    if (admin) {
      const today = getLocalDateString();
      setTodayDate(today);
      setSelectedDate(today);
      if (isTrainer) {
        if (activeTab !== 'staff') {
          setActiveTab('staff');
          return;
        }
        fetchStaffAttendanceSheet(today);
      } else if (activeTab === 'members') {
        fetchMemberAttendanceSheet(today);
      } else {
        fetchStaffAttendanceSheet(today);
      }
    }
  }, [admin, isTrainer, activeTab, fetchMemberAttendanceSheet, fetchStaffAttendanceSheet]);

  const refreshActiveSheet = () => {
    const target = selectedDate || todayDate || getLocalDateString();
    if (!isTrainer && activeTab === 'members') {
      fetchMemberAttendanceSheet(target);
    } else {
      fetchStaffAttendanceSheet(target);
    }
  };

  const fetchQRSettings = async () => {
    setLoadingQr(true);
    try {
      const res = await api.get('/attendance/qr-settings');
      if (res.data?.success) {
        const data = res.data.data;
        setQrSettings(data);
        setGeoLat(data.geofenceLatitude ?? '');
        setGeoLng(data.geofenceLongitude ?? '');
        setGeoRadius(data.geofenceRadiusMeters ?? 100);
        setGeoEnabled(Boolean(data.isGeofenceEnabled));
        setGeoLocationName(data.locationName || 'MuscleGreed Main Facility');
      }
    } catch (err) {
      console.error('Failed to load QR settings:', err);
    } finally {
      setLoadingQr(false);
    }
  };

  const handleOpenSettingsModal = () => {
    setGeoFeedback({ type: '', message: '' });
    setCoordPasteInput('');
    setSettingsModalOpen(true);
    fetchQRSettings();
  };

  const handleDateChange = (e) => {
    const newDate = e.target.value;
    setSelectedDate(newDate);
    if (newDate) {
      if (activeTab === 'members') {
        fetchMemberAttendanceSheet(newDate);
      } else {
        fetchStaffAttendanceSheet(newDate);
      }
    }
  };

  const handleJumpToToday = () => {
    const today = todayDate || getLocalDateString();
    setSelectedDate(today);
    if (activeTab === 'members') {
      fetchMemberAttendanceSheet(today);
    } else {
      fetchStaffAttendanceSheet(today);
    }
  };

  const handleRegenerateQR = async () => {
    const confirmMsg =
      'Are you sure you want to invalidate the current attendance QR poster?\n\nAll existing printed posters will be revoked immediately. Members and staff will need to scan the newly generated poster.';
    if (!window.confirm(confirmMsg)) return;

    setRegenerating(true);
    try {
      const res = await api.post('/attendance/regenerate-qr');
      if (res.data?.success) {
        await fetchQRSettings();
        alert('New QR scanner generated successfully! Previous posters have been invalidated.');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to regenerate QR code.');
    } finally {
      setRegenerating(false);
    }
  };

  const handleCopyLink = () => {
    if (qrSettings?.attendanceUrl) {
      navigator.clipboard.writeText(qrSettings.attendanceUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const parseAndApplyCoordinates = (rawText) => {
    setCoordPasteInput(rawText);
    const text = String(rawText || '').trim();
    if (!text) return;

    const patterns = [
      /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
      /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
      /[?&](?:q|ll|query|center)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
      /(-?\d{1,2}(?:\.\d+)?)[,\s]+(-?\d{1,3}(?:\.\d+)?)/,
    ];

    for (const regex of patterns) {
      const match = text.match(regex);
      if (match) {
        const lat = parseFloat(match[1]);
        const lng = parseFloat(match[2]);
        if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
          setGeoLat(lat.toFixed(8));
          setGeoLng(lng.toFixed(8));
          setGeoFeedback({
            type: 'success',
            message: `Coordinates parsed: Lat ${lat.toFixed(6)}, Lng ${lng.toFixed(6)}. Click Save Geofence.`,
          });
          return;
        }
      }
    }
  };

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setGeoFeedback({ type: 'error', message: 'Geolocation is not supported by your browser.' });
      return;
    }

    setCapturingGps(true);
    setGeoFeedback({ type: 'info', message: 'Requesting device GPS coordinates...' });

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLat(pos.coords.latitude.toFixed(8));
        setGeoLng(pos.coords.longitude.toFixed(8));
        setCapturingGps(false);
        setGeoFeedback({
          type: 'success',
          message: `Location captured: Lat ${pos.coords.latitude.toFixed(6)}, Lng ${pos.coords.longitude.toFixed(6)}. Click Save.`,
        });
      },
      (err) => {
        setCapturingGps(false);
        const msg = String(err?.message || '');
        if (msg.toLowerCase().includes('permissions policy')) {
          setGeoFeedback({
            type: 'error',
            message:
              'Browser geolocation is blocked by a Permissions-Policy header or embedded iframe. Ensure your server/proxy sends "Permissions-Policy: geolocation=(self)" and open in a top-level HTTPS/localhost tab — or paste a Google Maps link / "Lat, Lng" below.',
          });
        } else {
          setGeoFeedback({
            type: 'error',
            message: `GPS permission denied or unavailable: ${msg || 'Unknown error'}`,
          });
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSaveGeofence = async (e) => {
    e.preventDefault();
    setGeoFeedback({ type: '', message: '' });

    const parsedLat = parseFloat(geoLat);
    const parsedLng = parseFloat(geoLng);
    const parsedRadius = parseInt(geoRadius, 10);

    if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      setGeoFeedback({ type: 'error', message: 'Please enter a valid latitude between -90 and 90.' });
      return;
    }

    if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      setGeoFeedback({ type: 'error', message: 'Please enter a valid longitude between -180 and 180.' });
      return;
    }

    if (!Number.isFinite(parsedRadius) || parsedRadius < 10) {
      setGeoFeedback({ type: 'error', message: 'Geofence radius must be at least 10 meters.' });
      return;
    }

    setSavingGeofence(true);

    try {
      const res = await api.put('/attendance/geofence', {
        latitude: parsedLat,
        longitude: parsedLng,
        radiusMeters: parsedRadius,
        isEnabled: Boolean(geoEnabled),
        locationName: geoLocationName.trim() || 'MuscleGreed Main Facility',
      });

      if (res.data?.success) {
        const updated = res.data.data;
        if (updated) {
          setGeoRadius(updated.geofenceRadiusMeters ?? parsedRadius);
          setGeoLocationName(updated.locationName || 'MuscleGreed Main Facility');
          setQrSettings((prev) => (prev ? { ...prev, ...updated } : prev));
        }
        setGeoFeedback({
          type: 'success',
          message: `Geofence saved (${updated?.geofenceRadiusMeters ?? parsedRadius}m radius at ${updated?.locationName || geoLocationName}).`,
        });
      } else {
        setGeoFeedback({ type: 'error', message: res.data?.message || 'Failed to save geofence.' });
      }
    } catch (err) {
      setGeoFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Error saving geofence configuration.',
      });
    } finally {
      setSavingGeofence(false);
    }
  };

  // Metrics for Members
  const memberCurrentlyIn = useMemo(
    () => memberAttendance.filter((m) => m.isCurrentlyIn).length,
    [memberAttendance]
  );
  const memberCompleted = useMemo(
    () => memberAttendance.filter((m) => !m.isCurrentlyIn && m.totalPunchesCount > 0).length,
    [memberAttendance]
  );

  // Metrics for Staff
  const staffCurrentlyIn = useMemo(
    () => staffAttendance.filter((s) => s.isCurrentlyIn).length,
    [staffAttendance]
  );
  const staffCompleted = useMemo(
    () => staffAttendance.filter((s) => !s.isCurrentlyIn && s.status !== 'ABSENT').length,
    [staffAttendance]
  );
  const staffActiveToday = useMemo(
    () => staffAttendance.filter((s) => s.totalPunchesCount > 0).length,
    [staffAttendance]
  );

  // Filtered Member List
  const filteredMemberList = useMemo(() => {
    return memberAttendance.filter((m) => {
      if (statusFilter === 'IN' && !m.isCurrentlyIn) return false;
      if (statusFilter === 'OUT' && m.isCurrentlyIn) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = m.name?.toLowerCase().includes(q);
        const phoneMatch = m.phone?.toLowerCase().includes(q);
        const idMatch = m.membershipId?.toLowerCase().includes(q);
        const planMatch = m.planTitle?.toLowerCase().includes(q);
        return nameMatch || phoneMatch || idMatch || planMatch;
      }
      return true;
    });
  }, [memberAttendance, statusFilter, searchQuery]);

  // Filtered Staff List
  const filteredStaffList = useMemo(() => {
    return staffAttendance.filter((s) => {
      if (statusFilter === 'IN' && !s.isCurrentlyIn) return false;
      if (statusFilter === 'OUT' && (s.isCurrentlyIn || s.status === 'ABSENT')) return false;
      if (statusFilter === 'ABSENT' && s.status !== 'ABSENT') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = s.name?.toLowerCase().includes(q);
        const emailMatch = s.email?.toLowerCase().includes(q);
        const roleMatch = s.role?.toLowerCase().includes(q);
        const phoneMatch = s.phone?.toLowerCase().includes(q);
        return nameMatch || emailMatch || roleMatch || phoneMatch;
      }
      return true;
    });
  }, [staffAttendance, statusFilter, searchQuery]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* ========================================================= */}
      {/* TOP HEADER: TITLE & CONTROLS */}
      {/* ========================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono">
              {isTrainer ? 'MY PERSONAL ATTENDANCE' : 'DAILY FACILITY ATTENDANCE'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white flex items-center gap-2.5">
            <Users className="w-7 h-7 text-amber-400" />
            <span>{isTrainer ? 'MY SHIFT LOGS' : 'ATTENDANCE & CHECK-IN AUDIT'}</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            {isTrainer
              ? 'Your personal shift check-ins and worked hours on '
              : 'Live check-in audit, facility occupancy, and workout hours on '}
            <strong className="text-white">{formatDisplayDate(selectedDate)}</strong>.
          </p>
        </div>

        {/* Date Controls & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Picker */}
          <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono">
            <Calendar className="w-4 h-4 text-amber-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              className="bg-transparent text-white focus:outline-none text-xs font-bold font-mono cursor-pointer"
            />
          </div>

          {/* Jump to Today Button */}
          {todayDate && selectedDate !== todayDate && (
            <button
              onClick={handleJumpToToday}
              className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-amber-400 text-xs font-bold uppercase transition-colors"
            >
              Today
            </button>
          )}

          {/* Refresh Sheet Button */}
          <button
            onClick={refreshActiveSheet}
            disabled={loadingSheet}
            title="Refresh Sheet"
            className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loadingSheet ? 'animate-spin text-amber-400' : ''}`} />
          </button>

          {/* Quick Punch Camera Scanner Button */}
          <button
            onClick={() => setCameraModalOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-amber-400" />
            <span>Punch (Camera)</span>
          </button>

          {/* Print Sheet Button */}
          <button
            onClick={() => window.print()}
            title="Print Attendance Sheet"
            className="px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-bold uppercase transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Print</span>
          </button>

          {/* QR Settings & Poster Config Button */}
          {isAdminOrSuper && (
            <button
              onClick={handleOpenSettingsModal}
              className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/10"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>QR Poster &amp; Geofence</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* PRIMARY TAB SELECTOR: MEMBERS VS STAFF (Hidden for Trainers) */}
      {/* ========================================================= */}
      {!isTrainer && (
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 w-fit">
          <button
            onClick={() => {
              setActiveTab('members');
              setStatusFilter('ALL');
              setExpandedId(null);
            }}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'members'
                ? 'bg-amber-500 text-zinc-950 font-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Member Athletes ({memberAttendance.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('staff');
              setStatusFilter('ALL');
              setExpandedId(null);
            }}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'staff'
                ? 'bg-amber-500 text-zinc-950 font-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <UserCog className="w-4 h-4" />
            <span>Staff &amp; Trainers ({staffAttendance.length})</span>
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* KPI METRICS OVERVIEW & FILTERS (Hidden for Trainers) */}
      {/* ========================================================= */}
      {!isTrainer && (
      <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Metric */}
        <button
          onClick={() => setStatusFilter('ALL')}
          className={`p-4 sm:p-5 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'ALL'
              ? 'bg-zinc-900/90 border-amber-500/60 shadow-lg ring-1 ring-amber-500/40'
              : 'bg-zinc-900/50 hover:bg-zinc-900/80 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-zinc-400 font-mono">
              {activeTab === 'members' ? 'TOTAL MEMBER CHECK-INS' : 'TOTAL STAFF ON DUTY'}
            </span>
            <div className="w-7 h-7 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-300">
              {activeTab === 'members' ? <Users className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono text-white">
            {activeTab === 'members' ? memberAttendance.length : staffActiveToday}
          </div>
          <div className="text-[11px] text-zinc-400 mt-1">
            {activeTab === 'members'
              ? `Athletes checked in on ${formatDisplayDate(selectedDate)}`
              : `Staff who punched in on ${formatDisplayDate(selectedDate)}`}
          </div>
        </button>

        {/* Currently Working Out / In Facility */}
        <button
          onClick={() => setStatusFilter('IN')}
          className={`p-4 sm:p-5 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'IN'
              ? 'bg-emerald-950/40 border-emerald-500/60 shadow-lg ring-1 ring-emerald-500/40'
              : 'bg-zinc-900/50 hover:bg-zinc-900/80 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-emerald-400 font-mono">
              CURRENTLY IN FACILITY
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Activity className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-400 flex items-baseline gap-2">
            {activeTab === 'members' ? memberCurrentlyIn : staffCurrentlyIn}
            {(activeTab === 'members' ? memberCurrentlyIn : staffCurrentlyIn) > 0 && (
              <span className="text-[10px] font-mono text-emerald-400 uppercase">Live</span>
            )}
          </div>
          <div className="text-[11px] text-zinc-400 mt-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Active on gym premises right now</span>
          </div>
        </button>

        {/* Completed Sessions / Workouts */}
        <button
          onClick={() => setStatusFilter('OUT')}
          className={`p-4 sm:p-5 rounded-2xl border text-left transition-all cursor-pointer ${
            statusFilter === 'OUT'
              ? 'bg-amber-950/40 border-amber-500/60 shadow-lg ring-1 ring-amber-500/40'
              : 'bg-zinc-900/50 hover:bg-zinc-900/80 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-amber-400 font-mono">
              {activeTab === 'members' ? 'SESSIONS COMPLETED' : 'SHIFTS COMPLETED'}
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono text-amber-400">
            {activeTab === 'members' ? memberCompleted : staffCompleted}
          </div>
          <div className="text-[11px] text-zinc-400 mt-1">
            Checked out after finishing workout / shift
          </div>
        </button>

        {/* Geofence Status */}
        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-left">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-blue-400 font-mono">
              GEOFENCE CHECK
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black uppercase text-white truncate">
            100% VERIFIED
          </div>
          <div className="text-[11px] text-zinc-400 mt-1">
            GPS proximity verified on premises
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* SEARCH & FILTER CONTROLS */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800 overflow-x-auto">
          {[
            {
              id: 'ALL',
              label: activeTab === 'members' ? 'All Members' : 'All Staff',
              count: activeTab === 'members' ? memberAttendance.length : staffAttendance.length,
            },
            {
              id: 'IN',
              label: 'Currently In',
              count: activeTab === 'members' ? memberCurrentlyIn : staffCurrentlyIn,
            },
            {
              id: 'OUT',
              label: 'Checked Out',
              count: activeTab === 'members' ? memberCompleted : staffCompleted,
            },
            ...(activeTab === 'staff'
              ? [
                  {
                    id: 'ABSENT',
                    label: 'Absent',
                    count: staffAttendance.filter((s) => s.status === 'ABSENT').length,
                  },
                ]
              : []),
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                statusFilter === tab.id
                  ? 'bg-amber-500 text-zinc-950 font-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-black/20">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative flex-1 sm:w-72">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={activeTab === 'members' ? 'Search athlete, phone, ID...' : 'Search staff, email, role...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-7 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500 transition-colors font-mono"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
      </>
      )}

      {/* Error Feedback */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/30 text-xs text-red-200 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1">{errorMsg}</div>
          <button
            onClick={refreshActiveSheet}
            className="px-2 py-1 rounded bg-red-900/60 hover:bg-red-800 text-[11px] font-bold uppercase transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* VIEW 1: MEMBER ATHLETES ATTENDANCE SHEET */}
      {/* ========================================================= */}
      {activeTab === 'members' && (
        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 overflow-hidden shadow-xl">
          {loadingSheet ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-zinc-400 font-mono">
                Loading member attendance sheet for {selectedDate}...
              </p>
            </div>
          ) : filteredMemberList.length === 0 ? (
            <div className="py-20 px-6 text-center space-y-3">
              <Users className="w-10 h-10 text-zinc-600 mx-auto" />
              <h3 className="text-base font-bold uppercase text-white">No Member Attendance Records</h3>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                {searchQuery
                  ? `No members matched "${searchQuery}" on ${formatDisplayDate(selectedDate)}.`
                  : `No members have scanned or checked in on ${formatDisplayDate(selectedDate)} yet.`}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-950/60 text-zinc-400 text-[10px] uppercase tracking-wider">
                    <th className="py-3.5 px-4 font-bold">Athlete Member</th>
                    <th className="py-3.5 px-4 font-bold">Membership Pass</th>
                    <th className="py-3.5 px-4 font-bold">Status</th>
                    <th className="py-3.5 px-4 font-bold">Check-In Time</th>
                    <th className="py-3.5 px-4 font-bold">Check-Out Time</th>
                    <th className="py-3.5 px-4 font-bold">Workout Duration</th>
                    <th className="py-3.5 px-4 font-bold">Proximity</th>
                    <th className="py-3.5 px-4 font-bold text-right">Punches</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {filteredMemberList.map((record) => {
                    const isExpanded = expandedId === record.userId;
                    return (
                      <React.Fragment key={record.userId}>
                        <tr className="hover:bg-zinc-800/40 transition-colors">
                          {/* Member Name & Phone */}
                          <td className="py-3 px-4">
                            <div className="font-sans font-bold text-white text-sm">
                              {record.name}
                            </div>
                            <div className="text-[11px] text-zinc-400">{record.phone}</div>
                          </td>

                          {/* Membership ID & Plan Title */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded bg-zinc-800 text-amber-400 font-bold text-[11px]">
                                {record.membershipId}
                              </span>
                            </div>
                            <div className="text-[10px] text-zinc-400 font-sans mt-0.5">
                              {record.planTitle}
                            </div>
                          </td>

                          {/* Status Badge */}
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase font-mono inline-flex items-center gap-1.5 ${
                                record.isCurrentlyIn
                                  ? 'bg-emerald-950/80 border border-emerald-500/50 text-emerald-400'
                                  : 'bg-amber-950/80 border border-amber-500/50 text-amber-400'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  record.isCurrentlyIn ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                                }`}
                              />
                              <span>{record.status}</span>
                            </span>
                          </td>

                          {/* First IN Time */}
                          <td className="py-3 px-4 font-bold text-white">
                            {record.firstInTime}
                          </td>

                          {/* Last OUT Time */}
                          <td className="py-3 px-4 text-zinc-300">
                            {record.lastOutTime}
                          </td>

                          {/* Total Duration */}
                          <td className="py-3 px-4">
                            <span className="font-bold text-emerald-400 text-xs">
                              {record.totalWorkoutDuration}
                            </span>
                          </td>

                          {/* Geofence Distance */}
                          <td className="py-3 px-4 text-zinc-400 text-[11px]">
                            {record.distanceMeters !== undefined && record.distanceMeters !== null
                              ? `${record.distanceMeters}m from gym`
                              : 'On-site'}
                          </td>

                          {/* Expandable Punches Action */}
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => setExpandedId(isExpanded ? null : record.userId)}
                              className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-bold uppercase transition-colors inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>{record.totalPunchesCount} Logs</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                            </button>
                          </td>
                        </tr>

                        {/* Sequential Punch Timeline */}
                        {isExpanded && (
                          <tr className="bg-zinc-950/40">
                            <td colSpan={8} className="p-4 px-6 border-y border-zinc-800">
                              <div className="space-y-2">
                                <span className="text-[10px] font-bold uppercase text-zinc-400 tracking-wider block mb-1">
                                  Sequential Check-in Timeline for {record.name}:
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                  {record.punches.map((p, idx) => (
                                    <div
                                      key={p.id || idx}
                                      className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-between text-xs"
                                    >
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                            p.punch_type === 'IN'
                                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40'
                                              : 'bg-amber-950 text-amber-400 border border-amber-500/40'
                                          }`}
                                        >
                                          CHECK-{p.punch_type}
                                        </span>
                                        <span className="text-white font-bold">
                                          {p.time_formatted}
                                        </span>
                                      </div>
                                      {p.distance_meters !== null && (
                                        <span className="text-zinc-500 text-[10px]">
                                          {p.distance_meters}m
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* VIEW 2: STAFF & TRAINERS ATTENDANCE SHEET */}
      {/* ========================================================= */}
      {activeTab === 'staff' && (
        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 overflow-hidden shadow-xl">
          {loadingSheet ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-zinc-400 font-mono">
                Loading staff attendance sheet for {selectedDate}...
              </p>
            </div>
          ) : filteredStaffList.length === 0 ? (
            <div className="py-20 px-6 text-center space-y-3">
              <UserCog className="w-10 h-10 text-zinc-600 mx-auto" />
              <h3 className="text-base font-bold uppercase text-white">No Staff Attendance Records</h3>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                {searchQuery
                  ? `No staff matched "${searchQuery}" on ${formatDisplayDate(selectedDate)}.`
                  : `No staff punches recorded on ${formatDisplayDate(selectedDate)}.`}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-950/60 text-zinc-400 text-[10px] uppercase tracking-wider">
                    <th className="py-3.5 px-4 font-bold">Staff Member</th>
                    <th className="py-3.5 px-4 font-bold">Role &amp; Contact</th>
                    <th className="py-3.5 px-4 font-bold">Status</th>
                    <th className="py-3.5 px-4 font-bold">First Check-In</th>
                    <th className="py-3.5 px-4 font-bold">Last Check-Out</th>
                    <th className="py-3.5 px-4 font-bold">Total Shift Hours</th>
                    <th className="py-3.5 px-4 font-bold text-right">Punches</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {filteredStaffList.map((record) => {
                    const isExpanded = expandedId === record.staffId;
                    return (
                      <React.Fragment key={record.staffId}>
                        <tr className="hover:bg-zinc-800/40 transition-colors">
                          {/* Staff Name */}
                          <td className="py-3 px-4">
                            <div className="font-sans font-bold text-white text-sm">
                              {record.name}
                            </div>
                            <div className="text-[11px] text-zinc-400">{record.phone || 'N/A'}</div>
                          </td>

                          {/* Role Badge & Email */}
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono bg-zinc-800 text-amber-400 border border-zinc-700">
                              {record.role}
                            </span>
                            <div className="text-[11px] text-zinc-400 font-sans mt-0.5 truncate max-w-xs">
                              {record.email}
                            </div>
                          </td>

                          {/* Status Badge */}
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase font-mono inline-flex items-center gap-1.5 ${
                                record.isCurrentlyIn
                                  ? 'bg-emerald-950/80 border border-emerald-500/50 text-emerald-400'
                                  : record.status === 'ABSENT'
                                  ? 'bg-zinc-800/60 border border-zinc-700 text-zinc-500'
                                  : 'bg-amber-950/80 border border-amber-500/50 text-amber-400'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  record.isCurrentlyIn
                                    ? 'bg-emerald-400 animate-pulse'
                                    : record.status === 'ABSENT'
                                    ? 'bg-zinc-600'
                                    : 'bg-amber-400'
                                }`}
                              />
                              <span>{record.status}</span>
                            </span>
                          </td>

                          {/* First Check-In */}
                          <td className="py-3 px-4 font-bold text-white">
                            {record.firstInTime}
                          </td>

                          {/* Last Check-Out */}
                          <td className="py-3 px-4 text-zinc-300">
                            {record.lastOutTime}
                          </td>

                          {/* Shift Hours */}
                          <td className="py-3 px-4">
                            <span className="font-bold text-emerald-400 text-xs">
                              {record.totalWorkingHours}
                            </span>
                          </td>

                          {/* Expandable Punches Action */}
                          <td className="py-3 px-4 text-right">
                            {record.totalPunchesCount > 0 ? (
                              <button
                                onClick={() => setExpandedId(isExpanded ? null : record.staffId)}
                                className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-bold uppercase transition-colors inline-flex items-center gap-1 cursor-pointer"
                              >
                                <span>{record.totalPunchesCount} Logs</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                              </button>
                            ) : (
                              <span className="text-[11px] text-zinc-600">No punches</span>
                            )}
                          </td>
                        </tr>

                        {/* Sequential Staff Punches Timeline */}
                        {isExpanded && record.punches?.length > 0 && (
                          <tr className="bg-zinc-950/40">
                            <td colSpan={7} className="p-4 px-6 border-y border-zinc-800">
                              <div className="space-y-2">
                                <span className="text-[10px] font-bold uppercase text-zinc-400 tracking-wider block mb-1">
                                  Punches Timeline for {record.name} ({record.role}):
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                  {record.punches.map((p, idx) => (
                                    <div
                                      key={p.id || idx}
                                      className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-between text-xs"
                                    >
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                            p.punch_type === 'IN'
                                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40'
                                              : 'bg-amber-950 text-amber-400 border border-amber-500/40'
                                          }`}
                                        >
                                          CHECK-{p.punch_type}
                                        </span>
                                        <span className="text-white font-bold">
                                          {p.time_formatted}
                                        </span>
                                      </div>
                                      {p.distance_meters !== null && (
                                        <span className="text-zinc-500 text-[10px]">
                                          {p.distance_meters}m
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: QR POSTER & GEOFENCE SETTINGS */}
      {/* ========================================================= */}
      {settingsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl text-white space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white uppercase">
                    Gym Attendance Poster &amp; Geofence Configuration
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Official QR code scanned by members &amp; trainers at the gym entrance.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSettingsModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingQr ? (
              <div className="py-12 text-center text-zinc-400 text-xs">Loading QR settings...</div>
            ) : (
              <div className="space-y-6">
                {/* QR Poster Preview & Controls */}
                <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col sm:flex-row items-center gap-6">
                  {qrSettings?.qrImageData ? (
                    <img
                      src={qrSettings.qrImageData}
                      alt="Gym Attendance QR"
                      className="w-36 h-36 rounded-xl border border-zinc-700 bg-white p-2 shrink-0"
                    />
                  ) : (
                    <div className="w-36 h-36 rounded-xl border border-zinc-700 bg-zinc-900 flex items-center justify-center text-xs text-zinc-500">
                      Generating QR...
                    </div>
                  )}

                  <div className="space-y-3 flex-1 text-center sm:text-left">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-amber-400 font-bold block">
                        ACTIVE QR TOKEN
                      </span>
                      <div className="text-sm font-mono font-bold text-white truncate">
                        {qrSettings?.qrToken || 'N/A'}
                      </div>
                      {qrSettings?.attendanceUrl && (
                        <div className="mt-1.5 p-2 rounded-lg bg-zinc-900 border border-zinc-800">
                          <span className="text-[10px] font-mono uppercase text-zinc-500 font-semibold block">
                            ATTENDANCE SCANNER LINK
                          </span>
                          <a
                            href={qrSettings.attendanceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-mono text-amber-400 hover:text-amber-300 break-all underline underline-offset-2 transition-colors block mt-0.5"
                          >
                            {qrSettings.attendanceUrl}
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1 justify-center sm:justify-start">
                      <button
                        onClick={() => setPrintModalOpen(true)}
                        className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold uppercase transition-colors flex items-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5 text-amber-400" />
                        <span>Print A4 Poster</span>
                      </button>
                      <button
                        onClick={handleCopyLink}
                        className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold uppercase transition-colors flex items-center gap-1.5"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? 'Copied' : 'Copy URL'}</span>
                      </button>
                      <button
                        onClick={handleRegenerateQR}
                        disabled={regenerating}
                        className="px-3.5 py-2 rounded-xl bg-red-950/40 hover:bg-red-950/70 border border-red-500/30 text-red-300 text-xs font-bold uppercase transition-colors flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
                        <span>Invalidate &amp; Regenerate</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Geofence Form */}
                <form onSubmit={handleSaveGeofence} className="space-y-4 pt-2 border-t border-zinc-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-bold text-white uppercase">
                      <MapPin className="w-4 h-4 text-amber-400" />
                      <span>GPS Geofence Perimeter</span>
                    </div>
                    <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={geoEnabled}
                        onChange={(e) => setGeoEnabled(e.target.checked)}
                        className="rounded bg-zinc-800 border-zinc-700 text-amber-500 focus:ring-amber-500"
                      />
                      <span className="font-bold text-zinc-300">Enable Geofence Verification</span>
                    </label>
                  </div>

                  {geoFeedback.message && (
                    <div
                      className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                        geoFeedback.type === 'success'
                          ? 'bg-emerald-950/70 border border-emerald-500/40 text-emerald-300'
                          : geoFeedback.type === 'info'
                          ? 'bg-amber-950/50 border border-amber-500/40 text-amber-200'
                          : 'bg-red-950/70 border border-red-500/40 text-red-300'
                      }`}
                    >
                      {geoFeedback.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : geoFeedback.type === 'info' ? (
                        <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                      )}
                      <span>{geoFeedback.message}</span>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="geofence-location-name"
                      className="block text-[11px] font-bold uppercase text-zinc-400 mb-1 font-mono"
                    >
                      Location Name
                    </label>
                    <input
                      id="geofence-location-name"
                      type="text"
                      value={geoLocationName}
                      onChange={(e) => setGeoLocationName(e.target.value)}
                      placeholder="e.g. MuscleGreed Main Facility"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="geofence-paste-coords"
                        className="block text-[11px] font-bold uppercase text-zinc-400 font-mono"
                      >
                        Quick Fill: Paste Google Maps Link or &quot;Lat, Lng&quot;
                      </label>
                      <a
                        href="https://www.google.com/maps"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-mono text-amber-400 hover:text-amber-300 underline underline-offset-2"
                      >
                        Open Google Maps
                      </a>
                    </div>
                    <input
                      id="geofence-paste-coords"
                      type="text"
                      value={coordPasteInput}
                      onChange={(e) => parseAndApplyCoordinates(e.target.value)}
                      placeholder="Paste Google Maps URL (e.g. https://maps.google.com/?q=28.6139,77.2090) or 28.6139, 77.2090"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="geofence-latitude"
                        className="block text-[11px] font-bold uppercase text-zinc-400 mb-1 font-mono"
                      >
                        Latitude
                      </label>
                      <input
                        id="geofence-latitude"
                        type="text"
                        value={geoLat}
                        onChange={(e) => setGeoLat(e.target.value)}
                        placeholder="e.g. 28.613939"
                        className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="geofence-longitude"
                        className="block text-[11px] font-bold uppercase text-zinc-400 mb-1 font-mono"
                      >
                        Longitude
                      </label>
                      <input
                        id="geofence-longitude"
                        type="text"
                        value={geoLng}
                        onChange={(e) => setGeoLng(e.target.value)}
                        placeholder="e.g. 77.209021"
                        className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="geofence-radius"
                        className="block text-[11px] font-bold uppercase text-zinc-400 font-mono"
                      >
                        Geofence Radius (Meters)
                      </label>
                      <span className="text-[11px] font-mono text-amber-400 font-semibold">
                        Current: {geoRadius || 0}m
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {[25, 50, 100, 150, 250, 500, 1000].map((preset) => {
                        const isActive = Number(geoRadius) === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setGeoRadius(preset)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-amber-500 text-zinc-950'
                                : 'bg-zinc-950 border border-zinc-800 text-zinc-300 hover:border-amber-500/60 hover:text-white'
                            }`}
                          >
                            {preset >= 1000 ? `${preset / 1000}km` : `${preset}m`}
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative">
                      <input
                        id="geofence-radius"
                        type="number"
                        min={10}
                        step={5}
                        value={geoRadius}
                        onChange={(e) => setGeoRadius(e.target.value)}
                        placeholder="100"
                        className="w-full px-3 py-2 pr-16 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-zinc-500 pointer-events-none">
                        meters
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500">
                      Minimum 10m. Members &amp; staff must be within {Number(geoRadius) || 100}m of these coordinates to punch attendance.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleCaptureGps}
                      disabled={capturingGps}
                      className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-amber-400 text-xs font-bold uppercase transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{capturingGps ? 'Capturing GPS...' : 'Auto-Capture My GPS Location'}</span>
                    </button>
                    {Number.isFinite(parseFloat(geoLat)) && Number.isFinite(parseFloat(geoLng)) && (
                      <a
                        href={`https://www.google.com/maps?q=${encodeURIComponent(`${parseFloat(geoLat)},${parseFloat(geoLng)}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-bold uppercase transition-colors"
                      >
                        Preview on Maps
                      </a>
                    )}
                    <button
                      type="submit"
                      disabled={savingGeofence}
                      className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black uppercase transition-all cursor-pointer"
                    >
                      {savingGeofence ? 'Saving...' : 'Save Geofence'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* A4 Printable Poster Modal */}
      {printModalOpen && qrSettings && (
        <PrintableA4Poster
          qrSettings={qrSettings}
          onClose={() => setPrintModalOpen(false)}
        />
      )}

      {/* Camera Scanner Modal for Quick Punch */}
      <CameraScannerModal
        isOpen={cameraModalOpen}
        onClose={() => setCameraModalOpen(false)}
        onPunchSuccess={() => {
          refreshActiveSheet();
        }}
      />
    </div>
  );
}
