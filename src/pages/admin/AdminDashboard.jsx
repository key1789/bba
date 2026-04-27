// File: src/pages/admin/AdminDashboard.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext, Link } from 'react-router-dom';
import { 
  Users, ClipboardCheck, Star, 
  ArrowRight, AlertCircle, CheckCircle2, 
  UserPlus, Activity, ShieldCheck, Loader2
} from 'lucide-react';

const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';

const AdminDashboard = () => {
  const { userProfile, branchConfig } = useOutletContext();
  const [stats, setStats] = useState({
    pendingReports: 0,
    pendingLeave: 0,
    activeCrews: 0,
    totalCrews: 0
  });
  const [loading, setLoading] = useState(true);

  const fetchAdminStats = useCallback(async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];

      // 1. Hitung Laporan Kasir yang butuh ACC
      const { count: reportCount } = await supabase
        .from('daily_reports')
        .select('*', { count: 'exact', head: true })
        .eq('branch_id', userProfile.branch_id)
        .eq('status', 'pending');

      // 2. Hitung Izin yang butuh ACC
      const { count: leaveCount } = await supabase
        .from('leave_requests')
        .select('*, profiles!inner(branch_id)', { count: 'exact', head: true })
        .eq('profiles.branch_id', userProfile.branch_id)
        .eq('status', 'pending');

      // 3. Hitung Kru yang sudah Absen Masuk hari ini
      const { count: activeCount } = await supabase
        .from('addon_attendance')
        .select('*', { count: 'exact', head: true })
        .eq('branch_id', userProfile.branch_id)
        .eq('date', today);

      // 4. Total Kru di Cabang ini
      const { count: totalCount } = await supabase
        .from('profiles')
        .select(PROFILE_FIELDS, { count: 'exact', head: true })
        .eq('branch_id', userProfile.branch_id)
        .in('role', ['crew', 'admin_toko']);

      setStats({
        pendingReports: reportCount || 0,
        pendingLeave: leaveCount || 0,
        activeCrews: activeCount || 0,
        totalCrews: totalCount || 0
      });
    } catch (error) {
      console.error("Error stats admin:", error);
    } finally {
      setLoading(false);
    }
  }, [userProfile]);

  useEffect(() => {
    if (userProfile) fetchAdminStats();
  }, [fetchAdminStats, userProfile]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
        <p className="text-xs font-semibold uppercase tracking-widest">Memuat Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      
      {/* 1. DUAL MODE BANNER */}
      <div className="bg-indigo-600 rounded-3xl p-6 text-white shadow-lg shadow-indigo-100 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck size={18} className="text-indigo-200" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-100">Portal Admin</span>
          </div>
          <h2 className="text-xl font-bold">
            Halo, {userProfile?.full_name?.split(' ')[0]}
          </h2>
          <p className="text-indigo-100 text-xs mt-1 leading-relaxed max-w-[220px]">
            Ingin lapor omzet atau absen shift pribadimu?
          </p>
          <Link to="/crew" className="mt-5 inline-flex items-center gap-2 bg-white text-indigo-700 px-5 py-2.5 rounded-xl font-bold text-xs shadow-sm active:scale-95 transition-all">
            <UserPlus size={14} /> Masuk Mode Crew
          </Link>
        </div>
        <Users className="absolute -right-6 -bottom-6 text-white/10" size={140} />
      </div>

      {/* 2. REAL-TIME ACTIVITY GRID */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm transition-all hover:border-indigo-100">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Activity size={16} />
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Kehadiran</span>
          </div>
          <div className="flex items-end gap-1.5">
            <span className="text-3xl font-bold text-slate-900">{stats.activeCrews}</span>
            <span className="text-sm font-semibold text-slate-400 mb-1">/ {stats.totalCrews}</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-2 font-medium">Kru bertugas hari ini</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm transition-all hover:border-amber-100">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <Star size={16} />
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Feedback</span>
          </div>
          <div className="text-xl font-bold text-slate-900 mb-1">Pelanggan</div>
          <Link to="/admin/reviews" className="text-[10px] text-indigo-600 font-bold flex items-center gap-1 hover:gap-2 transition-all">
            Input Ulasan <ArrowRight size={12} />
          </Link>
        </div>
      </div>

      {/* 3. TASK LIST (ACTION NEEDED) */}
      <div className="space-y-4">
        <div className="flex items-center gap-3 px-1">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Tugas Menunggu</h3>
          <div className="h-[1px] flex-1 bg-slate-200"></div>
        </div>

        <div className="space-y-3">
          {/* Link: Verifikasi Kasir */}
          <Link 
            to="/admin/verify" 
            className={`flex items-center justify-between p-5 rounded-3xl border transition-all ${stats.pendingReports > 0 ? 'bg-white border-rose-200 shadow-md shadow-rose-50' : 'bg-slate-50 border-slate-200 grayscale opacity-70'}`}
          >
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-2xl ${stats.pendingReports > 0 ? 'bg-rose-100 text-rose-600' : 'bg-slate-200 text-slate-400'}`}>
                <ClipboardCheck size={24} />
              </div>
              <div>
                <p className="font-bold text-slate-800 text-sm">Verifikasi Kasir</p>
                <p className="text-xs font-medium text-slate-500">{stats.pendingReports} laporan butuh ACC</p>
              </div>
            </div>
            {stats.pendingReports > 0 ? (
              <div className="w-8 h-8 bg-rose-500 text-white rounded-xl flex items-center justify-center text-xs font-bold shadow-lg shadow-rose-200">
                {stats.pendingReports}
              </div>
            ) : (
              <CheckCircle2 className="text-emerald-500" size={24} />
            )}
          </Link>

          {/* Link: Approval Izin (Muncul Jika Add-on Aktif) */}
          {branchConfig?.addon_absensi && (
            <Link 
              to="/admin/shift" 
              className={`w-full flex items-center justify-between p-5 rounded-3xl border transition-all ${stats.pendingLeave > 0 ? 'bg-white border-amber-200 shadow-md shadow-amber-50' : 'bg-slate-50 border-slate-200 grayscale opacity-70'}`}
            >
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-2xl ${stats.pendingLeave > 0 ? 'bg-amber-100 text-amber-600' : 'bg-slate-200 text-slate-400'}`}>
                  <AlertCircle size={24} />
                </div>
                <div>
                  <p className="font-bold text-slate-800 text-sm">Approval Izin</p>
                  <p className="text-xs font-medium text-slate-500">{stats.pendingLeave} kru mengajukan izin</p>
                </div>
              </div>
              {stats.pendingLeave > 0 ? (
                <div className="w-8 h-8 bg-amber-500 text-white rounded-xl flex items-center justify-center text-xs font-bold shadow-lg shadow-amber-200">
                  {stats.pendingLeave}
                </div>
              ) : (
                <CheckCircle2 className="text-emerald-500" size={24} />
              )}
            </Link>
          )}
        </div>
      </div>

      {/* FOOTER INFO */}
      <div className="p-6 bg-slate-50 rounded-3xl border border-slate-200 mt-4 text-center">
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
          Powered by BBA Terminal v2.0
        </p>
      </div>

    </div>
  );
};

export default AdminDashboard;