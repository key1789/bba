// File: src/pages/owner/OwnerDashboard.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext, Link } from 'react-router-dom';
import { Store, TrendingUp, ChevronRight, Activity, Target, Loader2 } from 'lucide-react';

const OwnerDashboard = () => {
  const { myBranches, userProfile } = useOutletContext();
  const [loading, setLoading] = useState(true);
  
  const [stats, setStats] = useState({
    totalActual: 0,
    totalTarget: 0,
    percent: 0,
    branchCount: 0
  });

  const fetchPerformanceData = useCallback(async () => {
    setLoading(true);
    try {
      const branchIds = myBranches.map(b => b.id);
      const now = new Date();
      const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const startDate = `${monthStr}-01`;
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const endDate = `${monthStr}-${String(lastDay).padStart(2, '0')}`;

      // 1. Tarik Omzet Riil (Approved Only)
      const { data: actualData } = await supabase
        .from('daily_reports')
        .select('omzet_amount')
        .in('branch_id', branchIds)
        .eq('status', 'approved')
        .gte('report_date', startDate)
        .lte('report_date', endDate);

      // 2. Tarik Target KPI Bulan Ini
      const { data: targetData } = await supabase
        .from('kpi_targets')
        .select('target_omzet')
        .in('branch_id', branchIds)
        .eq('period_month', monthStr);

      // 3. Hitung Kalkulasi
      const actualSum = actualData?.reduce((sum, r) => sum + Number(r.omzet_amount || 0), 0) || 0;
      const targetSum = targetData?.reduce((sum, t) => sum + Number(t.target_omzet || 0), 0) || 0;
      
      const percentage = targetSum > 0 ? (actualSum / targetSum) * 100 : 0;

      setStats({
        totalActual: actualSum,
        totalTarget: targetSum,
        percent: percentage,
        branchCount: myBranches.length
      });

    } catch (err) {
      console.error("Gagal memuat dashboard:", err);
    }
    setLoading(false);
  }, [myBranches]);

  useEffect(() => {
    if (myBranches.length > 0) fetchPerformanceData();
    else setLoading(false);
  }, [myBranches, fetchPerformanceData]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 11) return "Selamat Pagi";
    if (hour < 15) return "Selamat Siang";
    if (hour < 18) return "Selamat Sore";
    return "Selamat Malam";
  };

  // Tentukan warna berdasarkan persentase
  const getStatusColor = (p) => {
    if (p >= 100) return 'text-emerald-500';
    if (p >= 75) return 'text-blue-500';
    if (p >= 50) return 'text-amber-500';
    return 'text-rose-500';
  };

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
      
      {/* GREETING DESKTOP */}
      <div className="hidden md:block mb-4">
        <h1 className="text-3xl font-black text-slate-900 italic">{getGreeting()}, {userProfile?.full_name?.split(' ')[0]}!</h1>
        <p className="text-slate-500 mt-1 font-medium">Ini adalah ringkasan performa seluruh cabang Anda bulan ini.</p>
      </div>

      {/* KARTU UTAMA: ACTUAL VS TARGET */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Omzet & Progress Bar */}
        <div className="lg:col-span-2 bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden">
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-amber-400 mb-2">
                <Target size={18} /> 
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">Akumulasi Omzet vs Target</span>
              </div>
              
              {loading ? (
                <div className="h-12 w-64 bg-slate-800 animate-pulse rounded-xl"></div>
              ) : (
                <div className="flex flex-col md:flex-row md:items-end gap-2 md:gap-4">
                  <h2 className="text-4xl md:text-5xl font-black tracking-tight">Rp {stats.totalActual.toLocaleString('id-ID')}</h2>
                  <p className="text-slate-500 font-bold mb-1.5 uppercase text-xs">
                    / Target: Rp {(stats.totalTarget / 1000000).toFixed(1)} Jt
                  </p>
                </div>
              )}
            </div>

            <div className="mt-10 space-y-3">
              <div className="flex justify-between items-end">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Pencapaian Target</span>
                <span className={`text-2xl font-black italic ${getStatusColor(stats.percent)}`}>
                  {stats.percent.toFixed(1)}%
                </span>
              </div>
              <div className="h-4 w-full bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-1000 ${stats.percent >= 100 ? 'bg-emerald-500' : 'bg-amber-500'}`} 
                  style={{ width: `${Math.min(stats.percent, 100)}%` }}
                ></div>
              </div>
            </div>
          </div>
          <TrendingUp size={200} className="absolute -right-10 -bottom-10 text-white/5 rotate-12" />
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col justify-center">
            <Store className="text-blue-500 mb-2" size={24} />
            <span className="text-3xl font-black text-slate-800">{stats.branchCount}</span>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Apotek Aktif</span>
          </div>
          <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col justify-center">
            <Activity className="text-emerald-500 mb-2" size={24} />
            <span className="text-3xl font-black text-slate-800">Sehat</span>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Status Bisnis</span>
          </div>
        </div>
      </div>

      {/* BRANCH HIGHLIGHTS */}
      <div className="space-y-4">
        <div className="flex justify-between items-center px-2">
          <h3 className="font-black text-slate-800 italic uppercase tracking-widest text-xs">Rincian Per Cabang</h3>
          <Link to="/owner/branches" className="text-[10px] font-black text-amber-600 flex items-center gap-1 uppercase tracking-widest hover:text-amber-700">
            Lihat Detail <ChevronRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="animate-spin text-slate-300" /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {myBranches.map(branch => (
              <div key={branch.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-md transition-all group">
                <div className="w-12 h-12 bg-slate-50 text-slate-400 group-hover:bg-amber-50 group-hover:text-amber-600 rounded-2xl flex items-center justify-center font-black text-xl mb-4 transition-colors">
                  {branch.name.charAt(0)}
                </div>
                <h4 className="font-black text-slate-800 text-lg italic">{branch.name}</h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{branch.address || 'Alamat belum diset'}</p>
                <div className="mt-5 pt-4 border-t border-slate-50">
                  <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[9px] font-black uppercase tracking-widest">Operasional Aktif</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

export default OwnerDashboard;