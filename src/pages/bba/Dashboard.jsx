// File: src/pages/bba/Dashboard.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import { 
  Store, Users, Building2, TrendingUp, 
  CheckCircle2, Clock, Trophy, ArrowUpRight, 
  AlertCircle, LayoutDashboard, Calendar
} from 'lucide-react';
import { Link } from 'react-router-dom';

const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';

const Dashboard = () => {
  const [stats, setStats] = useState({
    activeBranches: 0,
    totalCrew: 0,
    branchesPublished: 0,
    totalBranches: 0
  });

  const [alerts, setAlerts] = useState([]);
  const [topPerformers, setTopPerformers] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    const month = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    
    try {
      // 1. Ambil Stats Dasar
      const { data: allBranches } = await supabase.from('branches').select('id, name, is_active');
      const { count: crewCount } = await supabase.from('profiles').select(PROFILE_FIELDS, { count: 'exact', head: true }).in('role', ['crew', 'admin_toko']);
      
      // 2. Ambil Appraisal (Hitung Branch Unik yang sudah Published)
      const { data: appraisals } = await supabase.from('monthly_appraisals').select('branch_id, is_published').eq('period_month', month);
      const publishedBranchIds = [...new Set(appraisals?.filter(a => a.is_published).map(a => a.branch_id))];

      // 3. Ambil Data Alerts (Laporan Pending & Jadwal Kosong)
      const { data: pendingReports } = await supabase.from('daily_reports').select('branch_id').eq('status', 'pending');
      const { data: schedules } = await supabase.from('employee_schedules').select('branch_id').gte('date', `${month}-01`);
      
      const branchesWithPending = [...new Set(pendingReports?.map(r => r.branch_id))];
      const branchesWithSchedules = [...new Set(schedules?.map(s => s.branch_id))];

      const newAlerts = [];
      if (branchesWithPending.length > 0) newAlerts.push({ type: 'danger', msg: `${branchesWithPending.length} Cabang punya laporan pending.` });
      
      const noScheduleCount = allBranches?.filter(b => b.is_active && !branchesWithSchedules.includes(b.id)).length;
      if (noScheduleCount > 0) newAlerts.push({ type: 'warning', msg: `${noScheduleCount} Cabang belum buat jadwal.` });

      // 4. Ambil Top Performers (Leaderboard Mini)
      const { data: topData } = await supabase
        .from('monthly_appraisals')
        .select('crew_id, auto_bonus_accountability, bba_adjustment, profiles(full_name)')
        .eq('period_month', month)
        .eq('is_published', true);

      const sortedTop = topData?.map(t => ({
        name: t.profiles?.full_name || 'Kru',
        total: Number(t.auto_bonus_accountability || 0) + Number(t.bba_adjustment || 0)
      })).sort((a, b) => b.total - a.total).slice(0, 3);

      setStats({
        activeBranches: allBranches?.filter(b => b.is_active).length || 0,
        totalBranches: allBranches?.length || 0,
        totalCrew: crewCount || 0,
        branchesPublished: publishedBranchIds.length
      });
      setAlerts(newAlerts);
      setTopPerformers(sortedTop || []);

    } catch (error) {
      console.error("Gagal muat dashboard:", error);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10">
      
      {/* --- HERO SECTION --- */}
      <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white shadow-2xl relative overflow-hidden">
        <div className="relative z-10">
          <span className="bg-emerald-500/20 text-emerald-400 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-emerald-500/30">
            BBA Command Center
          </span>
          <h1 className="text-4xl font-black mt-4 italic">Monitor, Evaluate, Reward.</h1>
          <p className="text-slate-400 mt-2 text-lg max-w-xl font-medium">
            Hari ini ada <span className="text-white font-bold">{stats.activeBranches} apotek</span> beroperasi. Pantau terus kedisiplinan kru dan admin toko.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/bba/appraisal" className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-8 py-3.5 rounded-2xl font-black transition-all flex items-center gap-2 shadow-xl shadow-emerald-500/20 active:scale-95">
              Proses Appraisal <ArrowUpRight size={20} />
            </Link>
          </div>
        </div>
        <div className="absolute top-[-20%] right-[-5%] w-96 h-96 bg-emerald-500/10 rounded-full blur-[100px]"></div>
      </div>

      {/* --- STATS GRID --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Apotek Aktif" value={stats.activeBranches} icon={<Store />} color="blue" />
        <StatCard title="Total Kru" value={stats.totalCrew} icon={<Users />} color="emerald" />
        <StatCard title="Cabang Published" value={`${stats.branchesPublished}/${stats.totalBranches}`} icon={<CheckCircle2 />} color="purple" />
        <StatCard title="Alert Aktif" value={alerts.length} icon={<AlertCircle />} color="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* --- LEFT: ALERTS & PROGRESS --- */}
        <div className="lg:col-span-2 space-y-6">
          {/* Progress Bar */}
          <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100">
            <h2 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
              <Calendar size={20} className="text-emerald-500" /> Progress Appraisal Bulan Ini
            </h2>
            <div className="space-y-4">
              <div className="flex justify-between text-sm font-black text-slate-500 uppercase">
                <span>Penyelesaian Cabang</span>
                <span>{stats.branchesPublished} / {stats.totalBranches} Apotek</span>
              </div>
              <div className="h-5 w-full bg-slate-100 rounded-full overflow-hidden p-1">
                <div 
                  className="h-full bg-emerald-500 rounded-full transition-all duration-1000 shadow-sm" 
                  style={{ width: `${(stats.branchesPublished / stats.totalBranches) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Attention Needed */}
          <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100">
            <h2 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
              <AlertCircle size={20} /> Attention Needed
            </h2>
            <div className="space-y-3">
              {alerts.length === 0 ? (
                <div className="flex items-center gap-3 p-4 bg-emerald-50 text-emerald-700 rounded-2xl font-bold border border-emerald-100">
                  <CheckCircle2 size={18} /> Operasional aman, tidak ada kendala darurat.
                </div>
              ) : alerts.map((alert, i) => (
                <div key={i} className={`flex items-center gap-3 p-4 rounded-2xl font-bold border ${alert.type === 'danger' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                  <AlertCircle size={18} /> {alert.msg}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* --- RIGHT: TOP PERFORMER --- */}
        <div className="bg-slate-900 rounded-[2.5rem] p-8 shadow-xl text-white flex flex-col">
          <h2 className="text-xl font-black mb-8 flex items-center gap-2">
            <Trophy size={20} className="text-amber-500" /> Top Performer
          </h2>
          <div className="space-y-6 flex-1">
            {topPerformers.length === 0 ? (
              <p className="text-slate-500 italic text-sm text-center py-10">Belum ada data published.</p>
            ) : topPerformers.map((tp, i) => (
              <div key={i} className="flex items-center gap-4 group">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl border-2 ${i === 0 ? 'border-amber-500 bg-amber-500/10 text-amber-500' : 'border-slate-700 text-slate-500'}`}>
                  {i + 1}
                </div>
                <div className="flex-1">
                  <p className="font-bold text-slate-200 group-hover:text-white transition-colors">{tp.name}</p>
                  <p className="text-xs font-black text-emerald-400 uppercase tracking-widest">Rp {tp.total.toLocaleString('id-ID')}</p>
                </div>
              </div>
            ))}
          </div>
          <Link to="/bba/billing" className="mt-8 w-full py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all border border-white/10 active:scale-95">
            Lihat Leaderboard Lengkap <Trophy size={16} />
          </Link>
        </div>

      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, color }) => {
  const colors = {
    rose: 'bg-rose-100 text-rose-600 border-rose-200',
    blue: 'bg-blue-100 text-blue-600 border-blue-200',
    emerald: 'bg-emerald-100 text-emerald-600 border-emerald-200',
    purple: 'bg-purple-100 text-purple-600 border-purple-200',
  };
  return (
    <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border mb-4 ${colors[color]}`}>
        {icon}
      </div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</p>
      <p className="text-3xl font-black text-slate-900 mt-1">{value}</p>
    </div>
  );
};

export default Dashboard;