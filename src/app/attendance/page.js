'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import {
  Dumbbell,
  ShieldCheck,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  LogIn as LogInIcon,
  LogOut as LogOutIcon,
  Camera,
  ArrowRight,
  User,
  Sparkles,
  RefreshCw,
  Building2,
} from 'lucide-react';
import Link from 'next/link';
import CameraScannerModal from '@/components/attendance/CameraScannerModal';

const MEMBER_SESSION_KEY = 'mg_att_member_session';

function AttendancePunchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tokenParam = searchParams.get('token');

  const { admin, loading: authLoading, refreshAccessToken } = useAuth();
  const [memberSession, setMemberSession] = useState(null);
  const [memberLoaded, setMemberLoaded] = useState(false);
  const autoPunchedTokenRef = useRef('');

  // Login form for unauthenticated users (either staff email/phone or member phone/ID)
  const [loginType, setLoginType] = useState('staff'); // 'staff' | 'member'
  const [identifier, setIdentifier] = useState(''); // email, phone, or MG-XXXXX
  const [password, setPassword] = useState('');

  // Punch process state
  const [punching, setPunching] = useState(false);
  const [geoStatus, setGeoStatus] = useState('');
  const [punchResult, setPunchResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Camera scanner modal
  const [scannerOpen, setScannerOpen] = useState(false);

  // Load persisted member attendance session if any
  useEffect(() => {
    try {
      const saved = localStorage.getItem(MEMBER_SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.token && parsed?.user) {
          setMemberSession(parsed);
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setMemberLoaded(true);
    }
  }, []);

  // Auto-attempt punch if token is present and staff or member is already signed in on this device
  useEffect(() => {
    if (
      !authLoading &&
      memberLoaded &&
      (admin || memberSession?.token) &&
      tokenParam &&
      autoPunchedTokenRef.current !== tokenParam &&
      !punchResult &&
      !punching
    ) {
      autoPunchedTokenRef.current = tokenParam;
      handlePunch(tokenParam);
    }
  }, [admin, authLoading, memberLoaded, memberSession, tokenParam]);

  const handleClearMemberSession = () => {
    setMemberSession(null);
    try {
      localStorage.removeItem(MEMBER_SESSION_KEY);
    } catch {
      // ignore
    }
  };

  const handlePunch = async (tokenToUse) => {
    const activeToken = tokenToUse || tokenParam;
    if (!activeToken) {
      setErrorMessage('No valid QR token found in link. Please scan the official gym poster or use the camera scanner.');
      return;
    }

    setPunching(true);
    setErrorMessage('');
    setGeoStatus('Requesting GPS location for geofence verification...');

    if (!navigator.geolocation) {
      setErrorMessage('Geolocation is not supported by your browser. Please allow GPS location permissions.');
      setPunching(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setGeoStatus('Location acquired. Verifying geofence and recording punch...');

        try {
          const payload = {
            token: activeToken,
            latitude,
            longitude,
          };

          const requestConfig = { _skipAuthRedirect: true };

          // If not logged in via staff session or saved member session, include inline credentials
          if (!admin && !(memberSession?.token && !identifier.trim())) {
            if (identifier.trim() && password) {
              payload.identifier = identifier.trim();
              if (loginType === 'staff') {
                payload.email = identifier.trim();
              } else {
                payload.phone = identifier.trim();
              }
              payload.password = password;
            }
          } else if (!admin && memberSession?.token) {
            requestConfig.headers = {
              Authorization: `Bearer ${memberSession.token}`,
            };
          }

          const res = await api.post('/attendance/punch', payload, requestConfig);
          if (res.data?.success) {
            const session = res.data.session;
            if (session?.type === 'staff') {
              try {
                if (session.refreshToken) {
                  localStorage.setItem('mg_admin_refresh_fallback', session.refreshToken);
                }
                if (refreshAccessToken) {
                  await refreshAccessToken();
                }
              } catch {
                // ignore background session sync failure; punch already succeeded
              }
            } else if (session?.type === 'member' && session.token) {
              const nextMemSession = { token: session.token, user: session.user };
              setMemberSession(nextMemSession);
              try {
                localStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify(nextMemSession));
              } catch {
                // ignore
              }
            }

            setPunchResult(res.data);
            setGeoStatus('');
          } else {
            setErrorMessage(res.data?.message || 'Failed to record attendance punch.');
          }
        } catch (err) {
          console.error('Punch error:', err);
          if (err.response?.data?.requiresLogin && memberSession) {
            handleClearMemberSession();
          }
          const msg =
            err.response?.data?.message ||
            err.message ||
            'Failed to record attendance punch.';
          setErrorMessage(msg);
          setGeoStatus('');
        } finally {
          setPunching(false);
        }
      },
      (geoErr) => {
        console.warn('GPS Error:', geoErr);
        setPunching(false);
        if (String(geoErr?.message || '').toLowerCase().includes('permissions policy')) {
          setErrorMessage('Geolocation is disabled by the server Permissions-Policy header or embedded browser frame. Open this page directly in a browser tab and ensure Permissions-Policy allows geolocation=(self).');
        } else if (geoErr.code === 1) {
          setErrorMessage('Location permission was denied. Please allow location access in your browser settings to verify gym presence.');
        } else if (geoErr.code === 2) {
          setErrorMessage('Could not acquire your GPS position. Please check your device location settings.');
        } else {
          setErrorMessage('GPS location request timed out. Please try again.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Navbar */}
      <header className="max-w-xl w-full mx-auto flex items-center justify-between pb-6 border-b border-zinc-800/80">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Dumbbell className="w-5 h-5" />
          </div>
          <div>
            <span className="text-sm font-black tracking-wider uppercase text-white block leading-none">
              MUSCLE<span className="text-amber-500">GREED</span>
            </span>
            <span className="text-[10px] font-mono text-zinc-500 tracking-widest uppercase">
              ATTENDANCE PORTAL
            </span>
          </div>
        </Link>

        {admin ? (
          <Link
            href="/dashboard"
            className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:text-white hover:border-zinc-700 transition-colors flex items-center gap-1.5"
          >
            <span>Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        ) : (
          <Link
            href={tokenParam ? `/login?redirect=${encodeURIComponent(`/attendance?token=${tokenParam}`)}` : '/login'}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:text-white hover:border-zinc-700 transition-colors flex items-center gap-1.5"
          >
            <span>Staff Login</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </header>

      {/* Main Punch Container */}
      <main className="max-w-xl w-full mx-auto my-auto py-8">
        {/* Success Card */}
        {punchResult ? (
          <div className="p-6 sm:p-8 rounded-3xl bg-zinc-900/90 border border-emerald-500/30 shadow-2xl space-y-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Attendance Verified</span>
              </div>
              <h2 className="text-2xl font-black text-white uppercase tracking-tight">
                Punch {punchResult.punchType} Successful!
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                {punchResult.staffName || punchResult.memberName
                  ? `${punchResult.staffName || punchResult.memberName} (${punchResult.staffRole || (punchResult.isMember ? 'Member Athlete' : 'Staff')})`
                  : 'Your attendance punch has been recorded.'}
              </p>
            </div>

            {/* Punch Details Badge */}
            <div className="grid grid-cols-2 gap-3 text-left">
              <div className="p-3.5 rounded-xl bg-zinc-950/70 border border-zinc-800/80">
                <div className="text-[10px] font-mono uppercase text-zinc-500">PUNCH TIME</div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {punchResult.punchTimeFormatted || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-950/70 border border-zinc-800/80">
                <div className="text-[10px] font-mono uppercase text-zinc-500">GEOFENCE STATUS</div>
                <div className="text-sm font-bold text-emerald-400 mt-0.5 truncate">
                  {punchResult.distanceMeters !== null && punchResult.distanceMeters !== undefined
                    ? `Inside (${punchResult.distanceMeters}m)`
                    : 'Location Verified'}
                </div>
              </div>

              {punchResult.totalWorkingHoursToday && (
                <div className="col-span-2 p-3.5 rounded-xl bg-zinc-950/70 border border-zinc-800/80 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-mono uppercase text-zinc-500">TODAY ACCUMULATED HOURS</div>
                    <div className="text-base font-black text-amber-400 mt-0.5">
                      {punchResult.totalWorkingHoursToday}
                    </div>
                  </div>
                  <Clock className="w-5 h-5 text-amber-400/80" />
                </div>
              )}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
              {(admin || punchResult.isStaff) && (
                <Link
                  href="/dashboard/attendance"
                  className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black uppercase tracking-wider transition-all text-center"
                >
                  View Attendance Dashboard
                </Link>
              )}
              <button
                onClick={() => {
                  setPunchResult(null);
                  setErrorMessage('');
                }}
                className="w-full py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold uppercase transition-all"
              >
                Punch Again
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 sm:p-8 rounded-3xl bg-zinc-900/90 border border-zinc-800 shadow-2xl space-y-6">
            {/* Header info */}
            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>GPS Verified Punch</span>
              </div>
              <h1 className="text-2xl font-black text-white uppercase tracking-tight">
                Staff &amp; Member Attendance
              </h1>
              <p className="text-xs text-zinc-400">
                Point camera at scanner poster or punch directly with verified gym geofence
              </p>
            </div>

            {/* Active Token Pill */}
            <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80 flex items-center justify-between gap-3">
              <div className="truncate">
                <span className="text-[10px] font-mono text-zinc-500 uppercase block font-semibold">
                  Scanned Security Token
                </span>
                <span className="text-xs font-mono font-bold text-amber-400 truncate block">
                  {tokenParam || 'No Token Detected'}
                </span>
              </div>
              <button
                onClick={() => setScannerOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <Camera className="w-3.5 h-3.5 text-amber-400" />
                <span>Scan QR</span>
              </button>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                <div className="flex-1 font-medium leading-relaxed">{errorMessage}</div>
              </div>
            )}

            {/* Geo status notification */}
            {geoStatus && (
              <div className="p-3.5 rounded-xl bg-blue-950/40 border border-blue-500/30 text-blue-300 text-xs flex items-center gap-2.5 animate-pulse">
                <MapPin className="w-4 h-4 shrink-0 text-blue-400" />
                <span className="font-mono">{geoStatus}</span>
              </div>
            )}

            {/* Logged in state (Staff or Remembered Member) vs Unauthenticated form */}
            {admin ? (
              <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">{admin.name || admin.email}</div>
                    <div className="text-xs text-zinc-400 font-mono uppercase">{admin.role || 'Staff Member'}</div>
                  </div>
                </div>

                <button
                  onClick={() => handlePunch(tokenParam)}
                  disabled={punching || !tokenParam}
                  className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
                >
                  {punching ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Punching Attendance...</span>
                    </>
                  ) : (
                    <>
                      <LogInIcon className="w-4 h-4" />
                      <span>Punch Attendance Now</span>
                    </>
                  )}
                </button>
              </div>
            ) : memberSession?.token ? (
              <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{memberSession.user?.name || 'Member Athlete'}</div>
                      <div className="text-xs text-zinc-400 font-mono">{memberSession.user?.phone}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearMemberSession}
                    className="text-[11px] font-mono text-zinc-400 hover:text-white underline cursor-pointer"
                  >
                    Switch Account
                  </button>
                </div>

                <button
                  onClick={() => handlePunch(tokenParam)}
                  disabled={punching || !tokenParam}
                  className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
                >
                  {punching ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Punching Attendance...</span>
                    </>
                  ) : (
                    <>
                      <LogInIcon className="w-4 h-4" />
                      <span>Punch Attendance Now</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Switch between Staff and Member */}
                <div className="flex rounded-xl bg-zinc-950 p-1 border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginType('staff');
                      setIdentifier('');
                      setPassword('');
                    }}
                    className={`flex-1 py-2 text-xs font-bold uppercase rounded-lg transition-all cursor-pointer ${
                      loginType === 'staff'
                        ? 'bg-amber-500 text-zinc-950 shadow-md font-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Staff Punch
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginType('member');
                      setIdentifier('');
                      setPassword('');
                    }}
                    className={`flex-1 py-2 text-xs font-bold uppercase rounded-lg transition-all cursor-pointer ${
                      loginType === 'member'
                        ? 'bg-amber-500 text-zinc-950 shadow-md font-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Member Punch
                  </button>
                </div>

                {/* Punch Credentials Inputs */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handlePunch(tokenParam);
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">
                      {loginType === 'staff' ? 'Staff Email or Phone' : 'Member Phone or ID (MG-...)'}
                    </label>
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={loginType === 'staff' ? 'trainer@musclegreed.com or 9876543210' : '9876543210 or MG-58291'}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-amber-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-amber-500 transition-colors"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={punching || !tokenParam}
                    className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
                  >
                    {punching ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Verifying &amp; Punching...</span>
                      </>
                    ) : (
                      <>
                        <LogInIcon className="w-4 h-4" />
                        <span>Punch Attendance With GPS</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-xl w-full mx-auto pt-6 border-t border-zinc-800/80 text-center text-xs text-zinc-500 flex flex-col sm:flex-row items-center justify-between gap-3">
        <span>&copy; {new Date().getFullYear()} MuscleGreed. Geofenced Security.</span>
        <div className="flex items-center gap-3">
          <Link href="/login" className="hover:text-amber-400 transition-colors">
            Staff Portal
          </Link>
          <span>&bull;</span>
          <a
            href="https://adminmuscle.weprixe.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-amber-400 transition-colors"
          >
            adminmuscle.weprixe.in
          </a>
        </div>
      </footer>

      {/* Camera Scanner Modal */}
      <CameraScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onPunchSuccess={(res) => {
          setPunchResult(res);
          setScannerOpen(false);
        }}
      />
    </div>
  );
}

export default function AttendancePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AttendancePunchContent />
    </Suspense>
  );
}
