// File: src/pages/admin/AdminVerify.jsx
import toast from 'react-hot-toast';
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext } from 'react-router-dom';
import { 
  ClipboardCheck, Edit3, Save, X, 
  CheckCircle2, PackageSearch, XCircle, Loader2 
} from 'lucide-react';

const AdminVerify = () => {
  const { userProfile } = useOutletContext();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false); // Untuk loading saat klik tombol
  
  // State Edit
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({ omzet_amount: '', nota_count: '' });

  // --- HELPER FORMAT RIBUAN ---
  const formatRibuan = (val) => {
    if (val === null || val === undefined || val === '') return '';
    const raw = val.toString().replace(/[^0-9]/g, '');
    return raw.replace(/\B(?=(\d{3})+(?!\d))/g, "."); 
  };

  const handleNumberInput = (e, field) => {
    const rawValue = e.target.value.replace(/[^0-9]/g, '');
    setEditData({ ...editData, [field]: rawValue });
  };

  const fetchPendingReports = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Tarik laporan harian yang pending
      const { data: reportData } = await supabase
        .from('daily_reports')
        .select(`*, profiles(full_name)`)
        .eq('branch_id', userProfile.branch_id)
        .eq('status', 'pending')
        .order('report_date', { ascending: false });

      if (reportData && reportData.length > 0) {
        const reportIds = reportData.map(r => r.id);
        
        // 2. Tarik rincian produk fokus untuk semua laporan tersebut
        const { data: salesData } = await supabase
          .from('daily_product_sales')
          .select(`*, focus_products(product_name)`)
          .in('report_id', reportIds);

        // 3. Gabungkan data produk ke dalam masing-masing laporan
        const enriched = reportData.map(report => ({
          ...report,
          product_sales: salesData?.filter(s => s.report_id === report.id) || []
        }));
        setReports(enriched);
      } else {
        setReports([]);
      }
    } catch {
      toast.error("Gagal memuat data verifikasi.");
    }
    setLoading(false);
  }, [userProfile]);

  useEffect(() => {
    if (userProfile) fetchPendingReports();
  }, [fetchPendingReports, userProfile]);

  const handleVerify = async (id, isEdited = false) => {
    setIsProcessing(true);
    
    // PERBAIKAN: verified_by dihilangkan karena tidak ada di tabel
    const payload = isEdited 
      ? { 
          omzet_amount: parseFloat(editData.omzet_amount) || 0, 
          nota_count: parseInt(editData.nota_count) || 0, 
          status: 'approved'
        }
      : { status: 'approved' };

    const { error } = await supabase
      .from('daily_reports')
      .update(payload)
      .eq('id', id);

    if (!error) {
      setEditingId(null);
      await fetchPendingReports();
      toast.success(isEdited ? "Data dikoreksi & di-ACC!" : "Laporan berhasil di-ACC!"); 
    } else {
      toast.error("Gagal verifikasi: " + error.message);
    }
    setIsProcessing(false);
  };

  const handleReject = async (id) => {
    if (!window.confirm("Tolak laporan ini? Kru harus menginput ulang data shift mereka.")) return;
    setIsProcessing(true);
    
    // PERBAIKAN: verified_by dihilangkan
    const { error } = await supabase
      .from('daily_reports')
      .update({ status: 'rejected' }) 
      .eq('id', id);

    if (!error) {
      await fetchPendingReports();
      toast.success("Laporan ditolak.");
    } else {
      toast.error("Gagal memproses penolakan.");
    }
    setIsProcessing(false);
  };

  const startEdit = (report) => {
    setEditingId(report.id);
    setEditData({ 
      omzet_amount: report.omzet_amount.toString(), 
      nota_count: report.nota_count.toString() 
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      {/* HEADER */}
      <div className="flex items-center gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl"><ClipboardCheck size={24} /></div>
        <div>
          <h1 className="text-lg font-bold text-slate-900">Verifikasi Kasir</h1>
          <p className="text-xs text-slate-500 font-medium">Validasi & koreksi laporan kru</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-indigo-500" size={32} />
          <p className="font-semibold text-sm text-slate-500">Menyisir antrean laporan...</p>
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-white p-10 rounded-3xl border border-dashed border-slate-300 text-center shadow-sm">
          <CheckCircle2 size={48} className="mx-auto text-emerald-400 mb-4" />
          <p className="text-slate-800 font-bold text-lg">Semua Selesai!</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">Tidak ada laporan kru yang perlu di-ACC.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {reports.map((report) => (
            <div key={report.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col transition-all">
              <div className="p-5 md:p-6">
                <div className="flex justify-between items-start mb-5">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                      {new Date(report.report_date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}
                    </p>
                    <h3 className="font-bold text-slate-900 text-lg">{report.profiles?.full_name}</h3>
                  </div>
                  <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-amber-200 animate-pulse">Pending</span>
                </div>

                {editingId === report.id ? (
                  /* MODE EDIT (KOREKSI) */
                  <div className="grid grid-cols-2 gap-3 bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100">
                    <div>
                      <label className="text-[10px] font-bold text-indigo-600 uppercase mb-1.5 block">Koreksi Omzet</label>
                      <input 
                        type="text" 
                        inputMode="numeric"
                        value={formatRibuan(editData.omzet_amount)} 
                        onChange={e => handleNumberInput(e, 'omzet_amount')} 
                        className="w-full bg-white border border-indigo-200 rounded-xl px-3 py-2.5 font-bold text-indigo-900 outline-none focus:ring-2 focus:ring-indigo-500 text-sm" 
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-indigo-600 uppercase mb-1.5 block">Koreksi Nota</label>
                      <input 
                        type="text" 
                        inputMode="numeric"
                        value={formatRibuan(editData.nota_count)} 
                        onChange={e => handleNumberInput(e, 'nota_count')} 
                        className="w-full bg-white border border-indigo-200 rounded-xl px-3 py-2.5 font-bold text-indigo-900 outline-none focus:ring-2 focus:ring-indigo-500 text-sm" 
                      />
                    </div>
                  </div>
                ) : (
                  /* MODE VIEW (TAMPILAN BIASA) */
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Omzet Laporan</p>
                      <p className="font-bold text-slate-900 text-base">Rp {Number(report.omzet_amount).toLocaleString('id-ID')}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Total Nota</p>
                      <p className="font-bold text-slate-900 text-base">{report.nota_count} Pcs</p>
                    </div>
                  </div>
                )}

                {/* RINCIAN PRODUK FOKUS */}
                <div className="mt-5 pt-4 border-t border-slate-100">
                   <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 mb-3">
                     <PackageSearch size={14} className="text-amber-500"/> Klaim Produk Fokus
                   </h4>
                   {report.product_sales.length === 0 ? (
                     <p className="text-xs text-slate-400 font-medium bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">Tidak ada klaim produk fokus.</p>
                   ) : (
                     <div className="space-y-2">
                       {report.product_sales.map((ps, idx) => (
                         <div key={idx} className="flex justify-between items-center bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100">
                           <span className="text-xs font-semibold text-slate-700">{ps.focus_products?.product_name}</span>
                           <span className="text-xs font-bold bg-white text-indigo-600 px-2.5 py-1 rounded-lg border border-slate-200 shadow-sm">{ps.qty_sold} Pcs</span>
                         </div>
                       ))}
                     </div>
                   )}
                </div>
              </div>

              {/* ACTION BUTTONS (MOBILE OPTIMIZED) */}
              <div className="flex border-t border-slate-100 bg-slate-50 p-3 gap-2">
                {editingId === report.id ? (
                  <>
                    <button 
                      onClick={() => setEditingId(null)} 
                      disabled={isProcessing}
                      className="flex-1 py-3 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <X size={16} /> Batal
                    </button>
                    <button 
                      onClick={() => handleVerify(report.id, true)} 
                      disabled={isProcessing}
                      className="flex-1 py-3 text-xs font-bold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-md shadow-indigo-200 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 active:scale-95"
                    >
                      {isProcessing ? <Loader2 size={16} className="animate-spin"/> : <Save size={16} />} Simpan ACC
                    </button>
                  </>
                ) : (
                  <>
                    <button 
                      onClick={() => handleReject(report.id)} 
                      disabled={isProcessing}
                      className="flex-1 py-3.5 text-[10px] font-bold uppercase tracking-wider text-rose-600 bg-white border border-rose-100 rounded-xl hover:bg-rose-50 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <XCircle size={16} /> Tolak
                    </button>
                    <button 
                      onClick={() => startEdit(report)} 
                      disabled={isProcessing}
                      className="flex-1 py-3.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-white border border-indigo-100 rounded-xl hover:bg-indigo-50 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <Edit3 size={16} /> Koreksi
                    </button>
                    <button 
                      onClick={() => handleVerify(report.id)} 
                      disabled={isProcessing}
                      className="flex-1 py-3.5 text-[10px] font-bold uppercase tracking-wider text-white bg-emerald-500 rounded-xl hover:bg-emerald-600 shadow-md shadow-emerald-200 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 active:scale-95"
                    >
                      <CheckCircle2 size={16} /> ACC
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminVerify;