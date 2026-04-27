// File: src/pages/crew/CrewReview.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext } from 'react-router-dom';
import { MessageSquare, Star, User, Send, CheckCircle2, Search } from 'lucide-react';

const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';

const CrewReview = () => {
  const { userProfile } = useOutletContext();
  const [colleagues, setColleagues] = useState([]);
  const [reviewedIds, setReviewedIds] = useState([]); // State untuk nampung ID teman yang udah dinilai
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // State untuk proses review
  const [selectedColleague, setSelectedColleague] = useState(null);
  const [score, setScore] = useState(5);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const fetchColleaguesAndHistory = useCallback(async () => {
    setLoading(true);
    const currentPeriod = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

    // 1. Ambil daftar kru lain di cabang yang sama
    const { data: crewsData } = await supabase
      .from('profiles')
      .select(PROFILE_FIELDS)
      .eq('branch_id', userProfile.branch_id)
      .eq('is_active', true)
      .neq('id', userProfile.id) // Jangan nampil diri sendiri
      .in('role', ['crew', 'admin_toko']);

    // 2. Ambil data review yang SUDAH DILAKUKAN kru ini pada bulan ini
    const { data: historyData } = await supabase
      .from('addon_peer_reviews')
      .select('reviewee_id')
      .eq('reviewer_id', userProfile.id)
      .eq('period_month', currentPeriod);

    if (crewsData) setColleagues(crewsData);
    if (historyData) {
      // Simpan ID teman-teman yang udah dinilai ke dalam array
      const ids = historyData.map(h => h.reviewee_id);
      setReviewedIds(ids);
    }
    
    setLoading(false);
  }, [userProfile]);

  useEffect(() => {
    if (userProfile) fetchColleaguesAndHistory();
  }, [fetchColleaguesAndHistory, userProfile]);

  const handleSubmitReview = async () => {
    if (!selectedColleague) return;
    setIsSubmitting(true);

    const currentPeriod = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

    const payload = {
      reviewer_id: userProfile.id,
      reviewee_id: selectedColleague.id,
      score: score,
      period_month: currentPeriod
    };

    const { error } = await supabase.from('addon_peer_reviews').insert([payload]);

    if (!error) {
      setIsSuccess(true);
      
      // Update state lokal biar nama temennya langsung tergembok
      setReviewedIds(prev => [...prev, selectedColleague.id]);

      setTimeout(() => {
        setIsSuccess(false);
        setSelectedColleague(null);
        setScore(5); // Reset bintang ke 5
      }, 2500);
    } else {
      alert("Gagal mengirim review: " + error.message);
    }
    setIsSubmitting(false);
  };

  const filteredColleagues = colleagues.filter(c => 
    c.full_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-in zoom-in duration-300">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-emerald-100">
          <CheckCircle2 size={40} />
        </div>
        <h2 className="text-2xl font-black text-slate-800 italic">Review Terkirim!</h2>
        <p className="text-slate-500 mt-2 text-center max-w-xs font-medium text-sm">Terima kasih sudah memberikan penilaian objektif untuk rekan kerjamu.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-purple-100 text-purple-600 rounded-xl"><MessageSquare size={24} /></div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">Review Rekan</h1>
          <p className="text-xs text-slate-500 font-medium">Beri apresiasi untuk teman kerja bulan ini</p>
        </div>
      </div>

      {!selectedColleague ? (
        <>
          {/* SEARCH BAR */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Cari nama teman..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-100 rounded-2xl shadow-sm outline-none focus:ring-2 focus:ring-purple-500 transition-all text-sm font-bold text-slate-700"
            />
          </div>

          {/* LIST COLLEAGUES */}
          <div className="grid grid-cols-1 gap-3">
            {loading ? (
              <p className="text-center text-slate-400 py-10 font-black italic">Memuat daftar teman...</p>
            ) : filteredColleagues.length === 0 ? (
              <p className="text-center text-slate-400 py-10 font-bold">Tidak ada rekan kerja ditemukan.</p>
            ) : (
              filteredColleagues.map(crew => {
                const hasReviewed = reviewedIds.includes(crew.id); // Cek apakah sudah dinilai

                return (
                  <button 
                    key={crew.id} 
                    onClick={() => !hasReviewed && setSelectedColleague(crew)} // Kunci tombol kalau sudah
                    disabled={hasReviewed}
                    className={`bg-white p-4 rounded-3xl shadow-sm border flex items-center justify-between transition-all group ${
                      hasReviewed ? 'border-slate-100 opacity-60 cursor-not-allowed bg-slate-50' : 'border-slate-100 hover:border-purple-300 hover:shadow-md cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                        hasReviewed ? 'bg-slate-200 text-slate-400' : 'bg-slate-100 text-slate-400 group-hover:bg-purple-100 group-hover:text-purple-600'
                      }`}>
                        <User size={24} />
                      </div>
                      <div className="text-left">
                        <p className={`font-bold text-sm ${hasReviewed ? 'text-slate-500' : 'text-slate-800'}`}>{crew.full_name}</p>
                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mt-0.5">{crew.role.replace('_', ' ')}</p>
                      </div>
                    </div>
                    
                    {/* Indikator Status */}
                    {hasReviewed ? (
                      <span className="text-[9px] font-black bg-emerald-100 text-emerald-600 px-3 py-1.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                        <CheckCircle2 size={12}/> Selesai
                      </span>
                    ) : (
                      <Star className="text-slate-200 group-hover:text-amber-400 transition-colors" size={24} />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </>
      ) : (
        /* FORM REVIEW */
        <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-8 animate-in zoom-in-95 duration-200">
          <div className="text-center">
            <div className="w-20 h-20 bg-purple-100 text-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <User size={40} />
            </div>
            <h2 className="text-xl font-black text-slate-800">{selectedColleague.full_name}</h2>
            <p className="text-xs text-slate-500 font-medium mt-1">Seberapa puas kamu bekerja dengan dia bulan ini?</p>
          </div>

          {/* STAR RATING */}
          <div className="flex justify-center gap-2 bg-slate-50 py-6 rounded-3xl border border-slate-100">
            {[1, 2, 3, 4, 5].map((num) => (
              <button 
                key={num} 
                onClick={() => setScore(num)}
                className={`p-2 transition-all transform active:scale-125 hover:scale-110 ${score >= num ? 'text-amber-400 drop-shadow-md' : 'text-slate-200'}`}
              >
                <Star size={44} fill={score >= num ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
          <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">
            {score === 1 && "Sangat Buruk"}
            {score === 2 && "Buruk"}
            {score === 3 && "Cukup Baik"}
            {score === 4 && "Sangat Baik"}
            {score === 5 && "Luar Biasa Membantu"}
          </p>

          <div className="grid grid-cols-2 gap-3 pt-4">
            <button 
              onClick={() => setSelectedColleague(null)}
              className="py-4 bg-slate-100 text-slate-600 font-black rounded-2xl text-xs uppercase tracking-widest"
            >
              Batal
            </button>
            <button 
              onClick={handleSubmitReview}
              disabled={isSubmitting}
              className="py-4 bg-purple-600 hover:bg-purple-700 text-white font-black rounded-2xl shadow-xl shadow-purple-600/20 text-xs uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              {isSubmitting ? 'MENGIRIM...' : <><Send size={16} /> KIRIM NILAI</>}
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default CrewReview;