'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import CameraScannerModal from '@/components/attendance/CameraScannerModal';
import {
  Users,
  Activity,
  IndianRupee,
  UserCheck,
  TrendingUp,
  Sparkles,
  Calendar,
  CheckCircle2,
  Clock,
  Camera,
  RefreshCw,
  ArrowRight,
  Shield,
  CreditCard,
  QrCode,
  UserCog,
  AlertCircle,
} from 'lucide-react';

const ICON_MAP = {
  members: Users,
  subscriptions: Activity,
  revenue: IndianRupee,
  checkins: UserCheck,
  my_status: Shield,
  my_hours: Clock,
  my_days: Calendar,
  my_punches: QrCode,
};

const COLOR_MAP = {
  members: 'from-blue-500/20 to-blue-600/10 text-blue-400 border-blue-500/30 group-hover:border-blue-400/60',
  subscriptions: 'from-amber-500/20 to-amber-600/10 text-amber-400 border-amber-500/30 group-hover:border-amber-400/60',
  revenue: 'from-emerald-500/20 to-emerald-600/10 text-emerald-400 border-emerald-500/30 group-hover:border-emerald-400/60',
  checkins: 'from-purple-500/20 to-purple-600/10 text-purple-400 border-purple-500/30 group-hover:border-purple-400/60',
  my_status: 'from-emerald-500/20 to-emerald-600/10 text-emerald-400 border-emerald-500/30 group-hover:border-emerald-400/60',
  my_hours: 'from-amber-500/20 to-amber-600/10 text-amber-400 border-amber-500/30 group-hover:border-amber-400/60',
  my_days: 'from-blue-500/20 to-blue-600/10 text-blue-400 border-blue-500/30 group-hover:border-blue-400/60',
  my_punches: 'from-purple-500/20 to-purple-600/10 text-purple-400 border-purple-500/30 group-hover:border-purple-400/60',
};

