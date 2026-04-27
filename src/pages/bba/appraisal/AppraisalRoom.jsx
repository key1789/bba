// File: src/pages/bba/appraisal/AppraisalRoom.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../supabaseClient';
import { 
  ChevronLeft, Lock, Loader2, AlertCircle, 
  CheckCircle2, Save, Receipt, Calculator, 
  Check, Settings, ArrowRight, AlertTriangle,
  TrendingUp, PackageOpen
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatIDR } from '../../../utils/formatter';

import KpiEditorModal from './components/KpiEditorModal';
import CrewDetailDrawer from './components/CrewDetailDrawer';

const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';

const AppraisalRoom = ({ branch, month, onBack }) => {
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  const [kpi, setKpi] = useState(null);
  const [products, setProducts] = useState([]);
  const [crews, setCrews] = useState([]);
  
  const [crewStats, setCrewStats] = useState({});
  const [branchActual, setBranchActual] = useState({ omzet: 0, nota: 0, products: {} });
  const [appraisals, setAppraisals] = useState({});

  const [isKpiModalOpen, setIsKpiModalOpen] = useState(false);
  const [activeCrewDetail, setActiveCrewDetail] = useState(null); 

  // SEMUA FUNGSI HARUS DI DALAM SINI (SEBELUM RETURN)
  const fetchAppraisalData = useCallback(async () => {
    setLoading(true);
    try {
      const [year, m] = month.split('-');
      const lastDay = new Date(year, m, 0).getDate();
      const startDate = `${month}-01`;
      const endDate = `${month}-${lastDay}`;

      const [kpiRes, prodRes, crewRes, historyRes, reportRes] = await Promise.all([
        supabase.from('kpi_targets').select('*').eq('branch_id', branch.id).eq('period_month', month).maybeSingle(),
        supabase.from('branch_active_products').select('*, focus_products(product_name)').eq('branch_id', branch.id).eq('period_month', month),
        supabase.from('profiles').select(PROFILE_FIELDS).eq('branch_id', branch.id).in('role', ['crew', 'admin_toko']).eq('is_active', true),
        supabase.from('monthly_appraisals').select('*').eq('branch_id', branch.id).eq('period_month', month),
        supabase.from('daily_reports').select('id, crew_id, omzet_amount, nota_count').eq('branch_id', branch.id).gte('report_date', startDate).lte('report_date', endDate)
      ]);

      // Tarik data penjualan produk fokus harian
      const reportIds = reportRes.data?.map(r => r.id) || [];
      let productSalesRes = { data: [] };
      if (reportIds.length > 0) {
        productSalesRes = await supabase.from('daily_product_sales').select('report_id, product_id, qty_sold').in('report_id', reportIds);
      }

      const statsMap = {};
      const appMap = {};
      let totalOmzet = 0;
      let totalNota = 0;
      let totalProducts = {}; 

      // 1. Inisialisasi Map Karyawan
      crewRes.data?.forEach(c => {
        statsMap[c.id] = { omzet: 0, nota: 0, products: {} };
        appMap[c.id] = { bba_adjustment: 0, bba_notes: '', attitude_score: 0 };
      });

      // 2. Timpa dengan data history jika sudah pernah disimpan
      let locked = false;
      historyRes.data?.forEach(h => {
        appMap[h.crew_id] = h;
        if (h.is_published) locked = true;
      });
      setIsLocked(locked);

      // 3. Hitung Omzet, Nota, dan Produk Aktual
      reportRes.data?.forEach(r => {
        if (statsMap[r.crew_id]) {
          statsMap[r.crew_id].omzet += Number(r.omzet_amount || 0);
          statsMap[r.crew_id].nota += Number(r.nota_count || 0);
          totalOmzet += Number(r.omzet_amount || 0);
          totalNota += Number(r.nota_count || 0);
          
          const salesForThisReport = productSalesRes.data?.filter(ps => ps.report_id === r.id) || [];
          salesForThisReport.forEach(s => {
            statsMap[r.crew_id].products[s.product_id] = (statsMap[r.crew_id].products[s.product_id] || 0) + s.qty_sold;
            totalProducts[s.product_id] = (totalProducts[s.product_id] || 0) + s.qty_sold;
          });
        }
      });

      setKpi(kpiRes.data || { target_omzet: 0, target_nota: 0 });
      setProducts(prodRes.data || []);
      setCrews(crewRes.data || []);
      setCrewStats(statsMap);
      setAppraisals(appMap);
      setBranchActual({ omzet: totalOmzet, nota: totalNota, products: totalProducts });

    } catch {
      toast.error("Gagal sinkronisasi data.");
    }
    setLoading(false);
  }, [branch, month]);

  useEffect(() => {
    fetchAppraisalData();
  }, [fetchAppraisalData]);

  const calculateResult = (crewId) => {
    if (!kpi) return { isEligible: false, mainBonus: 0, total: 0, details: null };
    
    const stats = crewStats[crewId] || { omzet: 0, nota: 0, products: {} };
    const app = appraisals[crewId] || {};

    // 1. Cek Kelayakan (Eligibility)
    const isOmzetOk = !kpi.is_omzet_active || stats.omzet >= (kpi.target_omzet || 0);
    const isNotaOk = !kpi.is_nota_active || stats.nota >= (kpi.target_nota || 0);
    const isEligible = isOmzetOk && isNotaOk;

    // 2. Hitung Bonus Utama
    let baseBonus = 0;
    let multiplierBonus = 0;
    if (isEligible) {
      if (kpi.is_base_bonus_active) baseBonus = Number(kpi.base_bonus_achievement || 0);
      if (kpi.is_multiplier_bonus_active && stats.omzet > (kpi.target_omzet || 0)) {
        const excess = stats.omzet - (kpi.target_omzet || 0);
        multiplierBonus = Math.floor(excess / (kpi.omzet_bonus_step || 1)) * Number(kpi.omzet_bonus_value || 0);
      }
    }

    // 3. Hitung Bonus Produk Fokus
    let totalProductBonus = 0;
    const productBreakdown = products.map(p => {
      const actual = stats.products[p.product_id] || 0;
      const target = p.target_value || 0;
      let pBonus = 0;

      if (actual > target) {
        const excess = actual - target;
        pBonus = Math.floor(excess / (p.product_bonus_step || 1)) * Number(p.product_bonus_value || 0);
      }
      totalProductBonus += pBonus;

      return {
        name: p.focus_products?.product_name,
        actual,
        target,
        bonus: pBonus,
        unit: p.target_type === 'qty' ? 'Pcs' : 'Rp'
      };
    });

    const totalMainBonus = baseBonus + multiplierBonus + totalProductBonus;
    
    // Gabungkan dengan penyesuaian manual (Add-ons / Joker)
    const manualRp = Number(app.bba_adjustment || 0);
    const totalAll = totalMainBonus + manualRp;

    return { 
      isEligible, 
      mainBonus: totalMainBonus, 
      total: totalAll,
      details: {
        omzet: { actual: stats.omzet, target: kpi.target_omzet, bonus: multiplierBonus, isOk: isOmzetOk },
        nota: { actual: stats.nota, target: kpi.target_nota, isOk: isNotaOk },
        baseBonus,
        totalProductBonus,
        productBreakdown
      }
    };
  };

  const handleAppChange = (crewId, field, value) => {
    if (isLocked) return;
    setAppraisals(prev => ({ ...prev, [crewId]: { ...prev[crewId], [field]: value } }));
  };

  const saveAll = async (publish = false) => {
    if (publish && !window.confirm("PERINGATAN: Mempublish akan mengunci data. Lanjutkan?")) return;
    setIsSaving(true);
    try {
      await supabase.from('kpi_targets').upsert({
        ...kpi, branch_id: branch.id, period_month: month
      }, { onConflict: 'branch_id, period_month' });

      const payload = crews.map(c => {
        const calc = calculateResult(c.id);
        const app = appraisals[c.id] || {};
        return {
          crew_id: c.id, branch_id: branch.id, period_month: month,
          auto_bonus_accountability: calc.mainBonus,
          bba_adjustment: app.bba_adjustment || 0, 
          bba_notes: app.bba_notes || '',
          attitude_score: app.attitude_score || 0,
          used_target_omzet: kpi.target_omzet || 0, 
          used_target_nota: kpi.target_nota || 0,
          is_published: publish
        };
      });

      await supabase.from('monthly_appraisals').upsert(payload, { onConflict: 'crew_id, period_month' });
      toast.success(publish ? "Gaji Diterbitkan!" : "Draft Disimpan!");
      if (publish) setIsLocked(true);
    } catch {
      toast.error("Gagal menyimpan.");
    }
    setIsSaving(false);
  };

  const handleUnpublish = async () => {
    const confirm = window.confirm("BAHAYA: Unpublish akan menarik slip gaji dari pandangan Karyawan. Lanjutkan?");
    if (!confirm) return;
    setIsSaving(true);
    try {
      const payload = crews.map(c => ({ crew_id: c.id, branch_id: branch.id, period_month: month, is_published: false }));
      await supabase.from('monthly_appraisals').upsert(payload, { onConflict: 'crew_id, period_month' });
      setIsLocked(false);
      toast.success("Appraisal berhasil di-Unpublish. Silakan edit kembali.");
    } catch {
      toast.error("Gagal Unpublish.");
    }
    setIsSaving(false);
  };

  if (loading) return <div className="py-40 flex flex-col items-center"><Loader2 className="animate-spin text-emerald-500 mb-4" size={48} /><p className="font-bold text-slate-400">Menyusun Buku Besar...</p></div>;

  const branchTargetOmzet = (kpi?.target_omzet || 0) * crews.length;
  const branchTargetNota = (kpi?.target_nota || 0) * crews.length;
  const activeCrewData = activeCrewDetail ? crews.find(c => c.id === activeCrewDetail) : null;

  // RENDER UI HARUS BERADA DI PALING BAWAH DI DALAM KOMPONEN
  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-24">
      
      {/* 1. HEADER & ACTIONS */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-[2rem] shadow-sm border border-slate-100 sticky top-4 z-40">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors"><ChevronLeft size={20} /></button>
          <div>
            <h2 className="text-lg font-black text-slate-800 leading-tight">Ruang Hitung: {branch.name}</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{month}</p>
          </div>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          {!isLocked ? (
            <>
              <button onClick={() => saveAll(false)} disabled={isSaving} className="flex-1 sm:flex-none px-6 py-2.5 bg-slate-100 font-bold text-slate-700 text-sm rounded-xl hover:bg-slate-200">Simpan Draft</button>
              <button onClick={() => saveAll(true)} disabled={isSaving} className="flex-1 sm:flex-none px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/20 flex justify-center items-center gap-2"><Check size={18}/> Publish Gaji</button>
            </>
          ) : (
            <div className="flex items-center gap-2 w-full">
              <div className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl flex justify-center items-center gap-2 font-black text-xs uppercase tracking-widest"><Lock size={16}/> Terkunci</div>
              <button onClick={handleUnpublish} disabled={isSaving} className="flex-1 sm:flex-none px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-sm rounded-xl transition-colors flex justify-center items-center gap-2" title="Edit Ulang Draft"><AlertTriangle size={16}/> Unpublish</button>
            </div>
          )}
        </div>
      </div>

      {/* 2. COMMAND CENTER (Summary) */}
      <div className="bg-slate-900 rounded-[2.5rem] p-6 sm:p-8 text-white relative overflow-hidden shadow-lg shadow-slate-900/10">
        <div className="absolute top-0 right-0 p-10 opacity-[0.03]"><Calculator size={200} /></div>
        
        <div className="relative z-10 flex flex-col xl:flex-row justify-between gap-8">
          <div className="flex-1 space-y-6">
            <div>
              <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-2 flex items-center gap-2"><TrendingUp size={14}/> Total Omzet Cabang</p>
              <h3 className="text-3xl sm:text-4xl font-black italic tracking-tighter">Rp {formatIDR(branchActual?.omzet || 0)}</h3>
              <div className="flex items-center gap-3 mt-3">
                <div className="flex-1 bg-white/10 h-2.5 rounded-full overflow-hidden">
                  <div className={`h-full transition-all ${branchActual?.omzet >= branchTargetOmzet ? 'bg-emerald-500' : 'bg-emerald-500/50'}`} style={{ width: `${Math.min(((branchActual?.omzet || 0) / (branchTargetOmzet || 1)) * 100, 100)}%` }}></div>
                </div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Target: Rp {formatIDR(branchTargetOmzet)}</span>
              </div>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10">
              <div className="flex items-center gap-3">
                <Receipt className="text-blue-400 opacity-70" size={20}/>
                <div>
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Nota Cabang</p>
                  <p className="font-bold text-sm">{formatIDR(branchActual?.nota || 0)} Nota</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Target Nota</p>
                <p className="font-bold text-sm text-slate-300">{formatIDR(branchTargetNota)}</p>
              </div>
            </div>
          </div>

          <div className="hidden xl:block w-px bg-white/10"></div>

          <div className="flex-1 flex flex-col">
            <div className="flex justify-between items-center mb-4">
               <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2"><PackageOpen size={14}/> Agregasi Produk Fokus</p>
               <button onClick={() => setIsKpiModalOpen(true)} className="text-[10px] font-black bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors uppercase tracking-widest flex items-center gap-1"><Settings size={12}/> Edit Target KPI</button>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-2 max-h-[160px]">
              {products.length === 0 ? (
                <p className="text-xs text-slate-500 italic">Tidak ada produk fokus bulan ini.</p>
              ) : products.map(p => {
                const isQty = p.target_type === 'qty';
                const tTarget = (p.target_value || 0) * crews.length;
                const tActual = branchActual?.products?.[p.id] || 0;
                const pcn = Math.min((tActual / (tTarget || 1)) * 100, 100);
                return (
                  <div key={p.id} className="bg-white/5 p-3 rounded-xl border border-white/5 flex flex-col gap-2">
                    <div className="flex justify-between items-end">
                      <span className="text-xs font-bold truncate text-slate-200">{p.focus_products?.product_name || 'Produk'}</span>
                      <span className="text-[10px] font-black text-indigo-300">
                        {isQty ? formatIDR(tActual) : `Rp ${formatIDR(tActual)}`} / {isQty ? `${formatIDR(tTarget)} Pcs` : `Rp ${formatIDR(tTarget)}`}
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden">
                      <div className="bg-indigo-500 h-full" style={{ width: `${pcn}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>

      {/* 3. MASTER LIST: DAFTAR KARYAWAN */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {crews.map(crew => {
          const calc = calculateResult(crew.id);
          const stats = crewStats[crew.id] || { omzet: 0, nota: 0 };
          const kpiOmzet = kpi?.target_omzet || 0;

          return (
            <div key={crew.id} className={`bg-white rounded-[2rem] border overflow-hidden transition-all ${calc.isEligible ? 'border-emerald-200 shadow-emerald-500/5' : 'border-slate-100'} shadow-sm flex flex-col`}>
              
              <div className="p-5 border-b border-slate-50 flex items-center gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-lg shrink-0 ${calc.isEligible ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                  {crew?.full_name?.charAt(0) || '?'}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-black text-slate-800 truncate">{crew?.full_name || 'Tanpa Nama'}</h4>
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{crew?.role?.replace('_', ' ') || 'Kru'}</p>
                </div>
                {calc.isEligible ? <CheckCircle2 size={24} className="text-emerald-500 shrink-0"/> : <AlertCircle size={24} className="text-slate-300 shrink-0"/>}
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between bg-slate-50/50">
                <div className="space-y-4 mb-6">
                  <div>
                    <div className="flex justify-between items-end mb-1.5">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Omzet</span>
                      <span className="text-xs font-black text-slate-700">Rp {formatIDR(stats.omzet)}</span>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div className={`h-full ${stats.omzet >= kpiOmzet ? 'bg-emerald-500' : 'bg-slate-400'}`} style={{ width: `${Math.min((stats.omzet / (kpiOmzet || 1)) * 100, 100)}%` }}></div>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-white rounded-xl border border-slate-100 shadow-sm">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Est. Payout</span>
                    <span className={`text-lg font-black ${calc.total < 0 ? 'text-rose-600' : 'text-slate-900'}`}>Rp {formatIDR(calc.total)}</span>
                  </div>
                </div>

                <button 
                  onClick={() => setActiveCrewDetail(crew.id)} 
                  className={`w-full py-3 rounded-xl font-bold text-xs uppercase tracking-widest transition-colors flex items-center justify-center gap-2 ${
                    calc.isEligible ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  Lihat & Edit Detail <ArrowRight size={14}/>
                </button>
              </div>

            </div>
          );
        })}
      </div>

      {/* --- KOMPONEN MODULAR POPUP & DRAWER --- */}
      <KpiEditorModal 
        isOpen={isKpiModalOpen} 
        onClose={() => setIsKpiModalOpen(false)} 
        branchId={branch?.id}         
        periodMonth={month}           
        isLocked={isLocked} 
        onUpdateSuccess={fetchAppraisalData} 
      />

      <CrewDetailDrawer 
        isOpen={!!activeCrewDetail} 
        onClose={() => setActiveCrewDetail(null)} 
        crew={activeCrewData} 
        appraisal={appraisals[activeCrewDetail]} 
        calc={activeCrewDetail ? calculateResult(activeCrewDetail) : null} 
        isLocked={isLocked} 
        onAppraisalChange={handleAppChange}
        periodMonth={month} 
      />

    </div>
  );
};

export default AppraisalRoom;