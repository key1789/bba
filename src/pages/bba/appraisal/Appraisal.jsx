// File: src/pages/bba/appraisal/Appraisal.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../supabaseClient';
import { 
  Calculator, Search, Calendar, ChevronRight, 
  CheckCircle2, Clock, LayoutDashboard, Store,
  Loader2, AlertCircle, FileSpreadsheet
} from 'lucide-react';
import AppraisalRoom from './AppraisalRoom';

const Appraisal = () => {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBranch, setActiveBranch] = useState(null);

  const fetchBranchesStatus = useCallback(async () => {
    setLoading(true);
    // 1. Tarik semua cabang aktif
    const { data: branchData } = await supabase.from('branches').select('*').eq('is_active', true).order('name');

    if (branchData) {
      // 2. Tarik status appraisal untuk bulan ini
      const { data: appraisalStatus } = await supabase
        .from('monthly_appraisals')
        .select('branch_id, is_published')
        .eq('period_month', selectedMonth);

      const mapped = branchData.map(b => {
        const statusRecord = appraisalStatus?.find(a => a.branch_id === b.id);
        let status = 'waiting'; // Belum diapa-apain
        if (statusRecord) {
          status = statusRecord.is_published ? 'published' : 'draft';
        }
        return { ...b, status };
      });
      setBranches(mapped);
    }
    setLoading(false);
  }, [selectedMonth]);

  useEffect(() => {
    fetchBranchesStatus();
  }, [fetchBranchesStatus]);

  // --- JIKA SEDANG MASUK KE RUANG HITUNG ---
  if (activeBranch) {
    return (
      <AppraisalRoom 
        branch={activeBranch} 
        month={selectedMonth} 
        onBack={() => {
          setActiveBranch(null);
          fetchBranchesStatus(); // Refresh status saat kembali ke Lobi
        }} 
      />
    );
  }

  // --- TAMPILAN LOBI UTAMA ---
  const filteredBranches = branches.filter(b => b.name.toLowerCase().includes(searchQuery.toLowerCase()));
  
  // Statistik Cepat
  const statPublished = branches.filter(b => b.status === 'published').length;
  const statDraft = branches.filter(b => b.status === 'draft').length;
  const statWaiting = branches.filter(b => b.status === 'waiting').length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Calculator className="text-emerald-600" size={28} /> Appraisal & Penggajian
          </h1>
          <p className="text-sm text-slate-500 mt-1">Hitung dan terbitkan slip gaji & bonus bulanan untuk setiap cabang.</p>
        </div>
      </div>

      {/* TOOLBAR & FILTER */}
      <div className="bg-white p-5 sm:p-6 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col lg:flex-row gap-6">
        {/* Pilih Bulan */}
        <div className="flex items-center gap-4 bg-slate-50 p-2 pr-4 rounded-2xl border border-slate-200 shrink-0">
          <div className="p-2.5 bg-white rounded-xl shadow-sm text-slate-500"><Calendar size={20}/></div>
          <div className="flex flex-col">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Periode Evaluasi</label>
            <input 
              type="month" 
              value={selectedMonth} 
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent font-black text-slate-800 outline-none cursor-pointer"
            />
          </div>
        </div>

        {/* Statistik Cepat */}
        <div className="flex gap-2 sm:gap-4 overflow-x-auto custom-scrollbar flex-1 items-center">
          <div className="flex items-center gap-3 px-4 py-3 bg-emerald-50 rounded-2xl border border-emerald-100 min-w-max">
            <CheckCircle2 size={24} className="text-emerald-500"/>
            <div><p className="text-xl font-black text-emerald-700 leading-none">{statPublished}</p><p className="text-[10px] font-bold text-emerald-600/70 uppercase">Published</p></div>
          </div>
          <div className="flex items-center gap-3 px-4 py-3 bg-amber-50 rounded-2xl border border-amber-100 min-w-max">
            <Clock size={24} className="text-amber-500"/>
            <div><p className="text-xl font-black text-amber-700 leading-none">{statDraft}</p><p className="text-[10px] font-bold text-amber-600/70 uppercase">Draft (Review)</p></div>
          </div>
          <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-2xl border border-slate-200 min-w-max">
            <FileSpreadsheet size={24} className="text-slate-400"/>
            <div><p className="text-xl font-black text-slate-700 leading-none">{statWaiting}</p><p className="text-[10px] font-bold text-slate-500 uppercase">Belum Dihitung</p></div>
          </div>
        </div>
      </div>

      {/* SEARCH BAR */}
      <div className="relative group max-w-md">
        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={20} />
        <input 
          type="text" 
          placeholder="Cari cabang untuk dihitung..." 
          value={searchQuery} 
          onChange={(e) => setSearchQuery(e.target.value)} 
          className="w-full pl-14 pr-5 py-4 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-sm font-bold text-slate-700" 
        />
      </div>

      {/* GRID CABANG */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm">
          <Loader2 className="animate-spin mb-4" size={40} />
          <p className="font-bold">Menyiapkan buku besar...</p>
        </div>
      ) : filteredBranches.length === 0 ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm">
          <Store size={48} className="mb-4 text-slate-200" />
          <p className="font-bold text-slate-500">Cabang tidak ditemukan.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredBranches.map((branch) => (
            <div 
              key={branch.id} 
              onClick={() => setActiveBranch(branch)}
              className={`group bg-white p-6 rounded-[2rem] border shadow-sm transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between h-full ${
                branch.status === 'published' ? 'border-emerald-200 hover:shadow-emerald-500/10 hover:border-emerald-300' : 
                branch.status === 'draft' ? 'border-amber-200 hover:shadow-amber-500/10 hover:border-amber-300' : 
                'border-slate-200 hover:shadow-slate-500/10 hover:border-emerald-400'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3.5 rounded-2xl transition-colors ${
                  branch.status === 'published' ? 'bg-emerald-50 text-emerald-600' : 
                  branch.status === 'draft' ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-500'
                }`}>
                  <Store size={24} />
                </div>
                
                {/* Badge Status */}
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${
                  branch.status === 'published' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                  branch.status === 'draft' ? 'bg-amber-50 text-amber-600 border-amber-100' : 
                  'bg-slate-50 text-slate-500 border-slate-200'
                }`}>
                  {branch.status === 'published' ? <CheckCircle2 size={12}/> : 
                   branch.status === 'draft' ? <Clock size={12}/> : <AlertCircle size={12}/>}
                  {branch.status === 'published' ? 'Selesai Terbit' : 
                   branch.status === 'draft' ? 'Draft Review' : 'Belum Dihitung'}
                </span>
              </div>
              
              <div className="mb-6">
                <h3 className="font-extrabold text-slate-800 text-xl group-hover:text-emerald-600 transition-colors line-clamp-1">{branch.name}</h3>
                <p className="text-xs text-slate-400 font-medium mt-1">ID: {branch.id.substring(0,8).toUpperCase()}</p>
              </div>

              <div className={`pt-4 border-t flex items-center justify-between transition-colors ${
                branch.status === 'published' ? 'border-emerald-50 text-emerald-600' : 
                branch.status === 'draft' ? 'border-amber-50 text-amber-600' : 'border-slate-100 text-slate-400 group-hover:text-emerald-500 group-hover:border-emerald-100'
              }`}>
                <span className="text-[11px] font-black uppercase tracking-widest">
                  {branch.status === 'published' ? 'Lihat Arsip' : 'Buka Ruang Hitung'}
                </span>
                <ChevronRight size={20} className="transform group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Appraisal;