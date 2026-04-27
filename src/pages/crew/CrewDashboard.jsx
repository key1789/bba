// File: src/pages/crew/CrewDashboard.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext } from 'react-router-dom';
import { Trophy, Target, TrendingUp, Package, Loader2, Info } from 'lucide-react';

const CrewDashboard = () => {
  const { userProfile } = useOutletContext();
  const [loading, setLoading] = useState(true);
  const [kpiConfig, setKpiConfig] = useState(null);
  const [stats, setStats] = useState({
    target_omzet: 0,
    current_omzet: 0,
    target_nota: 0,
    current_nota: 0,
    bonus_omzet: 0,
    bonus_produk: 0,
    total_bonus: 0
  });

  const fetchRealtimeStats = useCallback(async () => {
    setLoading(true);
    const month = new Date().toISOString().slice(0, 7); // Format YYYY-MM
    const startDate = `${month}-01`;
    const endDate = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0];

    try {
      // 1. Ambil Target KPI dari BBA
      const { data: kpi } = await supabase
        .from('kpi_targets')
        .select('*')
        .eq('branch_id', userProfile.branch_id)
        .eq('period_month', month)
        .maybeSingle();

      setKpiConfig(kpi);

      // 2. Ambil Laporan Penjualan (Hanya yang Approved)
      const { data: reports } = await supabase
        .from('daily_reports')
        .select('id, omzet_amount, nota_count')
        .eq('crew_id', userProfile.id)
        .eq('status', 'approved')
        .gte('report_date', startDate)
        .lte('report_date', endDate);

      // 3. Ambil Penjualan Produk Fokus & Aturannya
      const { data: activeProds, error: activeProdsError } = await supabase
        .from('branch_active_products')
        .select('product_id, product_bonus_value, target_type, target_value')
        .eq('branch_id', userProfile.branch_id)
        .eq('period_month', month);
      if (activeProdsError) throw activeProdsError;

      let prodBonusTotal = 0;
      if (reports?.length > 0 && activeProds?.length > 0) {
        const reportIds = reports.map(r => r.id);
        const { data: sales } = await supabase
          .from('daily_product_sales')
          .select('product_id, qty_sold')
          .in('report_id', reportIds);

        // Grouping sales per produk
        const salesByProduct = {};
        sales?.forEach(s => {
          if (!salesByProduct[s.product_id]) salesByProduct[s.product_id] = 0;
          salesByProduct[s.product_id] += s.qty_sold;
        });

        // Hitung bonus produk
        activeProds.forEach(rule => {
          const qtySold = salesByProduct[rule.product_id] || 0;
          const customBonus = Number(rule.product_bonus_value || 0);
          const targetType = rule.target_type || 'none';
          const targetValue = Number(rule.target_value || 0);

          if (targetType === 'qty') {
            if (qtySold > targetValue) {
              prodBonusTotal += ((qtySold - targetValue) * customBonus);
            }
          } else if (targetType === 'none') {
            prodBonusTotal += (qtySold * customBonus);
          }
        });
      }

      // 4. Kalkulasi Akhir KPI
      const myOmzet = reports?.reduce((sum, r) => sum + Number(r.omzet_amount || 0), 0) || 0;
      const myNota = reports?.reduce((sum, r) => sum + Number(r.nota_count || 0), 0) || 0;
      
      const tOmzet = Number(kpi?.target_omzet || 0);
      const tNota = Number(kpi?.target_nota || 0);
      const div = Number(kpi?.bonus_dividend || 1000000);
      const bUnit = Number(kpi?.bonus_per_million || 0);
      
      const isOmzetActive = kpi?.is_omzet_active ?? true;
      const isNotaActive = kpi?.is_nota_active ?? true;

      const isOmzetQualified = isOmzetActive ? myOmzet >= tOmzet : true;
      const isNotaQualified = isNotaActive ? myNota >= tNota : true;
      const isQualified = isOmzetQualified && isNotaQualified;

      const bonusOmzet = (isQualified && isOmzetActive) ? Math.floor(Math.max(0, myOmzet - tOmzet) / div) * bUnit : 0;

      setStats({
        target_omzet: tOmzet,
        current_omzet: myOmzet,
        target_nota: tNota,
        current_nota: myNota,
        bonus_omzet: bonusOmzet,
        bonus_produk: prodBonusTotal,
        total_bonus: bonusOmzet + prodBonusTotal
      });

    } catch (err) {
      console.error("Gagal hitung stats:", err);
    }
    setLoading(false);
  }, [userProfile]);

  useEffect(() => {
    if (userProfile) fetchRealtimeStats();
  }, [fetchRealtimeStats, userProfile]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-400 font-bold uppercase tracking-widest text-xs">
      <Loader2 className="animate-spin mb-2" size={32} />
      Menghitung Pencapaianmu...
    </div>
  );

  const isOmzetActive = kpiConfig?.is_omzet_active ?? true;
  const isNotaActive = kpiConfig?.is_nota_active ?? true;

  const omzetPercent = stats.target_omzet > 0 ? Math.min((stats.current_omzet / stats.target_omzet) * 100, 100) : (isOmzetActive ? 0 : 100);
  const notaPercent = stats.target_nota > 0 ? Math.min((stats.current_nota / stats.target_nota) * 100, 100) : (isNotaActive ? 0 : 100);

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      
      {/* ESTIMASI BONUS */}
      <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-emerald-400 mb-1">
            <Trophy size={16} /> 
            <span className="text-[10px] font-bold uppercase tracking-widest">Estimasi Insentif</span>
          </div>
          <h2 className="text-3xl font-black tracking-tight">Rp {stats.total_bonus.toLocaleString('id-ID')}</h2>
          <div className="mt-4 flex gap-4 border-t border-slate-700 pt-4">
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Dari Omzet</p>
              <p className="text-sm font-bold text-emerald-400">+ Rp {stats.bonus_omzet.toLocaleString('id-ID')}</p>
            </div>
            <div className="border-l border-slate-700 pl-4">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Dari Produk</p>
              <p className="text-sm font-bold text-amber-400">+ Rp {stats.bonus_produk.toLocaleString('id-ID')}</p>
            </div>
          </div>
        </div>
        <div className="absolute -right-6 -bottom-6 opacity-10">
          <Trophy size={160} />
        </div>
      </div>

      {/* PROGRESS OMZET */}
      <div className={`bg-white rounded-2xl p-5 shadow-sm border transition-colors ${!isOmzetActive ? 'border-slate-100 opacity-70' : 'border-slate-200'}`}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-slate-800 flex items-center gap-2 uppercase tracking-widest text-[10px]">
            <TrendingUp size={16} className={isOmzetActive ? "text-blue-600" : "text-slate-400"}/> 
            Pencapaian Omzet
          </h3>
          {isOmzetActive ? (
             <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md ${omzetPercent >= 100 ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
               {omzetPercent.toFixed(1)}%
             </span>
          ) : (
             <span className="text-[9px] font-bold px-2 py-1 rounded bg-slate-100 text-slate-500 uppercase">Non-Aktif</span>
          )}
        </div>
        
        {isOmzetActive ? (
          <>
            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden mb-3">
              <div className="h-full bg-blue-500 rounded-full transition-all duration-1000" style={{ width: `${omzetPercent}%` }}></div>
            </div>
            <div className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Rp {stats.current_omzet.toLocaleString('id-ID')}</span>
              <span>Target: Rp {(stats.target_omzet / 1000000).toFixed(1)} Jt</span>
            </div>
          </>
        ) : (
          <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
            <Info size={14}/> Target omzet diabaikan bulan ini.
          </div>
        )}
      </div>

      {/* PROGRESS NOTA */}
      <div className={`bg-white rounded-2xl p-5 shadow-sm border transition-colors ${!isNotaActive ? 'border-slate-100 opacity-70' : 'border-slate-200'}`}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-slate-800 flex items-center gap-2 uppercase tracking-widest text-[10px]">
            <Target size={16} className={isNotaActive ? "text-purple-600" : "text-slate-400"}/> 
            Pencapaian Nota
          </h3>
          {isNotaActive ? (
             <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md ${notaPercent >= 100 ? 'bg-emerald-50 text-emerald-700' : 'bg-purple-50 text-purple-700'}`}>
               {notaPercent.toFixed(1)}%
             </span>
          ) : (
             <span className="text-[9px] font-bold px-2 py-1 rounded bg-slate-100 text-slate-500 uppercase">Non-Aktif</span>
          )}
        </div>

        {isNotaActive ? (
          <>
            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden mb-3">
              <div className="h-full bg-purple-500 rounded-full transition-all duration-1000" style={{ width: `${notaPercent}%` }}></div>
            </div>
            <div className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>{stats.current_nota} Nota</span>
              <span>Target: {stats.target_nota} Nota</span>
            </div>
          </>
        ) : (
          <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
            <Info size={14}/> Target nota diabaikan bulan ini.
          </div>
        )}
      </div>

      {/* INFO FOOTER */}
      <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 flex items-start gap-3 shadow-sm">
        <div className="p-2 bg-white text-amber-500 rounded-xl shrink-0 shadow-sm border border-amber-50">
          <Package size={20} />
        </div>
        <div>
          <h3 className="font-bold text-amber-900 text-[10px] uppercase tracking-widest">Tips Bonus</h3>
          <p className="text-xs text-amber-800/80 mt-1 leading-relaxed font-medium">
            Tawarkan produk promo ke setiap pelanggan untuk memaksimalkan insentif harianmu!
          </p>
        </div>
      </div>

    </div>
  );
};

export default CrewDashboard;