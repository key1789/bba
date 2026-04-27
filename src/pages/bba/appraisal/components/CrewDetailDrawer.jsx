// File: src/pages/bba/appraisal/components/CrewDetailDrawer.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../../supabaseClient';
import { 
  X, Clock, Camera, MessageSquare, Star, 
  User, Award, AlertCircle, Info, Loader2,
  ChevronRight, Image as ImageIcon, ClipboardEdit
} from 'lucide-react';
import { formatIDR } from '../../../../utils/formatter';

const TabButton = ({ active, onClick, icon, label, count }) => {
  const IconComponent = icon;
  return (
  <button 
    onClick={onClick}
    className={`flex-1 flex flex-col items-center gap-1 py-3 border-b-2 transition-all ${
      active ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'
    }`}
  >
    <IconComponent size={18} />
    <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
    {count > 0 && <span className="text-[9px] bg-slate-100 px-1.5 rounded-full font-bold">{count}</span>}
  </button>
  );
};

export default function CrewDetailDrawer({ isOpen, onClose, crew, appraisal, calc, onAppraisalChange, periodMonth }) {
  // Jadikan 'accountability' sebagai tab pertama yang terbuka
  const [activeTab, setActiveTab] = useState('accountability');
  const [loading, setLoading] = useState(false);
  
  // State untuk data mentah
  const [rawData, setRawData] = useState({
    attendance: [],
    grooming: [],
    peerReviews: [],
    customerReviews: []
  });

  const toStoragePath = (value, bucket) => {
    if (!value) return null;
    if (!value.startsWith('http')) return value;
    const marker = `/${bucket}/`;
    const idx = value.indexOf(marker);
    if (idx === -1) return null;
    return value.slice(idx + marker.length);
  };

  const fetchRawReviewData = useCallback(async () => {
    setLoading(true);
    const [year, month] = periodMonth.split('-');
    const lastDay = new Date(year, month, 0).getDate();
    const start = `${periodMonth}-01`;
    const end = `${periodMonth}-${lastDay}`;

    try {
      const [att, gro, peer, cust] = await Promise.all([
        supabase.from('addon_attendance').select('*').eq('crew_id', crew.id).gte('date', start).lte('date', end).order('date', { ascending: false }),
        supabase.from('addon_grooming_logs').select('*').eq('crew_id', crew.id).gte('date', start).lte('date', end).order('date', { ascending: false }),
        supabase.from('addon_peer_reviews').select('*').eq('reviewee_id', crew.id).eq('period_month', periodMonth).order('created_at', { ascending: false }),
        supabase.from('addon_customer_reviews').select('*').eq('crew_id', crew.id).gte('date', start).lte('date', end).order('date', { ascending: false })
      ]);

      const attendanceWithSignedUrl = await Promise.all(
        (att.data || []).map(async (item) => {
          const rawSelfiePath = item.selfie_image_url || item.selfie_url;
          const objectPath = toStoragePath(rawSelfiePath, 'attendance');
          if (!objectPath) return item;
          const { data: signed, error } = await supabase.storage.from('attendance').createSignedUrl(objectPath, 60 * 60);
          if (error || !signed?.signedUrl) return item;
          return { ...item, selfie_image_url: signed.signedUrl, selfie_url: signed.signedUrl };
        })
      );

      const groomingWithSignedUrl = await Promise.all(
        (gro.data || []).map(async (item) => {
          const selfiePath = toStoragePath(item.selfie_image_url, 'grooming');
          const storePath = toStoragePath(item.store_image_url, 'grooming');
          const [selfieSigned, storeSigned] = await Promise.all([
            selfiePath ? supabase.storage.from('grooming').createSignedUrl(selfiePath, 60 * 60) : Promise.resolve({ data: null, error: null }),
            storePath ? supabase.storage.from('grooming').createSignedUrl(storePath, 60 * 60) : Promise.resolve({ data: null, error: null }),
          ]);
          return {
            ...item,
            selfie_image_url: selfieSigned.data?.signedUrl || item.selfie_image_url,
            store_image_url: storeSigned.data?.signedUrl || item.store_image_url,
          };
        })
      );

      setRawData({
        attendance: attendanceWithSignedUrl,
        grooming: groomingWithSignedUrl,
        peerReviews: peer.data || [],
        customerReviews: cust.data || []
      });
    } catch (error) {
      console.error("Gagal fetch data review:", error);
    }
    setLoading(false);
  }, [crew, periodMonth]);

  useEffect(() => {
    if (isOpen && crew?.id) {
      fetchRawReviewData();
    }
  }, [isOpen, crew, periodMonth, fetchRawReviewData]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex justify-end">
      {/* Overlay */}
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300" onClick={onClose} />
      
      {/* Drawer Content */}
      <div className="relative w-full max-w-2xl bg-slate-50 h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500">
        
        {/* HEADER */}
        <div className="bg-white p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center font-black text-xl shadow-inner">
              {crew?.full_name?.charAt(0)}
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-800 leading-tight">{crew?.full_name}</h3>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{crew?.role?.replace('_', ' ')}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:bg-rose-50 hover:text-rose-500 transition-all">
            <X size={20} />
          </button>
        </div>

        {/* ACCOUNTABILITY SUMMARY (CONTEXT) */}
        <div className="p-6 bg-white border-b border-slate-100 flex gap-4 shrink-0 overflow-x-auto custom-scrollbar">
          <div className="min-w-[140px] p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
            <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1">Bonus Engine</p>
            <p className="text-lg font-black text-emerald-700 leading-none">Rp {formatIDR(calc?.mainBonus || 0)}</p>
          </div>
          <div className="min-w-[140px] p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Status Target</p>
            <p className={`text-xs font-black uppercase ${calc?.isEligible ? 'text-emerald-600' : 'text-rose-500'}`}>
              {calc?.isEligible ? '🎯 Tembus Target' : '❌ Belum Tembus'}
            </p>
          </div>
        </div>

        {/* TABS SELECTOR */}
        <div className="bg-white px-6 flex border-b border-slate-100 shrink-0">
          <TabButton active={activeTab === 'accountability'} onClick={() => setActiveTab('accountability')} icon={Award} label="Detail" />
          <TabButton active={activeTab === 'attendance'} onClick={() => setActiveTab('attendance')} icon={Clock} label="Absen" count={rawData.attendance.length} />
          <TabButton active={activeTab === 'grooming'} onClick={() => setActiveTab('grooming')} icon={Camera} label="Grooming" count={rawData.grooming.length} />
          <TabButton active={activeTab === 'peer'} onClick={() => setActiveTab('peer')} icon={User} label="Peer" count={rawData.peerReviews.length} />
          <TabButton active={activeTab === 'customer'} onClick={() => setActiveTab('customer')} icon={Star} label="Customer" count={rawData.customerReviews.length} />
        </div>

        {/* TAB CONTENT (REVIEW AREA) */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar space-y-4">
          {loading ? (
            <div className="py-20 flex flex-col items-center text-slate-400">
              <Loader2 className="animate-spin mb-2" />
              <p className="text-xs font-bold uppercase tracking-widest">Menarik data mentah...</p>
            </div>
          ) : (
            <>
              {/* CONTENT: ACCOUNTABILITY */}
              {activeTab === 'accountability' && calc?.details && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                  
                  {/* TARGET UTAMA CABANG/KRU */}
                  <div className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden">
                    <div className="p-5 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500">Target Utama</h4>
                      <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase ${calc.isEligible ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                        {calc.isEligible ? '🎯 Target Tercapai' : '⚠️ Gagal Target'}
                      </span>
                    </div>
                    <div className="p-6 space-y-6">
                      {/* Omzet */}
                      <div>
                        <div className="flex justify-between mb-2">
                          <span className="text-xs font-bold text-slate-400 uppercase">Omzet Pribadi</span>
                          <span className="text-xs font-black text-slate-800">Rp {formatIDR(calc.details.omzet.actual)} / {formatIDR(calc.details.omzet.target)}</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full ${calc.details.omzet.isOk ? 'bg-emerald-500' : 'bg-rose-400'}`} style={{ width: `${Math.min((calc.details.omzet.actual / (calc.details.omzet.target || 1)) * 100, 100)}%` }} />
                        </div>
                      </div>
                      {/* Nota */}
                      <div>
                        <div className="flex justify-between mb-2">
                          <span className="text-xs font-bold text-slate-400 uppercase">Jumlah Nota</span>
                          <span className="text-xs font-black text-slate-800">{calc.details.nota.actual} / {calc.details.nota.target}</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full ${calc.details.nota.isOk ? 'bg-blue-500' : 'bg-slate-300'}`} style={{ width: `${Math.min((calc.details.nota.actual / (calc.details.nota.target || 1)) * 100, 100)}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RINCIAN PRODUK FOKUS */}
                  <div className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden">
                    <div className="p-5 bg-slate-50 border-b border-slate-100">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500">Penjualan Produk Fokus</h4>
                    </div>
                    <div className="divide-y divide-slate-50">
                      {calc.details.productBreakdown.map((p, i) => (
                        <div key={i} className="p-5 flex justify-between items-center">
                          <div>
                            <p className="text-sm font-black text-slate-800">{p.name}</p>
                            <p className="text-[10px] font-bold text-slate-400">Aktual: {p.actual} {p.unit} | Target: {p.target}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[9px] font-black text-indigo-500 uppercase">Bonus</p>
                            <p className="text-sm font-black text-slate-900">Rp {formatIDR(p.bonus)}</p>
                          </div>
                        </div>
                      ))}
                      {calc.details.productBreakdown.length === 0 && <p className="p-6 text-center text-xs text-slate-400 italic">Tidak ada produk fokus.</p>}
                    </div>
                  </div>

                  {/* REKAP KALKULASI AKHIR */}
                  <div className="p-6 bg-indigo-900 rounded-[2rem] text-white space-y-4">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-300">Rincian Bonus Accountability</h4>
                    <div className="space-y-2 text-sm font-medium">
                      <div className="flex justify-between opacity-70">
                        <span>Bonus Tembus Target (Flat)</span>
                        <span>Rp {formatIDR(calc.details.baseBonus)}</span>
                      </div>
                      <div className="flex justify-between opacity-70">
                        <span>Bonus Kelebihan Omzet</span>
                        <span>Rp {formatIDR(calc.details.omzet.bonus)}</span>
                      </div>
                      <div className="flex justify-between opacity-70">
                        <span>Bonus Produk Fokus</span>
                        <span>Rp {formatIDR(calc.details.totalProductBonus)}</span>
                      </div>
                      <div className="pt-2 border-t border-white/10 flex justify-between font-black text-emerald-400 text-lg">
                        <span>TOTAL BONUS</span>
                        <span>Rp {formatIDR(calc.mainBonus)}</span>
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* CONTENT: ATTENDANCE */}
              {activeTab === 'attendance' && (
                <div className="grid grid-cols-1 gap-3">
                  {rawData.attendance.length === 0 && <p className="text-center py-10 text-slate-400 text-xs italic">Data absen tidak ditemukan.</p>}
                  {rawData.attendance.map((item, i) => (
                    <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 flex justify-between items-center group">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.date}</p>
                        <p className="font-bold text-slate-700 text-sm">Masuk: {item.clock_in || '--:--'} • Keluar: {item.clock_out || '--:--'}</p>
                      </div>
                      <div className="text-right">
                        <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase ${item.late_minutes > 0 ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                          {item.late_minutes > 0 ? `Telat ${item.late_minutes}m` : 'On-Time'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* CONTENT: GROOMING */}
              {activeTab === 'grooming' && (
                <div className="grid grid-cols-2 gap-4">
                  {rawData.grooming.length === 0 && <p className="col-span-2 text-center py-10 text-slate-400 text-xs italic">Data grooming tidak ditemukan.</p>}
                  {rawData.grooming.map((item, i) => (
                    <div key={i} className="bg-white p-3 rounded-3xl border border-slate-100 space-y-3">
                      <div className="aspect-square bg-slate-100 rounded-2xl overflow-hidden relative group">
                        {item.selfie_image_url ? (
                           <img src={item.selfie_image_url} className="w-full h-full object-cover transition-transform group-hover:scale-110" alt="Grooming" />
                        ) : (
                           <div className="w-full h-full flex flex-col items-center justify-center text-slate-300"><ImageIcon size={32} /></div>
                        )}
                        <div className="absolute top-2 left-2 px-2 py-1 bg-black/50 backdrop-blur-md rounded-lg text-[9px] text-white font-bold">{item.date}</div>
                      </div>
                      <div className="flex justify-between items-center px-1">
                        <span className="text-[10px] font-black text-slate-400 uppercase">Rating BBA</span>
                        <div className="flex gap-0.5">
                          {[...Array(5)].map((_, idx) => <Star key={idx} size={10} className={idx < (item.bba_rating || 0) ? "fill-amber-400 text-amber-400" : "text-slate-200"} />)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* CONTENT: PEER REVIEW */}
              {activeTab === 'peer' && (
                <div className="space-y-3">
                  {rawData.peerReviews.length === 0 && <p className="text-center py-10 text-slate-400 text-xs italic">Belum ada review rekan kerja.</p>}
                  {rawData.peerReviews.map((item, i) => (
                    <div key={i} className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 flex gap-4">
                      <div className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center font-black shrink-0">{item.score}</div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-1">
                          <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Reviewer: {item.reviewer_id?.slice(0,8)}</p>
                          <p className="text-[9px] text-slate-400 italic">{new Date(item.created_at).toLocaleDateString()}</p>
                        </div>
                        <p className="text-sm text-slate-700 font-medium leading-relaxed italic">"{item.review_text || 'Tidak ada komentar.'}"</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* CONTENT: CUSTOMER REVIEW */}
              {activeTab === 'customer' && (
                <div className="space-y-3">
                  {rawData.customerReviews.length === 0 && <p className="text-center py-10 text-slate-400 text-xs italic">Belum ada review pelanggan.</p>}
                  {rawData.customerReviews.map((item, i) => (
                    <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 flex gap-4">
                      <div className="w-10 h-10 bg-amber-50 text-amber-500 rounded-xl flex items-center justify-center font-black shrink-0 border border-amber-100"><Star size={18} className="fill-amber-500" /></div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-1">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rating: {item.rating}/5</p>
                          <p className="text-[9px] text-slate-400 italic">{item.date}</p>
                        </div>
                        <p className="text-sm text-slate-700 font-medium leading-relaxed">"{item.review_text || 'Tidak ada ulasan teks.'}"</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* --- FORM VONIS (STICKY BOTTOM) --- */}
        <div className="p-6 bg-white border-t border-slate-200 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] shrink-0">
          <div className="grid grid-cols-2 gap-4 mb-4">
            {/* Input Nilai Score */}
            <div className="p-4 bg-slate-900 rounded-3xl text-white">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-2">Final Attitude Score</label>
              <div className="flex items-center gap-3">
                <ClipboardEdit size={24} className="text-indigo-400" />
                <input 
                  type="number" 
                  max="100" min="0"
                  value={appraisal?.attitude_score || ''}
                  onChange={(e) => onAppraisalChange(crew.id, 'attitude_score', parseInt(e.target.value))}
                  placeholder="0-100"
                  className="bg-transparent text-2xl font-black outline-none w-full border-b border-white/10 focus:border-indigo-400 transition-all"
                />
              </div>
            </div>

            {/* Input Penyesuaian Rp */}
            <div className="p-4 bg-white border-2 border-slate-100 rounded-3xl">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-2">Bonus/Potongan Add-on</label>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-slate-400">Rp</span>
                <input 
                  type="text" 
                  value={appraisal?.bba_adjustment || ''}
                  onChange={(e) => onAppraisalChange(crew.id, 'bba_adjustment', e.target.value)}
                  placeholder="Gunakan - untuk potongan"
                  className="bg-transparent text-xl font-black outline-none w-full text-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Input Catatan Panjang */}
          <div className="mb-6">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">Kesimpulan & Evaluasi Admin (BBA Notes)</label>
            <textarea 
              rows="3"
              value={appraisal?.bba_notes || ''}
              onChange={(e) => onAppraisalChange(crew.id, 'bba_notes', e.target.value)}
              placeholder="Berikan alasan penilaian di sini... (Contoh: Absen telat 3x, Grooming konsisten rapi)"
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all resize-none"
            />
          </div>

          <button 
            onClick={onClose}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-xl shadow-indigo-600/20"
          >
            Selesai Review & Simpan Data
          </button>
        </div>

      </div>
    </div>
  );
}