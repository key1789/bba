// File: src/pages/bba/Billing.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { 
  Trophy, CheckCircle2, Calendar, Medal, 
  Users, Building2, Search, FileText, X, Receipt 
} from 'lucide-react';

const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';

const Billing = () => {
  const [selectedMonth, setSelectedMonth] = useState(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);
  const [loading, setLoading] = useState(true);
  
  const [leaderboard, setLeaderboard] = useState([]);
  const [ownerReports, setOwnerReports] = useState([]);
  
  // State untuk Modal Rincian
  const [selectedOwnerDetail, setSelectedOwnerDetail] = useState(null);

  const fetchFinalReports = useCallback(async () => {
    setLoading(true);
    try {
      const { data: appraisals } = await supabase.from('monthly_appraisals').select('*').eq('period_month', selectedMonth).eq('is_published', true);
      const { data: crews } = await supabase.from('profiles').select(PROFILE_FIELDS).in('role', ['crew', 'admin_toko']);
      const { data: branches } = await supabase.from('branches').select('id, name, owner_id');
      const { data: owners } = await supabase.from('profiles').select(PROFILE_FIELDS).eq('role', 'owner');

      if (!appraisals || appraisals.length === 0) {
        setLeaderboard([]);
        setOwnerReports([]);
        setLoading(false);
        return;
      }

      // 1. RUMUS BARU (Sangat Bersih)
      const calcTotal = (a) => Number(a.auto_bonus_accountability || 0) + Number(a.bba_adjustment || 0);

      // 2. Mapping data gabungan
      const enrichedAppraisals = appraisals.map(appr => {
        const crewInfo = crews?.find(c => c.id === appr.crew_id) || {};
        const branchInfo = branches?.find(b => b.id === appr.branch_id) || {};
        return {
          ...appr,
          crew_name: crewInfo.full_name || 'Karyawan Dihapus',
          crew_role: crewInfo.role || 'crew',
          branch_name: branchInfo.name || 'Cabang Dihapus',
          owner_id: branchInfo.owner_id,
          total_payout: calcTotal(appr)
        };
      });

      // 3. Bikin Leaderboard (Urutkan dari duit terbesar)
      const sortedLeaderboard = [...enrichedAppraisals].sort((a, b) => b.total_payout - a.total_payout);
      setLeaderboard(sortedLeaderboard.slice(0, 10)); // Ambil Top 10 aja

      // 4. Grouping Tagihan per Owner (Disertai data rincian)
      let ownerAggregates = [];
      if (owners) {
        owners.forEach(owner => {
          const ownerAppraisals = enrichedAppraisals.filter(a => a.owner_id === owner.id);
          if (ownerAppraisals.length > 0) {
            const totalCrews = ownerAppraisals.length;
            const totalMoney = ownerAppraisals.reduce((sum, curr) => sum + curr.total_payout, 0);
            const uniqueBranches = [...new Set(ownerAppraisals.map(a => a.branch_name))];

            ownerAggregates.push({
              owner_id: owner.id,
              owner_name: owner.full_name,
              total_crews: totalCrews,
              total_payout: totalMoney,
              branches_included: uniqueBranches,
              details: ownerAppraisals.sort((a, b) => b.total_payout - a.total_payout) // Simpan rincian buat modal
            });
          }
        });
      }
      
      // Sort owner berdasarkan total payout terbesar
      setOwnerReports(ownerAggregates.sort((a, b) => b.total_payout - a.total_payout));

    } catch (error) {
      console.error("Gagal nyiapin laporan:", error);
    }
    setLoading(false);
  }, [selectedMonth]);

  useEffect(() => {
    fetchFinalReports();
  }, [fetchFinalReports]);

  const getMedalColor = (index) => {
    if (index === 0) return 'text-amber-500 bg-amber-100 border-amber-200'; // Gold
    if (index === 1) return 'text-slate-400 bg-slate-100 border-slate-200'; // Silver
    if (index === 2) return 'text-orange-500 bg-orange-100 border-orange-200'; // Bronze
    return 'text-blue-500 bg-blue-50 border-blue-100'; // Sisanya
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-in fade-in duration-500">
      
      {/* HEADER & FILTER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="text-emerald-600" /> Rekapitulasi Bonus Akhir
          </h1>
          <p className="text-sm text-slate-500 mt-1">Data rapor yang sudah dikunci dan rekap uang insentif per Owner.</p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto bg-slate-50 p-2 rounded-2xl border border-slate-100">
          <Calendar size={18} className="text-slate-400 ml-2" />
          <input 
            type="month" 
            value={selectedMonth} 
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-transparent border-none outline-none font-bold text-slate-700 cursor-pointer"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-500 font-bold flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4"></div>
          Menarik data dari brankas...
        </div>
      ) : leaderboard.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-[2.5rem] border border-dashed border-slate-300">
          <Trophy className="mx-auto text-slate-300 mb-4" size={48} />
          <h3 className="text-lg font-bold text-slate-700 mb-1">Belum Ada Gaji yang Di-Publish</h3>
          <p className="text-slate-500">Silakan selesaikan dan kunci penilaian di menu Appraisal Room terlebih dahulu.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          
          {/* KIRI: LEADERBOARD (KOLOM 1) */}
          <div className="xl:col-span-1 space-y-4">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2 mb-4">
              <Trophy className="text-amber-500" size={20}/> Top Karyawan BBA
            </h2>
            
            <div className="bg-gradient-to-b from-amber-50 to-white rounded-3xl shadow-sm border border-amber-100 p-2 overflow-hidden">
              <div className="max-h-[600px] overflow-y-auto custom-scrollbar p-2 space-y-3">
                {leaderboard.map((crew, index) => (
                  <div key={crew.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:border-amber-300 transition-colors">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border font-black text-sm shrink-0 ${getMedalColor(index)}`}>
                      {index < 3 ? <Medal size={18}/> : `#${index + 1}`}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-800 text-sm truncate">{crew.crew_name}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase truncate">{crew.branch_name}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-xs font-black ${crew.total_payout < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        Rp {crew.total_payout.toLocaleString('id-ID')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* KANAN: REKAP OWNER (KOLOM 2 & 3) */}
          <div className="xl:col-span-2 space-y-4">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2 mb-4">
              <Building2 className="text-blue-500" size={20}/> Rekap Pencairan Owner
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ownerReports.map((report) => (
                <div key={report.owner_id} className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 flex flex-col h-full group hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between border-b border-slate-100 pb-4 mb-4">
                    <div>
                      <h3 className="font-bold text-slate-800 text-lg group-hover:text-blue-600 transition-colors">{report.owner_name}</h3>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 font-medium">
                        <Users size={12}/> {report.total_crews} Karyawan dinilai
                      </p>
                    </div>
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                      <Building2 size={20} />
                    </div>
                  </div>
                  
                  <div className="space-y-4 flex-1">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Total Insentif</p>
                      <h4 className={`text-3xl font-black ${report.total_payout < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        Rp {report.total_payout.toLocaleString('id-ID')}
                      </h4>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Cabang Termasuk:</p>
                      <div className="flex flex-wrap gap-2">
                        {report.branches_included.map((bName, i) => (
                          <span key={i} className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-bold text-slate-600 uppercase">
                            {bName}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button 
                    onClick={() => setSelectedOwnerDetail(report)}
                    className="w-full mt-4 flex items-center justify-center gap-2 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-sm transition-all shadow-sm"
                  >
                    <FileText size={16}/> Lihat Rincian
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL RINCIAN PER OWNER */}
      {selectedOwnerDetail && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in zoom-in duration-200">
          <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden">
            
            {/* Header Modal */}
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                  <Receipt className="text-blue-600"/> Rincian Insentif: {selectedOwnerDetail.owner_name}
                </h3>
                <p className="text-xs font-bold text-slate-400 uppercase mt-1">Periode: {selectedMonth}</p>
              </div>
              <button onClick={() => setSelectedOwnerDetail(null)} className="p-3 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-xl transition-all shadow-sm border border-slate-100">
                <X size={20}/>
              </button>
            </div>

            {/* Tabel Rincian */}
            <div className="overflow-x-auto overflow-y-auto custom-scrollbar flex-1 p-6">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b-2 border-slate-100">
                    <th className="py-3 pr-4 font-black text-[10px] text-slate-400 uppercase tracking-widest">Karyawan</th>
                    <th className="py-3 px-4 font-black text-[10px] text-slate-400 uppercase tracking-widest">Cabang</th>
                    <th className="py-3 px-4 font-black text-[10px] text-slate-400 uppercase tracking-widest text-right">Auto Bonus (Rp)</th>
                    <th className="py-3 px-4 font-black text-[10px] text-slate-400 uppercase tracking-widest text-right">Adj. BBA (Rp)</th>
                    <th className="py-3 pl-4 font-black text-[10px] text-slate-800 uppercase tracking-widest text-right">Total (Rp)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedOwnerDetail.details.map(d => (
                    <tr key={d.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="py-4 pr-4">
                        <p className="font-bold text-slate-800 text-sm">{d.crew_name}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">{d.crew_role.replace('_', ' ')}</p>
                      </td>
                      <td className="py-4 px-4 text-xs font-semibold text-slate-600">{d.branch_name}</td>
                      <td className="py-4 px-4 text-right font-medium text-slate-600">{Number(d.auto_bonus_accountability || 0).toLocaleString('id-ID')}</td>
                      <td className={`py-4 px-4 text-right font-medium ${d.bba_adjustment < 0 ? 'text-rose-500' : d.bba_adjustment > 0 ? 'text-emerald-500' : 'text-slate-400'}`}>
                        {d.bba_adjustment > 0 ? '+' : ''}{Number(d.bba_adjustment || 0).toLocaleString('id-ID')}
                      </td>
                      <td className={`py-4 pl-4 text-right font-black ${d.total_payout < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {d.total_payout.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer Modal (Total Summary) */}
            <div className="p-6 bg-slate-900 border-t border-slate-800 flex justify-between items-center">
              <span className="text-slate-400 font-bold uppercase tracking-widest text-xs">Total Pembayaran Bulan Ini</span>
              <span className={`text-2xl font-black ${selectedOwnerDetail.total_payout < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                Rp {selectedOwnerDetail.total_payout.toLocaleString('id-ID')}
              </span>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default Billing;