export default function DashboardPage() {
  const { admin } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState('');

  const [myAttendance, setMyAttendance] = useState(null);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [currentDateStr, setCurrentDateStr] = useState('');

  const role = (admin?.role || '').toLowerCase();
  const isTrainer = role === 'trainer';

  const fetchDashboardStats = useCallback(async () => {
    setLoadingStats(true);
    setStatsError('');
    try {
      const res = await api.get('/admin/dashboard/stats');
      if (res.data?.success) {
        setDashboardData(res.data.data);
      } else {
        setStatsError(res.data?.message || 'Failed to load dashboard metrics.');
      }
    } catch (err) {
      console.warn('Could not fetch dashboard metrics:', err);
      setStatsError(err.response?.data?.message || 'Failed to connect to gym metrics API.');
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const fetchMyAttendance = useCallback(async () => {
    try {
      const res = await api.get('/attendance/my-status');
      if (res.data?.success) {
        setMyAttendance(res.data.data);
      }
    } catch (e) {
      console.warn('Could not fetch personal attendance:', e);
    }
  }, []);

  useEffect(() => {
    setCurrentDateStr(
      new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    );
  }, []);

  useEffect(() => {
    if (admin) {
      fetchDashboardStats();
      fetchMyAttendance();
    }
  }, [admin, fetchDashboardStats, fetchMyAttendance]);

  const fallbackTrainerStats = [
    {
      id: 'my_status',
      name: 'My Shift Status',
      value: '...',
      change: 'Checking today...',
      trend: 'up',
      href: '/dashboard/attendance',
    },
    {
      id: 'my_hours',
      name: 'Hours Worked Today',
      value: '...',
      change: 'Calculating hours...',
      trend: 'up',
      href: '/dashboard/attendance',
    },
    {
      id: 'my_days',
      name: 'Days Present (Month)',
      value: '...',
      change: 'Loading attendance...',
      trend: 'up',
      href: '/dashboard/attendance',
    },
    {
      id: 'my_punches',
      name: 'My Punches (Month)',
      value: '...',
      change: 'Loading punches...',
      trend: 'up',
      href: '/dashboard/attendance',
    },
  ];

  const fallbackAdminStats = [
    {
      id: 'members',
      name: 'Total Members',
      value: '...',
      change: 'Loading members...',
      trend: 'up',
      href: '/dashboard/members',
    },
    {
      id: 'subscriptions',
      name: 'Active Subscriptions',
      value: '...',
      change: 'Loading subscriptions...',
      trend: 'up',
      href: '/dashboard/subscriptions',
    },
    {
      id: 'revenue',
      name: 'Monthly Revenue',
      value: '...',
      change: 'Calculating revenue...',
      trend: 'up',
      href: '/dashboard/subscriptions',
    },
    {
      id: 'checkins',
      name: "Today's Check-ins",
      value: '...',
      change: 'Auditing check-ins...',
      trend: 'up',
      href: '/dashboard/attendance',
    },
  ];

  const rawStats = dashboardData?.stats || (isTrainer ? fallbackTrainerStats : fallbackAdminStats);
  const statsList = isTrainer
    ? rawStats.filter((s) => ['my_status', 'my_hours', 'my_days', 'my_punches'].includes(s.id))
    : rawStats;

  const rawActivity = dashboardData?.recentActivity || [];
  const recentActivityList = isTrainer
    ? rawActivity.filter((a) => a.type === 'staff_attendance')
    : rawActivity;

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>MuscleGreed Operations</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Welcome back, {admin?.name || 'Admin'}
            </h1>
            <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase font-mono bg-amber-500/10 text-amber-400 border border-amber-500/30">
              {admin?.role || 'staff'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            {isTrainer
              ? 'Your personal shift status, attendance punches, and working hours.'
              : 'Real-time live gym metrics, member passes, check-in audit, and personal attendance.'}
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto flex-wrap">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-400">
            <Calendar className="w-3.5 h-3.5 text-zinc-500" />
            <span>{currentDateStr || 'Today'}</span>
          </div>
          <button
            onClick={() => {
              fetchDashboardStats();
              fetchMyAttendance();
            }}
            disabled={loadingStats}
            title="Refresh Metrics"
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingStats ? 'animate-spin text-amber-400' : ''}`} />
          </button>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-950/40 border border-emerald-800/40 text-xs text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-medium">System Live</span>
          </div>
        </div>
      </div>

      {/* Staff Attendance Status Banner */}
      <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl relative overflow-hidden">
        <div className="flex items-center gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold ${
              myAttendance?.isCurrentlyIn
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
            }`}
          >
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                YOUR STATUS TODAY:
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase ${
                  myAttendance?.isCurrentlyIn
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {myAttendance?.status || 'NOT PUNCHED'}
              </span>
            </div>
            <p className="text-xs text-zinc-400 font-mono mt-0.5">
              Accumulated Work Hours Today:{' '}
              <strong className="text-amber-400">{myAttendance?.totalWorkingHoursToday || '0 hrs 0 mins'}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            onClick={() => setCameraModalOpen(true)}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>Clock In / Out (Camera)</span>
          </button>
          <Link
            href="/dashboard/attendance"
            className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold uppercase transition-colors border border-zinc-700 flex items-center gap-1.5"
          >
            <QrCode className="w-3.5 h-3.5 text-amber-400" />
            <span>Attendance Sheet</span>
          </Link>
        </div>
      </div>

      {statsError && (
        <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{statsError}</span>
          </div>
          <button
            onClick={fetchDashboardStats}
            className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold uppercase"
          >
            Retry
          </button>
        </div>
      )}

      {/* Connected Stats Grid (Clickable Cards with Links) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {statsList.map((stat) => {
          const Icon = ICON_MAP[stat.id] || Users;
          const colorClasses = COLOR_MAP[stat.id] || COLOR_MAP.members;

          return (
            <Link
              key={stat.id || stat.name}
              href={stat.href || '/dashboard'}
              className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-5 hover:border-zinc-700/80 transition-all hover:shadow-xl hover:shadow-black/60 group block relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-medium text-zinc-400 group-hover:text-zinc-200 transition-colors">
                  {stat.name}
                </span>
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center bg-gradient-to-br ${colorClasses} group-hover:scale-110 transition-transform`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-mono">
                  {loadingStats && !dashboardData ? (
                    <span className="inline-block w-16 h-7 bg-zinc-800/80 rounded animate-pulse" />
                  ) : (
                    stat.value
                  )}
                </h3>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-medium">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{stat.change}</span>
                  </div>
                  <div className="text-zinc-500 group-hover:text-amber-400 transition-colors flex items-center text-[10px] font-bold uppercase gap-0.5">
                    <span>View</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Main Content Sections: Activity & Quick Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real Live Gym Activity Table */}
        <div className="lg:col-span-2 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-white">
                {isTrainer ? 'My Recent Punches' : 'Live Gym Activity'}
              </h2>
              <p className="text-xs text-zinc-400">
                {isTrainer
                  ? 'Your personal clock-in and clock-out history'
                  : 'Recent check-ins and membership transactions'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                <span>Live Feed</span>
              </span>
            </div>
          </div>

          {loadingStats && !dashboardData ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-zinc-500 font-mono">
                {isTrainer ? 'Fetching latest attendance logs...' : 'Fetching latest gym transactions...'}
              </p>
            </div>
          ) : recentActivityList.length === 0 ? (
            <div className="py-12 text-center text-zinc-500 text-xs font-mono space-y-2">
              <Clock className="w-8 h-8 mx-auto text-zinc-600" />
              <p>
                {isTrainer
                  ? 'You have not recorded any attendance punches yet.'
                  : 'No recent member check-ins or orders recorded yet.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80">
              {recentActivityList.map((activity) => (
                <div key={activity.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center text-xs font-semibold shrink-0 ${
                        activity.type === 'subscription'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          : activity.type === 'staff_attendance'
                          ? 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                          : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                      }`}
                    >
                      {activity.type === 'subscription' ? (
                        <CreditCard className="w-4 h-4" />
                      ) : activity.type === 'staff_attendance' ? (
                        <UserCog className="w-4 h-4" />
                      ) : (
                        <Users className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{activity.member}</p>
                      <p className="text-xs text-zinc-400 truncate">{activity.action}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 text-right">
                    <div className="hidden sm:flex items-center gap-1 text-[11px] text-zinc-500 font-mono">
                      <Clock className="w-3 h-3" />
                      <span>{activity.time}</span>
                    </div>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-md flex items-center gap-1 ${
                        activity.status === 'Completed' || activity.status === 'Approved'
                          ? 'text-emerald-400 bg-emerald-950/40 border border-emerald-800/40'
                          : activity.status === 'Active'
                          ? 'text-blue-400 bg-blue-950/40 border border-blue-800/40'
                          : 'text-amber-400 bg-amber-950/40 border border-amber-800/40'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{activity.status}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 mt-3 border-t border-zinc-800 flex items-center justify-between text-xs">
            {!isTrainer ? (
              <>
                <Link
                  href="/dashboard/subscriptions"
                  className="text-amber-400 hover:text-amber-300 font-bold uppercase transition-colors flex items-center gap-1"
                >
                  <span>Review Subscription Orders</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
                <Link
                  href="/dashboard/attendance"
                  className="text-zinc-400 hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>View Full Attendance Sheet</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </>
            ) : (
              <>
                <button
                  onClick={() => setCameraModalOpen(true)}
                  className="text-amber-400 hover:text-amber-300 font-bold uppercase transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Clock Shift IN / OUT</span>
                </button>
                <Link
                  href="/dashboard/attendance"
                  className="text-amber-400 hover:text-amber-300 font-bold uppercase transition-colors flex items-center gap-1"
                >
                  <span>View Full Attendance Sheet</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Quick System & Security Info */}
        <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-white mb-1">Session Security</h2>
            <p className="text-xs text-zinc-400 mb-5">Current authentication and session status</p>

            <div className="space-y-3.5">
              <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800 text-xs space-y-1.5 font-mono">
                <div className="flex justify-between text-zinc-400">
                  <span>Logged in as</span>
                  <span className="font-semibold text-white truncate max-w-[150px]">{admin?.email}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Role Access</span>
                  <span className="font-semibold uppercase tracking-wider text-amber-400">
                    {admin?.role}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Token Strategy</span>
                  <span className="text-emerald-400 font-medium">JWT In-Memory + Rotation</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800 text-xs space-y-2">
                <div className="flex items-center gap-2 text-zinc-300 font-semibold mb-1">
                  <Shield className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Gym Facility Protection</span>
                </div>
                <p className="text-zinc-400 leading-relaxed text-[11px]">
                  All member &amp; staff punches enforce GPS geofence validation and dynamic QR rotation.
                </p>
              </div>

              {dashboardData?.summary && (
                <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800 text-xs space-y-2">
                  <span className="text-[10px] uppercase font-bold text-zinc-500 font-mono block">
                    {isTrainer ? 'My Monthly Summary' : 'Fast Pass Overview'}
                  </span>
                  {isTrainer ? (
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                      <div className="bg-zinc-900 p-2 rounded-lg border border-zinc-800/80">
                        <span className="text-zinc-500 block text-[10px]">Days Present</span>
                        <strong className="text-emerald-400 text-sm">
                          {dashboardData.summary.daysPresentThisMonth ?? 0}
                        </strong>
                      </div>
                      <div className="bg-zinc-900 p-2 rounded-lg border border-zinc-800/80">
                        <span className="text-zinc-500 block text-[10px]">Month Punches</span>
                        <strong className="text-amber-400 text-sm">
                          {dashboardData.summary.punchesThisMonth ?? 0}
                        </strong>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                      <div className="bg-zinc-900 p-2 rounded-lg border border-zinc-800/80">
                        <span className="text-zinc-500 block text-[10px]">Active Passes</span>
                        <strong className="text-emerald-400 text-sm">
                          {dashboardData.summary.activeSubscriptions}
                        </strong>
                      </div>
                      <div className="bg-zinc-900 p-2 rounded-lg border border-zinc-800/80">
                        <span className="text-zinc-500 block text-[10px]">Pending Review</span>
                        <strong className="text-amber-400 text-sm">
                          {dashboardData.summary.pendingSubscriptions}
                        </strong>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-800 text-center">
            <span className="text-[11px] text-zinc-500 font-mono">
              MuscleGreed Gym Operations v1.0.0
            </span>
          </div>
        </div>
      </div>

      <CameraScannerModal
        isOpen={cameraModalOpen}
        onClose={() => setCameraModalOpen(false)}
        onPunchSuccess={() => {
          fetchMyAttendance();
          fetchDashboardStats();
        }}
      />
    </div>
  );
}
