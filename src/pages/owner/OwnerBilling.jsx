// File: src/pages/owner/OwnerBilling.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext } from 'react-router-dom';
import { 
  CreditCard, Calendar, CheckCircle2, 
  Clock, AlertCircle, Receipt, Download, Loader2 
} from 'lucide-react';

const OwnerBilling = () => {
  const { userProfile } = useOutletContext();
  const [billings, setBillings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBillings = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('billings')
        .select('*')
        .eq('owner_id', userProfile.id)
        .order('year', { ascending: false })
        .order('month', { ascending: false });

      if (error) throw error;
      setBillings(data || []);
    } catch (err) {
      console.error("Gagal menarik data billing:", err);
    } finally {
      setLoading(false);
    }
  }, [userProfile]);

  useEffect(() => {
    if (userProfile?.id) fetchBillings();
  }, [fetchBillings, userProfile]);

  const getMonthName = (monthNumber) => {
    const date = new Date();
    date.setMonth(monthNumber - 1);
    return date.toLocaleString('id-ID', { month: 'long' });
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500 pb-24">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 flex items-center gap-3 italic">
            <CreditCard className="text-indigo-600" size={28} /> Billing & Tagihan
          </h1>
          <p className="text-slate-500 mt-1 font-medium">Rekapitulasi biaya operasional BBA bulanan Anda.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Loader2 className="animate-spin mb-2" size={32} />
          <p className="font-black italic uppercase tracking-widest text-xs">Menyusun invoice...</p>
        </div>
      ) : billings.length === 0 ? (
        <div className="bg-white p-12 rounded-[2.5rem] border border-dashed border-slate-200 text-center shadow-sm">
          <Receipt size={48} className="mx-auto text-slate-200 mb-4" />
          <p className="text-slate-500 font-bold">Belum ada catatan tagihan.</p>
          <p className="text-[10px] text-slate-400 mt-1 uppercase font-black tracking-widest">Data tagihan akan muncul setelah periode appraisal berakhir.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {billings.map((bill) => (
            <div key={bill.id} className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col md:flex-row items-center p-6 gap-6 hover:shadow-md transition-shadow">
              
              {/* Periode */}
              <div className="flex flex-row md:flex-col items-center md:items-start gap-4 md:gap-1 min-w-[150px]">
                <div className="p-3 bg-slate-900 text-white rounded-2xl">
                  <Calendar size={20} />
                </div>
                <div>
                  <h3 className="font-black text-slate-800 italic leading-tight">{getMonthName(bill.month)}</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{bill.year}</p>
                </div>
              </div>

              {/* Nominal */}
              <div className="flex-1 text-center md:text-left">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Tagihan</p>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  Rp {Number(bill.amount).toLocaleString('id-ID')}
                </h2>
              </div>

              {/* Status */}
              <div className="flex flex-col items-center md:items-end gap-3 min-w-[150px]">
                <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 border ${
                  bill.status?.toLowerCase() === 'paid' || bill.status?.toLowerCase() === 'lunas'
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                    : 'bg-amber-50 text-amber-600 border-amber-100'
                }`}>
                  {bill.status?.toLowerCase() === 'paid' || bill.status?.toLowerCase() === 'lunas' 
                    ? <><CheckCircle2 size={12}/> Lunas</> 
                    : <><Clock size={12}/> Menunggu Pembayaran</>
                  }
                </span>
                
                <p className="text-[9px] text-slate-400 font-bold italic">
                  Invoice tgl: {new Date(bill.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </div>

              {/* Action */}
              <button className="p-3 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-2xl transition-all">
                <Download size={20} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* FOOTER INFO */}
      <div className="bg-indigo-50 rounded-3xl p-6 border border-indigo-100 flex items-start gap-4">
        <AlertCircle className="text-indigo-600 shrink-0 mt-0.5" size={20} />
        <div>
          <h4 className="font-black text-indigo-900 text-xs uppercase tracking-widest mb-1">Informasi Pembayaran</h4>
          <p className="text-[11px] text-indigo-800 leading-relaxed font-medium italic">
            Tagihan ini mencakup biaya jasa BBA, penggunaan add-on, dan distribusi bonus karyawan sesuai kesepakatan. Silakan hubungi tim BBA jika terdapat ketidaksesuaian data.
          </p>
        </div>
      </div>

    </div>
  );
};

export default OwnerBilling;