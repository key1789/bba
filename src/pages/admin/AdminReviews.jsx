// File: src/pages/admin/AdminReviews.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext } from 'react-router-dom';
import { Star, Send, User, MessageSquareText, Users, Loader2, CheckCircle2, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';

const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';

const AdminReviews = () => {
  const { userProfile } = useOutletContext();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [crews, setCrews] = useState([]);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const [rating, setRating] = useState(5);
  const [formData, setFormData] = useState({ crew_id: '', customer_name: '', review_text: '' });

  const fetchCrews = useCallback(async () => {
    setFetching(true);
    const { data } = await supabase
      .from('profiles')
      .select(PROFILE_FIELDS)
      .eq('branch_id', userProfile.branch_id)
      .in('role', ['crew', 'admin_toko']);
    
    if (data) setCrews(data);
    setFetching(false);
  }, [userProfile]);

  useEffect(() => {
    if (userProfile) fetchCrews();
  }, [fetchCrews, userProfile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.crew_id) return toast.error("Pilih karyawan yang dinilai!");
    setIsSubmitting(true);

    const payload = {
      branch_id: userProfile.branch_id,
      crew_id: formData.crew_id,
      input_by: userProfile.id,
      date: new Date().toISOString().split('T')[0],
      rating: rating,
      review_text: formData.review_text
    };

    const { error } = await supabase.from('addon_customer_reviews').insert([payload]);

    if (!error) {
      setIsSuccess(true);
      setFormData({ crew_id: '', customer_name: '', review_text: '' });
      setRating(5);
    } else {
      toast.error("Gagal menyimpan ulasan.");
    }
    setIsSubmitting(false);
  };

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-in zoom-in duration-300 px-6">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6 shadow-sm border border-emerald-200">
          <CheckCircle2 size={40} />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 text-center">Ulasan Disimpan!</h2>
        <p className="text-slate-500 mt-2 text-center max-w-xs font-medium text-sm">Masukan pelanggan berhasil dikaitkan ke performa karyawan.</p>
        <button 
          onClick={() => setIsSuccess(false)} 
          className="mt-8 text-indigo-600 hover:text-indigo-700 font-bold text-sm flex items-center gap-2 transition-colors"
        >
          <RotateCcw size={16} /> Input Ulasan Lain
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      {/* HEADER */}
      <div className="flex items-center gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="p-2.5 bg-amber-100 text-amber-600 rounded-xl"><Star size={24} /></div>
        <div>
          <h1 className="text-lg font-bold text-slate-900">Ulasan Pelanggan</h1>
          <p className="text-xs text-slate-500 font-medium">Input apresiasi pelanggan harian</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* PEMILIHAN KRU */}
          <div>
            <label className="flex items-center gap-2 text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-3 ml-1">
              <Users size={14} className="text-indigo-500" /> Karyawan yang Dinilai
            </label>
            <div className="relative group">
              <select 
                required
                value={formData.crew_id} 
                onChange={e => setFormData({...formData, crew_id: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 appearance-none transition-all"
              >
                <option value="">-- Pilih Nama Karyawan --</option>
                {crews.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-hover:text-indigo-500 transition-colors font-bold text-lg">↓</div>
            </div>
          </div>

          {/* RATING BINTANG */}
          <div className="flex flex-col items-center py-6 bg-slate-50 rounded-2xl border border-slate-100">
             <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-4">Rating dari Pelanggan</p>
             <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button 
                  key={num} 
                  type="button" 
                  onClick={() => setRating(num)} 
                  className={`transition-all transform active:scale-125 ${rating >= num ? 'text-amber-400' : 'text-slate-200 hover:text-slate-300'}`}
                >
                  <Star size={44} fill={rating >= num ? "currentColor" : "none"} strokeWidth={2} />
                </button>
              ))}
             </div>
             <p className="text-[10px] font-bold text-amber-600 uppercase mt-4 tracking-widest">
               {rating === 5 ? 'Luar Biasa' : rating === 4 ? 'Sangat Puas' : rating === 3 ? 'Cukup Puas' : rating === 2 ? 'Kurang Puas' : 'Kecewa'}
             </p>
          </div>

          <div className="space-y-4">
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                <User size={18} />
              </div>
              <input 
                type="text" 
                placeholder="Nama Pelanggan (Opsional)" 
                value={formData.customer_name} 
                onChange={e => setFormData({...formData, customer_name: e.target.value})} 
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-sm outline-none focus:ring-2 focus:ring-amber-500 transition-all text-slate-800" 
              />
            </div>

            <div className="relative">
              <div className="absolute left-4 top-4 text-slate-400">
                <MessageSquareText size={18} />
              </div>
              <textarea 
                rows="4" 
                required 
                placeholder="Apa kata pelanggan tentang pelayanan karyawan ini?..." 
                value={formData.review_text} 
                onChange={e => setFormData({...formData, review_text: e.target.value})} 
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-xl font-medium text-sm leading-relaxed outline-none focus:ring-2 focus:ring-amber-500 resize-none transition-all text-slate-800"
              ></textarea>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting || fetching} 
            className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-lg shadow-slate-900/20 active:scale-95 transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-xs disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />} 
            {isSubmitting ? 'Mengirim Data...' : 'Simpan Ulasan'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminReviews;