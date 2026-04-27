// File: src/pages/bba/KpiFormEngine.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient'; // Sesuaikan path jika error
import { 
  Save, TrendingUp, Receipt, Package, 
  Plus, X, Settings2, ArrowRightCircle, Info, CheckCircle2, Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';

// --- HELPER FUNCTIONS ---
const formatInputIDR = (val) => {
  if (val === null || val === undefined) return '';
  const str = val.toString().replace(/[^0-9]/g, '');
  return str.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

const parseRaw = (val) => {
  if (val === null || val === undefined) return 0;
  return val.toString().replace(/[^0-9]/g, '');
};

// --- KOMPONEN UTAMA ---
export default function KpiFormEngine({ branchId, fixedMonth = null, onSaveSuccess }) {
  const [targetMonth, setTargetMonth] = useState(fixedMonth || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [kpiData, setKpiData] = useState({
    target_omzet: '', target_nota: '', base_bonus_achievement: '',
    omzet_bonus_step: '1000000', omzet_bonus_value: '',
    is_omzet_active: true, is_nota_active: false,
    is_base_bonus_active: false, is_multiplier_bonus_active: true
  });

  const [allProducts, setAllProducts] = useState([]);
  const [activeProducts, setActiveProducts] = useState([]);
  const [newProd, setNewProd] = useState({
    product_id: '', target_type: 'qty', target_value: '', 
    bonus_type: 'qty', product_bonus_step: '1', product_bonus_value: ''
  });

  const fetchMasterProducts = useCallback(async () => {
    const { data } = await supabase.from('focus_products').select('*').order('product_name');
    if (data) setAllProducts(data);
  }, []);

  const fetchKpiAndProducts = useCallback(async () => {
    setLoading(true);
    const { data: kpi } = await supabase
      .from('kpi_targets')
      .select('*')
      .eq('branch_id', branchId)
      .eq('period_month', targetMonth)
      .maybeSingle();
    
    if (kpi) {
      setKpiData({
        ...kpi,
        target_omzet: kpi.target_omzet?.toString() || '',
        target_nota: kpi.target_nota?.toString() || '',
        base_bonus_achievement: kpi.base_bonus_achievement?.toString() || '0',
        omzet_bonus_step: kpi.omzet_bonus_step?.toString() || '1000000',
        omzet_bonus_value: kpi.omzet_bonus_value?.toString() || '0',
        is_base_bonus_active: kpi.is_base_bonus_active ?? false,
        is_multiplier_bonus_active: kpi.is_multiplier_bonus_active ?? true
      });
    } else {
      setKpiData({
        target_omzet: '', target_nota: '', base_bonus_achievement: '0',
        omzet_bonus_step: '1000000', omzet_bonus_value: '',
        is_omzet_active: true, is_nota_active: false,
        is_base_bonus_active: false, is_multiplier_bonus_active: true
      });
    }

    const { data: prods } = await supabase
      .from('branch_active_products')
      .select('*, focus_products(product_name)')
      .eq('branch_id', branchId)
      .eq('period_month', targetMonth);
    
    if (prods) setActiveProducts(prods);
    setLoading(false);
  }, [branchId, targetMonth]);

  useEffect(() => {
    if (branchId) {
      fetchKpiAndProducts();
      fetchMasterProducts();
    }
  }, [branchId, fetchKpiAndProducts, fetchMasterProducts]);

  const handleSaveKpi = async () => {
    setIsSaving(true);
    const payload = {
      branch_id: branchId,
      period_month: targetMonth,
      target_omzet: parseInt(parseRaw(kpiData.target_omzet)) || 0,
      target_nota: parseInt(kpiData.target_nota) || 0,
      base_bonus_achievement: parseInt(parseRaw(kpiData.base_bonus_achievement)) || 0,
      omzet_bonus_step: parseInt(parseRaw(kpiData.omzet_bonus_step)) || 1,
      omzet_bonus_value: parseInt(parseRaw(kpiData.omzet_bonus_value)) || 0,
      is_omzet_active: kpiData.is_omzet_active,
      is_nota_active: kpiData.is_nota_active,
      is_base_bonus_active: kpiData.is_base_bonus_active,
      is_multiplier_bonus_active: kpiData.is_multiplier_bonus_active
    };

    const { error } = await supabase.from('kpi_targets').upsert(payload, { onConflict: 'branch_id, period_month' });
    if (error) {
        toast.error("Gagal simpan KPI");
    } else {
        toast.success("Konfigurasi KPI Disimpan");
        if (onSaveSuccess) onSaveSuccess(); 
    }
    setIsSaving(false);
  };

  const addProductFocus = async () => {
    if (!newProd.product_id || !newProd.product_bonus_value) return toast.error("Lengkapi data produk!");
    
    const payload = {
      branch_id: branchId, period_month: targetMonth, product_id: newProd.product_id,
      target_type: newProd.target_type, target_value: parseInt(parseRaw(newProd.target_value)) || 0,
      bonus_type: newProd.bonus_type, product_bonus_step: parseInt(parseRaw(newProd.product_bonus_step)) || 1,
      product_bonus_value: parseInt(parseRaw(newProd.product_bonus_value)) || 0
    };

    const { error } = await supabase.from('branch_active_products').insert([payload]);
    if (error) toast.error("Gagal tambah produk fokus");
    else {
      fetchKpiAndProducts();
      setNewProd({ product_id: '', target_type: 'qty', target_value: '', bonus_type: 'qty', product_bonus_step: '1', product_bonus_value: '' });
      toast.success("Produk fokus ditambahkan");
    }
  };

  const removeProduct = async (id) => {
    await supabase.from('branch_active_products').delete().eq('id', id);
    fetchKpiAndProducts();
  };

  return (
    <div className="space-y-8 lg:space-y-10 animate-in fade-in duration-500 pb-20">
      
      {/* HEADER PERIODE */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 sm:p-6 rounded-[2rem] border border-slate-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl shrink-0"><Settings2 size={24}/></div>
          <div>
            <h3 className="text-lg sm:text-xl font-black text-slate-800">Setting Bonus & Target</h3>
            <p className="text-[11px] sm:text-xs text-slate-500 font-bold uppercase tracking-wider italic mt-0.5">Periode: {targetMonth}</p>
          </div>
        </div>
        <input 
          type="month" 
          value={targetMonth} 
          onChange={(e) => setTargetMonth(e.target.value)} 
          disabled={!!fixedMonth} 
          className={`w-full sm:w-auto px-5 py-3 border rounded-2xl font-bold outline-none transition-all ${
             fixedMonth ? 'bg-slate-100 text-slate-400 cursor-not-allowed border-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700 focus:ring-2 focus:ring-emerald-500'
          }`}
        />
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center text-slate-400"><Loader2 className="animate-spin mb-2" size={32}/> Memuat konfigurasi...</div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          
          {/* BAGIAN 1: KPI UTAMA */}
          <div className="xl:col-span-2 space-y-6">
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col h-full">
              
              <div className="p-6 sm:p-8 border-b border-slate-50 bg-slate-50/50">
                <h4 className="font-black text-slate-800 uppercase tracking-[0.2em] text-[10px] sm:text-[11px] mb-5 sm:mb-6 flex items-center gap-2">
                  <TrendingUp size={16} className="text-emerald-500" /> Syarat Pencapaian Target
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  {/* Omzet */}
                  <div className={`p-5 sm:p-6 rounded-[2rem] border-2 transition-all ${kpiData.is_omzet_active ? 'border-emerald-200 bg-white shadow-sm' : 'border-slate-100 bg-slate-50/50 grayscale opacity-80'}`}>
                    <div className="flex justify-between mb-4">
                      <TrendingUp className={kpiData.is_omzet_active ? 'text-emerald-500' : 'text-slate-300'} />
                      <button onClick={() => setKpiData({...kpiData, is_omzet_active: !kpiData.is_omzet_active})} className={`w-10 h-5 rounded-full relative transition-colors ${kpiData.is_omzet_active ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                        <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${kpiData.is_omzet_active ? 'left-6' : 'left-1'}`}></div>
                      </button>
                    </div>
                    <label className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Target Omzet (Rp)</label>
                    <input type="text" value={formatInputIDR(kpiData.target_omzet)} onChange={e => setKpiData({...kpiData, target_omzet: parseRaw(e.target.value)})} className="w-full bg-transparent text-xl sm:text-2xl font-black text-slate-800 outline-none truncate" placeholder="0" />
                  </div>

                  {/* Nota */}
                  <div className={`p-5 sm:p-6 rounded-[2rem] border-2 transition-all ${kpiData.is_nota_active ? 'border-blue-200 bg-white shadow-sm' : 'border-slate-100 bg-slate-50/50 grayscale opacity-80'}`}>
                    <div className="flex justify-between mb-4">
                      <Receipt className={kpiData.is_nota_active ? 'text-blue-500' : 'text-slate-300'} />
                      <button onClick={() => setKpiData({...kpiData, is_nota_active: !kpiData.is_nota_active})} className={`w-10 h-5 rounded-full relative transition-colors ${kpiData.is_nota_active ? 'bg-blue-500' : 'bg-slate-300'}`}>
                        <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${kpiData.is_nota_active ? 'left-6' : 'left-1'}`}></div>
                      </button>
                    </div>
                    <label className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Target Minimal Nota</label>
                    <input type="number" value={kpiData.target_nota} onChange={e => setKpiData({...kpiData, target_nota: e.target.value})} className="w-full bg-transparent text-xl sm:text-2xl font-black text-slate-800 outline-none truncate" placeholder="0" />
                  </div>
                </div>
              </div>

              {/* Skema Bonus */}
              <div className="p-6 sm:p-8 bg-slate-900 text-white flex-1 flex flex-col justify-between">
                <div className="space-y-6">
                  <div className="flex items-center gap-2 text-emerald-400 border-b border-white/10 pb-4">
                    <CheckCircle2 size={18}/>
                    <span className="font-black uppercase tracking-widest text-xs">Skema Bonus Utama</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Flat */}
                    <div className={`flex flex-col p-5 sm:p-6 rounded-3xl border-2 transition-all ${kpiData.is_base_bonus_active ? 'border-emerald-500/50 bg-white/5' : 'border-white/5 opacity-40'}`}>
                      <div className="flex justify-between items-center mb-2">
                        <h5 className="font-bold text-sm">Bonus Tembus Target</h5>
                        <button onClick={() => setKpiData({...kpiData, is_base_bonus_active: !kpiData.is_base_bonus_active})} className={`shrink-0 w-10 h-5 rounded-full relative transition-colors ${kpiData.is_base_bonus_active ? 'bg-emerald-500' : 'bg-white/20'}`}>
                          <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${kpiData.is_base_bonus_active ? 'left-6' : 'left-1'}`}></div>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed mb-4 flex-1">Jumlah tetap saat target tercapai.</p>
                      <div className="flex items-center gap-2 text-xl font-black bg-white/5 p-3 rounded-xl border border-white/10">
                        <span className="text-emerald-500 shrink-0">Rp</span>
                        <input type="text" value={formatInputIDR(kpiData.base_bonus_achievement)} onChange={e => setKpiData({...kpiData, base_bonus_achievement: parseRaw(e.target.value)})} className="bg-transparent outline-none w-full text-white placeholder-slate-600 truncate" placeholder="0" />
                      </div>
                    </div>

                    {/* Multiplier */}
                    <div className={`flex flex-col p-5 sm:p-6 rounded-3xl border-2 transition-all ${kpiData.is_multiplier_bonus_active ? 'border-blue-500/50 bg-white/5' : 'border-white/5 opacity-40'}`}>
                      <div className="flex justify-between items-center mb-2">
                        <h5 className="font-bold text-sm">Bonus Kelipatan</h5>
                        <button onClick={() => setKpiData({...kpiData, is_multiplier_bonus_active: !kpiData.is_multiplier_bonus_active})} className={`shrink-0 w-10 h-5 rounded-full relative transition-colors ${kpiData.is_multiplier_bonus_active ? 'bg-blue-500' : 'bg-white/20'}`}>
                          <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${kpiData.is_multiplier_bonus_active ? 'left-6' : 'left-1'}`}></div>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed mb-4 flex-1">Dihitung dari sisa kelebihan target.</p>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1 min-w-0">
                          <label className="text-[9px] font-black text-slate-500 uppercase block mb-1">Per Kelipatan</label>
                          <input type="text" value={formatInputIDR(kpiData.omzet_bonus_step)} onChange={e => setKpiData({...kpiData, omzet_bonus_step: parseRaw(e.target.value)})} className="w-full bg-white/10 px-3 py-2 rounded-xl font-bold text-sm outline-none border border-white/5 truncate" placeholder="Rp 0" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <label className="text-[9px] font-black text-slate-500 uppercase block mb-1">Dapat Bonus</label>
                          <input type="text" value={formatInputIDR(kpiData.omzet_bonus_value)} onChange={e => setKpiData({...kpiData, omzet_bonus_value: parseRaw(e.target.value)})} className="w-full bg-blue-500/10 px-3 py-2 rounded-xl font-bold text-sm outline-none border border-blue-500/30 text-blue-400 truncate" placeholder="Rp 0" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-white/10 flex justify-end">
                  <button onClick={handleSaveKpi} disabled={isSaving} className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-slate-900 px-8 py-3.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-emerald-500/20 disabled:opacity-70">
                    {isSaving ? <Loader2 className="animate-spin" size={18}/> : <Save size={18}/>} Simpan Konfigurasi KPI
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* BAGIAN 2: PRODUK FOKUS */}
          <div className="space-y-6 flex flex-col h-full">
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm p-6 sm:p-8 flex-1">
              <h4 className="font-black text-slate-800 uppercase tracking-widest text-[11px] mb-6 flex items-center gap-2">
                <Package size={16} className="text-indigo-500" /> Atur Produk Fokus
              </h4>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 pl-1">Pilih Produk</label>
                  <select value={newProd.product_id} onChange={e => setNewProd({...newProd, product_id: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-sm outline-none">
                    <option value="">-- Cari Produk --</option>
                    {allProducts.map(p => <option key={p.id} value={p.id}>{p.product_name}</option>)}
                  </select>
                </div>

                <div className="p-4 bg-slate-50 rounded-3xl border border-slate-100">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2"><ArrowRightCircle size={14}/> 1. Target</p>
                  <div className="flex gap-3">
                    <select value={newProd.target_type} onChange={e => setNewProd({...newProd, target_type: e.target.value})} className="w-1/3 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none">
                      <option value="qty">QTY</option><option value="value">RP</option>
                    </select>
                    <input type="text" placeholder="Batas Target" value={formatInputIDR(newProd.target_value)} onChange={e => setNewProd({...newProd, target_value: parseRaw(e.target.value)})} className="w-2/3 px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-black outline-none" />
                  </div>
                </div>

                <div className="p-4 bg-indigo-50 rounded-3xl border border-indigo-100">
                  <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-3 flex items-center gap-2"><CheckCircle2 size={14}/> 2. Bonus Kelebihan</p>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-500">Tiap</span>
                      <input type="text" value={formatInputIDR(newProd.product_bonus_step)} onChange={e => setNewProd({...newProd, product_bonus_step: parseRaw(e.target.value)})} className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-sm font-bold outline-none" placeholder="0" />
                      <select value={newProd.bonus_type} onChange={e => setNewProd({...newProd, bonus_type: e.target.value})} className="px-2 py-2 bg-white border border-indigo-200 rounded-xl text-[10px] font-black outline-none uppercase">
                        <option value="qty">Pcs</option><option value="value">Rp</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-500">Dapat</span>
                      <input type="text" value={formatInputIDR(newProd.product_bonus_value)} onChange={e => setNewProd({...newProd, product_bonus_value: parseRaw(e.target.value)})} className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-sm font-bold text-indigo-600 outline-none" placeholder="Nominal Rp" />
                    </div>
                  </div>
                </div>

                <button onClick={addProductFocus} className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-sm flex justify-center items-center gap-2 shadow-xl shadow-indigo-600/20"><Plus size={20}/> Pasang Produk</button>
              </div>

              <div className="mt-8 space-y-3">
                <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1 mb-3">Aktif ({activeProducts.length})</h5>
                {activeProducts.map(ap => (
                  <div key={ap.id} className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex items-center justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-800 text-sm truncate">{ap.focus_products?.product_name}</p>
                      <p className="text-[9px] font-black text-slate-500 mt-1">T: {formatInputIDR(ap.target_value)} | B: +{formatInputIDR(ap.product_bonus_value)}</p>
                    </div>
                    <button onClick={() => removeProduct(ap.id)} className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-100 rounded-xl"><X size={16}/></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}