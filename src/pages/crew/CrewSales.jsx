// File: src/pages/crew/CrewSales.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext } from 'react-router-dom';
import { 
  Receipt, Package, Save, Plus, Minus, 
  CheckCircle2, Clock, History, XCircle, Loader2 
} from 'lucide-react';

const CrewSales = () => {
  const { userProfile } = useOutletContext();
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const [history, setHistory] = useState([]);

  // State Form Utama
  const [formData, setFormData] = useState({
    report_date: new Date().toISOString().split('T')[0],
    shift: 'pagi',
    omzet: '',
    nota: ''
  });

  const [activeProducts, setActiveProducts] = useState([]);
  const [soldQty, setSoldQty] = useState({});
  const [shiftLoading, setShiftLoading] = useState(false);
  const todayStr = new Date().toISOString().split('T')[0];

  // --- HELPER FORMAT RIBUAN ---
  const formatRibuan = (val) => {
    if (!val) return '';
    const raw = val.toString().replace(/[^0-9]/g, '');
    return raw.replace(/\B(?=(\d{3})+(?!\d))/g, "."); 
  };

  const handleNumberInput = (e, field) => {
    const rawValue = e.target.value.replace(/[^0-9]/g, '');
    setFormData({ ...formData, [field]: rawValue });
  };

  const fetchActiveProducts = useCallback(async () => {
    const month = new Date().toISOString().slice(0, 7);
    const { data } = await supabase
      .from('branch_active_products')
      .select(`product_id, product_bonus_value, focus_products(id, product_name)`)
      .eq('branch_id', userProfile.branch_id)
      .eq('period_month', month);

    if (data) {
      const products = data.map(item => ({
        id: item.product_id,
        product_name: item.focus_products?.product_name,
        bonus_per_qty: item.product_bonus_value
      })).filter(p => p.id);
      setActiveProducts(products);
      
      let initialQty = {};
      products.forEach(p => initialQty[p.id] = 0);
      setSoldQty(initialQty);
    }
  }, [userProfile]);

  const fetchReportHistory = useCallback(async () => {
    const month = new Date().toISOString().slice(0, 7);
    const startDate = `${month}-01`;
    
    const { data } = await supabase
      .from('daily_reports')
      .select('*')
      .eq('crew_id', userProfile.id)
      .gte('report_date', startDate)
      .order('report_date', { ascending: false });

    if (data) setHistory(data);
    setLoading(false);
  }, [userProfile]);

  const fetchShiftForDate = useCallback(async (dateValue) => {
    if (!userProfile?.id || !dateValue) return;
    setShiftLoading(true);
    const { data, error } = await supabase
      .from('employee_schedules')
      .select('master_shifts(shift_name)')
      .eq('crew_id', userProfile.id)
      .eq('date', dateValue)
      .maybeSingle();

    if (error) {
      setFormData(prev => ({ ...prev, shift: '' }));
      setShiftLoading(false);
      return;
    }

    const shiftName = data?.master_shifts?.shift_name || '';
    setFormData(prev => ({ ...prev, shift: shiftName }));
    setShiftLoading(false);
  }, [userProfile]);

  useEffect(() => {
    if (userProfile) {
      fetchActiveProducts();
      fetchReportHistory();
      fetchShiftForDate(todayStr);
    }
  }, [userProfile, fetchActiveProducts, fetchReportHistory, fetchShiftForDate, todayStr]);

  const handleQtyChange = (id, amount) => {
    setSoldQty(prev => {
      const newQty = (prev[id] || 0) + amount;
      return { ...prev, [id]: newQty < 0 ? 0 : newQty };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.report_date !== todayStr) {
      alert('Tanggal laporan harus tanggal hari ini.');
      return;
    }
    if (!formData.shift) {
      alert('Tidak ada jadwal shift untuk tanggal ini. Hubungi admin untuk set jadwal.');
      return;
    }
    setIsSubmitting(true);

    try {
      const reportPayload = {
        crew_id: userProfile.id,
        branch_id: userProfile.branch_id,
        report_date: formData.report_date,
        omzet_amount: parseFloat(formData.omzet) || 0,
        nota_count: parseInt(formData.nota) || 0,
        status: 'pending'
      };

      const { data: reportData, error: reportError } = await supabase
        .from('daily_reports')
        .insert([reportPayload])
        .select().single();

      if (reportError) throw reportError;

      const soldItems = activeProducts.filter(p => soldQty[p.id] > 0);
      if (soldItems.length > 0 && reportData) {
        const productPayload = soldItems.map(p => ({
          report_id: reportData.id,
          product_id: p.id,
          qty_sold: soldQty[p.id]
        }));
        await supabase.from('daily_product_sales').insert(productPayload);
      }

      setIsSuccess(true);
      fetchReportHistory();
      
      setTimeout(() => {
        setIsSuccess(false);
        setFormData({ ...formData, omzet: '', nota: '' });
        let resetQty = {};
        activeProducts.forEach(p => resetQty[p.id] = 0);
        setSoldQty(resetQty);
      }, 2000);

    } catch (error) {
      alert("Gagal kirim laporan: " + error.message);
    }
    setIsSubmitting(false);
  };

  if (loading) return <div className="p-10 text-center font-bold text-slate-400 text-sm animate-pulse">Memuat form laporan...</div>;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      
      {/* FORM INPUT SECTION */}
      <section className="space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl"><Receipt size={24} /></div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Lapor Shift</h1>
            <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-widest">Input Penjualan Harian</p>
          </div>
        </div>

        {isSuccess ? (
          <div className="bg-emerald-50 border border-emerald-200 p-8 rounded-3xl text-center animate-in zoom-in shadow-sm">
            <CheckCircle2 className="mx-auto text-emerald-500 mb-3" size={48} />
            <p className="font-bold text-emerald-800 text-lg">Laporan Terkirim!</p>
            <p className="text-sm text-emerald-600 mt-1">Terima kasih atas kerja kerasmu hari ini.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Tanggal</label>
                  <input type="date" required min={todayStr} max={todayStr} value={formData.report_date} onChange={e => {
                    const nextDate = e.target.value;
                    setFormData(prev => ({ ...prev, report_date: nextDate }));
                    fetchShiftForDate(nextDate);
                  }} className="w-full px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Shift</label>
                  <input
                    type="text"
                    readOnly
                    value={shiftLoading ? 'Memuat shift...' : (formData.shift || 'Belum ada jadwal shift')}
                    className="w-full px-3 py-3 bg-slate-100 border border-slate-200 rounded-xl font-semibold text-slate-800 outline-none"
                  />
                </div>
              </div>
              
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Omzet Kasir (Rp)</label>
                <input 
                  type="text" 
                  inputMode="numeric"
                  required 
                  placeholder="0" 
                  value={formatRibuan(formData.omzet)} 
                  onChange={e => handleNumberInput(e, 'omzet')} 
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl font-bold text-xl text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" 
                />
              </div>
              
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Total Nota</label>
                <input 
                  type="text" 
                  inputMode="numeric"
                  required 
                  placeholder="0" 
                  value={formatRibuan(formData.nota)} 
                  onChange={e => handleNumberInput(e, 'nota')} 
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl font-bold text-xl text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" 
                />
              </div>
            </div>

            {/* PRODUK FOKUS */}
            <div className="bg-slate-900 p-5 rounded-2xl shadow-md space-y-4">
              <h3 className="font-bold text-white flex items-center gap-2 text-sm"><Package size={18} className="text-indigo-400"/> Lapor Produk Fokus</h3>
              {activeProducts.length === 0 ? (
                <p className="text-[10px] text-slate-400 text-center py-4 uppercase tracking-widest">Tidak ada promo aktif.</p>
              ) : (
                <div className="space-y-3">
                  {activeProducts.map(prod => (
                    <div key={prod.id} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-xl border border-slate-700">
                      <div className="flex-1 pr-2">
                        <p className="font-semibold text-slate-200 text-sm leading-tight">{prod.product_name}</p>
                        <p className="text-[10px] font-medium text-indigo-300 mt-0.5">Bonus: Rp {prod.bonus_per_qty?.toLocaleString('id-ID')}</p>
                      </div>
                      <div className="flex items-center gap-3 bg-slate-800 border border-slate-700 rounded-lg p-1">
                        <button type="button" onClick={() => handleQtyChange(prod.id, -1)} className="p-2 text-slate-400 hover:text-white active:scale-90 transition-transform"><Minus size={16}/></button>
                        <span className="w-4 text-center font-bold text-white text-sm">{soldQty[prod.id]}</span>
                        <button type="button" onClick={() => handleQtyChange(prod.id, 1)} className="p-2 text-indigo-400 hover:text-indigo-300 active:scale-90 transition-transform"><Plus size={16}/></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" disabled={isSubmitting} className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-600/20 active:scale-95 transition-all flex items-center justify-center gap-2 text-sm uppercase tracking-wider disabled:opacity-70">
              {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Save size={18}/>} 
              {isSubmitting ? 'Mengirim...' : 'Kirim Laporan'}
            </button>
          </form>
        )}
      </section>

      {/* HISTORY SECTION */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <History size={18} className="text-slate-500" />
          <h2 className="text-sm font-bold text-slate-800">Riwayat Laporan (Bulan Ini)</h2>
        </div>

        <div className="space-y-3">
          {history.length === 0 ? (
            <div className="p-6 text-center bg-white rounded-2xl border border-slate-200">
              <p className="text-xs font-medium text-slate-500">Belum ada laporan terkirim.</p>
            </div>
          ) : (
            history.map(item => (
              <div key={item.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl ${
                    item.status === 'approved' ? 'bg-emerald-50 text-emerald-600' : 
                    item.status === 'pending' ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'
                  }`}>
                    {item.status === 'approved' ? <CheckCircle2 size={18}/> : 
                     item.status === 'pending' ? <Clock size={18}/> : <XCircle size={18}/>}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{new Date(item.report_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</p>
                    <p className="text-[11px] font-semibold text-slate-500 mt-0.5">Omzet: Rp {Number(item.omzet_amount).toLocaleString('id-ID')}</p>
                  </div>
                </div>
                
                <div className="text-right">
                   <span className={`text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md border ${
                     item.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
                     item.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                   }`}>
                     {item.status}
                   </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

    </div>
  );
};

export default CrewSales;