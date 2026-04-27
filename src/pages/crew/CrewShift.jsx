// File: src/pages/crew/CrewShift.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext } from 'react-router-dom';
import { 
  Clock, Send, Calendar, ArrowRightLeft,
  CheckCircle2, Loader2, History, XCircle, Camera 
} from 'lucide-react';
import toast from 'react-hot-toast';

const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';

const CrewShift = () => {
  const { userProfile } = useOutletContext();
  const [activeTab, setActiveTab] = useState('absen'); // 'absen', 'izin', 'tukar'
  
  const [loading, setLoading] = useState(true);
  const [todayShift, setTodayShift] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- STATE SELFIE ABSEN ---
  const [selfieFile, setSelfieFile] = useState(null);

  // --- STATE IZIN & TUKAR SHIFT ---
  const [leaveForm, setLeaveForm] = useState({ type: 'sakit', start_date: '', end_date: '', reason: '' });
  const [leaveHistory, setLeaveHistory] = useState([]);
  const [myUpcomingShifts, setMyUpcomingShifts] = useState([]);
  const [colleagues, setColleagues] = useState([]);
  const [exchangeForm, setExchangeForm] = useState({ my_schedule_id: '', target_id: '' });

  const safeRevokeObjectUrl = useCallback((url) => {
    if (!url) return;
    // Delay revoke to avoid blob preview race in browser.
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }, []);

  // Cleanup memori untuk preview foto
  useEffect(() => {
    return () => {
      safeRevokeObjectUrl(selfieFile?.previewUrl);
    };
  }, [safeRevokeObjectUrl, selfieFile]);

  // Jam Digital Realtime
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    const today = new Date().toISOString().split('T')[0];
    try {
      // 1. Cek Jadwal Hari Ini
      const { data: schedData } = await supabase.from('employee_schedules').select(`id, date, master_shifts(*)`).eq('crew_id', userProfile.id).eq('date', today).maybeSingle();
      if (schedData) setTodayShift(schedData.master_shifts);

      // 2. Cek Status Absen Hari Ini
      const { data: attData } = await supabase.from('addon_attendance').select('*').eq('crew_id', userProfile.id).eq('date', today).maybeSingle();
      setTodayAttendance(attData);

      // 3. Tarik Riwayat Izin
      const { data: lHistory } = await supabase.from('leave_requests').select('*').eq('crew_id', userProfile.id).order('created_at', { ascending: false }).limit(5);
      if (lHistory) setLeaveHistory(lHistory);

      // 4. Tarik Jadwal Kedepan (Buat Tukar Shift)
      const { data: nextShifts } = await supabase.from('employee_schedules').select(`id, date, master_shifts(shift_name)`).eq('crew_id', userProfile.id).gte('date', today).order('date');
      if (nextShifts) setMyUpcomingShifts(nextShifts);

      // 5. Tarik Daftar Teman Satu Cabang
      const { data: team } = await supabase
        .from('profiles')
        .select(PROFILE_FIELDS)
        .eq('branch_id', userProfile.branch_id)
        .eq('is_active', true)
        .neq('id', userProfile.id)
        .in('role', ['crew', 'admin_toko']);
      if (team) setColleagues(team);
    } catch (err) { 
      console.error(err); 
    }
    setLoading(false);
  }, [userProfile]);

  useEffect(() => {
    if (userProfile) fetchAllData();
  }, [fetchAllData, userProfile]);

  // --- FUNGSI TANGKAP FOTO ---
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      safeRevokeObjectUrl(selfieFile?.previewUrl);
      setSelfieFile({ file, previewUrl: URL.createObjectURL(file) });
    }
  };

  // --- FUNGSI CLOCK IN (MASUK) DENGAN FOTO ---
  const handleClockIn = async () => {
    if (!todayShift) return toast.error("Tidak ada jadwal hari ini!");
    if (!selfieFile) return toast.error("Wajib foto selfie di area apotek!");
    if (!userProfile?.branch_id) return toast.error("Profil akun belum terhubung ke cabang. Hubungi admin.");
    
    setIsSubmitting(true);
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const monthStr = todayStr.slice(0, 7);

    try {
      // 1. Upload Foto ke Bucket 'attendance'
      const fileExt = selfieFile.file.name.split('.').pop();
      const fileName = `${userProfile.branch_id}/${userProfile.id}/${monthStr}/clockin_${Date.now()}.${fileExt}`;

      let uploadedPath = null;
      const { error: uploadError } = await supabase.storage
        .from('attendance')
        .upload(fileName, selfieFile.file);

      if (uploadError) {
        console.error("Storage Error:", uploadError);
        throw new Error("Gagal upload foto. Pastikan bucket 'attendance' sudah dibuat!");
      }
      uploadedPath = fileName;

      // 2. Kalkulasi Telat
      const [shiftH, shiftM] = todayShift.start_time.split(':');
      const shiftStartTime = new Date();
      shiftStartTime.setHours(parseInt(shiftH), parseInt(shiftM), 0);
      const lateMinutes = now > shiftStartTime ? Math.floor((now - shiftStartTime) / 60000) : 0;

      const attendancePayload = {
        crew_id: userProfile.id, 
        branch_id: userProfile.branch_id, 
        date: todayStr,
        shift_type: todayShift?.shift_name || null,
        clock_in: now.toTimeString().slice(0, 8),
        status: 'hadir', 
        late_minutes: lateMinutes,
        selfie_image_url: fileName // Simpan path object untuk signed URL
      };

      // 3. Insert ke Database Absensi
      let { error: dbError } = await supabase.from('addon_attendance').insert([attendancePayload]);
      if (dbError?.message?.includes("selfie_image_url")) {
        const legacyPayload = {
          ...attendancePayload,
          selfie_url: fileName
        };
        delete legacyPayload.selfie_image_url;
        const retry = await supabase.from('addon_attendance').insert([legacyPayload]);
        dbError = retry.error;
      }
      if (dbError?.message?.includes("selfie_url")) {
        // Final fallback: tetap simpan absensi tanpa kolom foto jika schema attendance belum sinkron.
        const minimalPayload = {
          crew_id: attendancePayload.crew_id,
          branch_id: attendancePayload.branch_id,
          date: attendancePayload.date,
          clock_in: attendancePayload.clock_in,
          status: attendancePayload.status,
          late_minutes: attendancePayload.late_minutes
        };
        const retryNoImage = await supabase.from('addon_attendance').insert([minimalPayload]);
        dbError = retryNoImage.error;
        if (!dbError) {
          toast('Absensi tersimpan, tapi kolom foto attendance belum sinkron di database.', { icon: '⚠️' });
        }
      }

      if (dbError) {
        await supabase.storage.from('attendance').remove([uploadedPath]);
        if (dbError.code === '23505') throw new Error('Kamu sudah absen hari ini.');
        if (dbError.code === '23502') throw new Error('Data profil belum lengkap (branch/user). Hubungi admin.');
        console.error('Attendance insert error:', dbError);
        throw new Error(dbError.message || dbError.details || 'Gagal menyimpan absensi.');
      }

      toast.success(lateMinutes > 0 ? `Berhasil absen! Terhitung telat ${lateMinutes} menit.` : "Berhasil masuk! Tepat waktu.");
      safeRevokeObjectUrl(selfieFile?.previewUrl);
      setSelfieFile(null); // Bersihkan foto dari layar
      fetchAllData();
    } catch (err) {
      toast.error("Gagal absen: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- FUNGSI CLOCK OUT (PULANG) ---
  const handleClockOut = async () => {
    setIsSubmitting(true);
    const todayStr = new Date().toISOString().split('T')[0];
    const { error } = await supabase
      .from('addon_attendance')
      .update({ clock_out: new Date().toLocaleTimeString('it-IT') })
      .eq('id', todayAttendance.id)
      .eq('crew_id', userProfile.id)
      .eq('date', todayStr);
    if (!error) {
      toast.success("Berhasil absen pulang! Hati-hati di jalan.");
      fetchAllData();
    } else {
      toast.error("Gagal absen pulang.");
    }
    setIsSubmitting(false);
  };

  // --- FUNGSI SUBMIT IZIN ---
  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const { error } = await supabase.from('leave_requests').insert([{
      crew_id: userProfile.id,
      type: leaveForm.type,
      start_date: leaveForm.start_date,
      end_date: leaveForm.end_date || leaveForm.start_date,
      reason: leaveForm.reason,
      status: 'pending'
    }]);

    if (!error) {
      toast.success("Pengajuan Izin berhasil dikirim ke Admin!");
      setLeaveForm({ type: 'sakit', start_date: '', end_date: '', reason: '' });
      fetchAllData();
    } else {
      toast.error("Gagal mengirim pengajuan: " + error.message);
    }
    setIsSubmitting(false);
  };

  // --- FUNGSI SUBMIT TUKAR SHIFT ---
  const handleRequestExchange = async (e) => {
    e.preventDefault();
    if (!exchangeForm.my_schedule_id || !exchangeForm.target_id) return toast.error("Pilih jadwal dan rekan yang valid!");
    setIsSubmitting(true);

    const selectedDate = myUpcomingShifts.find(s => s.id === exchangeForm.my_schedule_id).date;

    const { data: targetSched } = await supabase
      .from('employee_schedules')
      .select('id')
      .eq('crew_id', exchangeForm.target_id)
      .eq('date', selectedDate)
      .maybeSingle();

    if (!targetSched) {
      toast.error("Rekan tersebut sedang libur/tidak ada jadwal di tanggal yang sama.");
      setIsSubmitting(false);
      return;
    }

    const { error } = await supabase.from('shift_exchange_requests').insert([{
      requester_id: userProfile.id,
      target_id: exchangeForm.target_id,
      schedule_id_1: exchangeForm.my_schedule_id,
      schedule_id_2: targetSched.id,
      status: 'pending'
    }]);

    if (!error) {
      toast.success("Permintaan Tukar Shift berhasil dikirim ke Admin!");
      setExchangeForm({ my_schedule_id: '', target_id: '' });
    } else {
      toast.error("Gagal mengirim permintaan tukar.");
    }
    setIsSubmitting(false);
  };

  if (loading) return <div className="text-center py-20 text-slate-400 font-semibold text-sm animate-pulse">Menarik Data Jadwal...</div>;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      
      {/* TAB NAVIGATION */}
      <div className="flex bg-white p-1.5 rounded-xl shadow-sm border border-slate-200">
        {['absen', 'izin', 'tukar'].map(t => (
          <button key={t} onClick={() => setActiveTab(t)} className={`flex-1 py-2.5 text-[11px] font-bold rounded-lg transition-all uppercase tracking-wider ${activeTab === t ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:text-slate-700'}`}>
            {t === 'tukar' ? 'Tukar Shift' : t}
          </button>
        ))}
      </div>

      {/* ================= TAB 1: ABSENSI ================= */}
      {activeTab === 'absen' && (
        <div className="space-y-4 animate-in slide-in-from-left-4">
          {/* DIGITAL CLOCK */}
          <div className="bg-slate-900 rounded-3xl p-8 text-center text-white shadow-lg relative overflow-hidden">
             <div className="relative z-10">
               <p className="text-emerald-400 font-bold tracking-[0.2em] text-[10px] uppercase mb-1">Waktu Lokal</p>
               <h2 className="text-6xl font-bold tracking-tighter">{currentTime}</h2>
               <p className="text-slate-400 text-xs font-medium mt-1">{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
             </div>
             <Clock size={150} className="absolute -right-10 -bottom-10 text-white/5 rotate-12" />
          </div>

          {/* JADWAL HARI INI */}
          <div className={`p-5 rounded-2xl border transition-all flex items-center gap-4 ${todayShift ? 'bg-white border-slate-200 shadow-sm' : 'bg-slate-50 border-slate-200 opacity-70'}`}>
            <div className={`p-3 rounded-xl ${todayShift ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-200 text-slate-400'}`}>
              <Calendar size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Jadwal Hari Ini</p>
              <h4 className="font-bold text-slate-800 text-sm">{todayShift ? `${todayShift.shift_name} (${todayShift.start_time.substring(0,5)} - ${todayShift.end_time.substring(0,5)})` : 'Libur / Tidak Ada Jadwal'}</h4>
            </div>
          </div>

          {/* FORM CLOCK IN / OUT */}
          {!todayAttendance ? (
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
              <p className="text-xs font-bold text-slate-800 text-center uppercase tracking-widest">Verifikasi Kehadiran</p>
              
              {/* AREA FOTO SELFIE */}
              <div className="relative w-full aspect-square max-w-[250px] mx-auto rounded-2xl overflow-hidden border-2 border-dashed border-slate-200 bg-slate-50">
                {selfieFile ? (
                  <>
                    <img src={selfieFile.previewUrl} alt="Preview" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => {
                      safeRevokeObjectUrl(selfieFile?.previewUrl);
                      setSelfieFile(null);
                    }} className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-md text-white px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase">Ulangi</button>
                  </>
                ) : (
                  <label className="flex flex-col items-center justify-center w-full h-full hover:bg-emerald-50 transition-colors cursor-pointer group">
                    <Camera size={36} className="text-slate-300 group-hover:text-emerald-500 mb-3 transition-colors" />
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest group-hover:text-emerald-600">Ambil Selfie Toko</span>
                    <input type="file" accept="image/*" capture="user" className="hidden" onChange={handleFileChange} />
                  </label>
                )}
              </div>

              <button onClick={handleClockIn} disabled={isSubmitting || !todayShift || !selfieFile} className="w-full py-4 bg-emerald-600 text-white font-bold rounded-xl shadow-lg active:scale-95 disabled:opacity-50 transition-all uppercase tracking-widest text-xs flex items-center justify-center gap-2">
                {isSubmitting ? <Loader2 size={16} className="animate-spin"/> : <Clock size={16}/>}
                Clock In Sekarang
              </button>
            </div>
          ) : (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Masuk</p>
                  <p className="text-xl font-bold text-slate-800">{todayAttendance.clock_in.substring(0, 5)}</p>
                  {todayAttendance.late_minutes > 0 && <span className="text-[9px] font-bold text-rose-600 bg-rose-100 px-2 py-0.5 rounded mt-1 inline-block uppercase">Telat {todayAttendance.late_minutes}m</span>}
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Pulang</p>
                  <p className="text-xl font-bold text-slate-800">{todayAttendance.clock_out ? todayAttendance.clock_out.substring(0, 5) : '--:--'}</p>
                </div>
              </div>
              {!todayAttendance.clock_out && (
                <button onClick={handleClockOut} disabled={isSubmitting} className="w-full py-4 bg-rose-600 text-white font-bold rounded-xl shadow-lg active:scale-95 transition-all uppercase tracking-widest text-xs flex items-center justify-center gap-2">
                  {isSubmitting ? <Loader2 size={16} className="animate-spin"/> : <Clock size={16}/>} Clock Out (Pulang)
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: IZIN ================= */}
      {activeTab === 'izin' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <form onSubmit={handleSubmitLeave} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Jenis Pengajuan</label>
              <div className="grid grid-cols-3 gap-2">
                {['sakit', 'izin', 'cuti'].map(t => (
                  <button key={t} type="button" onClick={() => setLeaveForm({...leaveForm, type: t})} className={`py-2.5 text-xs font-bold rounded-lg border transition-all uppercase tracking-wider ${leaveForm.type === t ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Dari Tanggal</label>
                <input type="date" required value={leaveForm.start_date} onChange={e => setLeaveForm({...leaveForm, start_date: e.target.value})} className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-800 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Sampai Tanggal</label>
                <input type="date" value={leaveForm.end_date} onChange={e => setLeaveForm({...leaveForm, end_date: e.target.value})} className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-800 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm" />
              </div>
            </div>
            <div>
               <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Alasan / Keterangan</label>
               <textarea required placeholder="Tulis alasan lengkap..." value={leaveForm.reason} onChange={e => setLeaveForm({...leaveForm, reason: e.target.value})} className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg font-medium text-slate-800 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm resize-none" rows="3"></textarea>
            </div>
            <button type="submit" disabled={isSubmitting} className="w-full py-3.5 bg-slate-900 text-white font-bold rounded-xl shadow-md uppercase tracking-widest text-xs flex items-center justify-center gap-2 active:scale-95 transition-all">
              {isSubmitting ? <Loader2 size={16} className="animate-spin"/> : <Send size={16}/>} Kirim Pengajuan
            </button>
          </form>

          {/* RIWAYAT IZIN */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><History size={16} className="text-slate-500"/> Riwayat Izin</h3>
            {leaveHistory.length === 0 ? (
              <div className="p-6 text-center bg-white rounded-2xl border border-slate-200">
                <p className="text-xs font-medium text-slate-500">Belum ada pengajuan izin.</p>
              </div>
            ) : leaveHistory.map(lh => (
              <div key={lh.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${lh.status === 'approved' ? 'bg-emerald-50 text-emerald-600' : lh.status === 'rejected' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'}`}>
                    {lh.status === 'approved' ? <CheckCircle2 size={16}/> : lh.status === 'rejected' ? <XCircle size={16}/> : <Clock size={16}/>}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800 uppercase">{lh.type} <span className="text-slate-400 capitalize normal-case font-medium">({lh.start_date})</span></p>
                    <p className="text-[10px] text-slate-500 font-medium line-clamp-1 mt-0.5">"{lh.reason}"</p>
                  </div>
                </div>
                <span className={`text-[9px] font-bold uppercase px-2 py-1 rounded border ${lh.status === 'approved' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : lh.status === 'rejected' ? 'bg-rose-50 border-rose-100 text-rose-700' : 'bg-amber-50 border-amber-100 text-amber-700'}`}>
                  {lh.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 3: TUKAR SHIFT ================= */}
      {activeTab === 'tukar' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><ArrowRightLeft size={20}/></div>
              <h3 className="font-bold text-slate-800 text-sm">Ajukan Tukar Shift</h3>
            </div>
            
            <form onSubmit={handleRequestExchange} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 mb-1.5 block">Pilih Jadwal Anda</label>
                <select value={exchangeForm.my_schedule_id} onChange={e => setExchangeForm({...exchangeForm, my_schedule_id: e.target.value})} className="w-full px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm">
                  <option value="">-- Pilih Tanggal Kehadiran --</option>
                  {myUpcomingShifts.map(s => <option key={s.id} value={s.id}>{s.date} ({s.master_shifts?.shift_name})</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 mb-1.5 block">Ajak Tukar Dengan</label>
                <select value={exchangeForm.target_id} onChange={e => setExchangeForm({...exchangeForm, target_id: e.target.value})} className="w-full px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm">
                  <option value="">-- Pilih Rekan Kerja --</option>
                  {colleagues.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                </select>
              </div>
              <p className="text-[10px] text-slate-500 font-medium">Note: Pastikan Anda sudah konfirmasi secara lisan dengan rekan Anda sebelum mengajukan di aplikasi.</p>
              
              <button disabled={isSubmitting} className="w-full py-4 bg-blue-600 text-white font-bold rounded-xl shadow-md uppercase tracking-widest text-xs flex items-center justify-center gap-2 active:scale-95 transition-all mt-2">
                {isSubmitting ? <Loader2 size={16} className="animate-spin"/> : <Send size={16}/>} Kirim Permintaan
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CrewShift;