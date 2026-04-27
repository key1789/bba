// File: src/pages/admin/AdminShift.jsx
import toast from 'react-hot-toast';
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext } from 'react-router-dom';
import { 
  CalendarClock, UserCheck, FileWarning, 
  ArrowRightLeft, Check, X, Clock, Loader2,
  Calendar, MessageSquare, Camera
} from 'lucide-react';

const AdminShift = () => {
  const { userProfile } = useOutletContext();
  const [activeTab, setActiveTab] = useState('hadir'); // 'hadir', 'izin', 'tukar'
  const [loading, setLoading] = useState(false);

  // State Data
  const [attendanceToday, setAttendanceToday] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [shiftExchanges, setShiftExchanges] = useState([]);

  const extractAttendancePath = (value) => {
    if (!value) return null;
    if (!value.startsWith('http')) return value;
    const marker = '/attendance/';
    const idx = value.indexOf(marker);
    if (idx === -1) return null;
    return value.slice(idx + marker.length);
  };

  // --- FETCHERS ---
  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('addon_attendance')
      .select('*, profiles(full_name, role)')
      .eq('branch_id', userProfile.branch_id)
      .eq('date', today)
      .order('clock_in', { ascending: false });
    if (data) {
      const withSignedUrl = await Promise.all(
        data.map(async (att) => {
          const rawSelfiePath = att.selfie_image_url || att.selfie_url;
          const objectPath = extractAttendancePath(rawSelfiePath);
          if (!objectPath) return att;
          const { data: signedData, error } = await supabase.storage
            .from('attendance')
            .createSignedUrl(objectPath, 60 * 60);
          if (error || !signedData?.signedUrl) return att;
          return { ...att, selfie_image_url: signedData.signedUrl, selfie_url: signedData.signedUrl };
        })
      );
      setAttendanceToday(withSignedUrl);
    }
    setLoading(false);
  }, [userProfile]);

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('leave_requests')
      .select('*, profiles!inner(full_name, branch_id)')
      .eq('profiles.branch_id', userProfile.branch_id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    if (data) setLeaveRequests(data);
    setLoading(false);
  }, [userProfile]);

  const fetchExchanges = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('shift_exchange_requests')
      .select(`
        *, 
        requester:profiles!requester_id!inner(full_name, branch_id),
        target:profiles!target_id(full_name)
      `)
      .eq('status', 'pending')
      .eq('requester.branch_id', userProfile.branch_id);
    if (data) setShiftExchanges(data);
    setLoading(false);
  }, [userProfile]);

  useEffect(() => {
    if (userProfile?.branch_id) {
      if (activeTab === 'hadir') fetchAttendance();
      if (activeTab === 'izin') fetchLeaves();
      if (activeTab === 'tukar') fetchExchanges();
    }
  }, [activeTab, userProfile, fetchAttendance, fetchLeaves, fetchExchanges]);

  // --- HANDLERS ---
  const handleLeaveAction = async (id, action) => {
    const label = action === 'approved' ? 'menyetujui' : 'menolak';
    if (!window.confirm(`Yakin ingin ${label} pengajuan ini?`)) return;
    
    setLoading(true);
    const { error } = await supabase
      .from('leave_requests')
      .update({ status: action })
      .eq('id', id);
      
    if (!error) {
      toast.success(`Berhasil di-${action === 'approved' ? 'ACC' : 'Tolak'}`);
      fetchLeaves();
    } else {
      toast.error("Gagal: " + error.message);
    }
    setLoading(false);
  };

  const handleExchangeAction = async (request, action) => {
    const label = action === 'approved' ? 'menyetujui' : 'menolak';
    if (!window.confirm(`Yakin ingin ${label} tukar shift ini?`)) return;

    setLoading(true);
    try {
      if (action === 'approved') {
        // Eksekusi Tukar di employee_schedules
        const { error: err1 } = await supabase
          .from('employee_schedules')
          .update({ crew_id: request.target_id })
          .eq('id', request.schedule_id_1);

        const { error: err2 } = await supabase
          .from('employee_schedules')
          .update({ crew_id: request.requester_id })
          .eq('id', request.schedule_id_2);

        if (err1 || err2) throw new Error("Gagal menukar data kalender.");
      }

      const { error: statusErr } = await supabase
        .from('shift_exchange_requests')
        .update({ status: action })
        .eq('id', request.id);

      if (statusErr) throw statusErr;

      toast.success(action === 'approved' ? "Shift resmi ditukar!" : "Permintaan ditolak.");
      fetchExchanges();
    } catch (error) {
      toast.error("Error: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      
      {/* HEADER */}
      <div className="flex items-center gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl"><CalendarClock size={24} /></div>
        <div>
          <h1 className="text-lg font-bold text-slate-900">Manajemen SDM</h1>
          <p className="text-xs text-slate-500 font-medium">Absensi, Izin & Tukar Shift</p>
        </div>
      </div>

      {/* TABS NAVIGATION (iOS Style) */}
      <div className="flex bg-white p-1.5 rounded-xl shadow-sm border border-slate-200">
        {['hadir', 'izin', 'tukar'].map((tab) => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)} 
            className={`flex-1 py-2.5 flex items-center justify-center gap-2 text-[11px] font-bold rounded-lg transition-all uppercase tracking-wider ${activeTab === tab ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:text-slate-700'}`}
          >
            {tab === 'hadir' && <UserCheck size={16}/>}
            {tab === 'izin' && <FileWarning size={16}/>}
            {tab === 'tukar' && <ArrowRightLeft size={16}/>}
            {tab}
          </button>
        ))}
      </div>

      {/* CONTENT AREA */}
      <div className="min-h-[40vh]">
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="animate-spin text-indigo-500" size={32} />
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Memperbarui data...</p>
          </div>
        )}

        {/* TAB: KEHADIRAN (HADIR) */}
        {!loading && activeTab === 'hadir' && (
          <div className="space-y-4 animate-in slide-in-from-left-4">
            {attendanceToday.length === 0 ? (
              <div className="bg-white p-12 rounded-3xl border border-dashed border-slate-300 text-center shadow-sm">
                <Clock size={48} className="mx-auto text-slate-200 mb-4" />
                <p className="text-slate-500 font-bold">Belum ada yang Clock-In</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {attendanceToday.map((att) => (
                  <div key={att.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between transition-all hover:border-indigo-200">
                    <div className="flex items-center gap-4">
                      {/* FOTO ABSEN */}
                      <div className="w-14 h-14 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center relative">
                        {att.selfie_image_url ? (
                          <img src={att.selfie_image_url} alt="Selfie" className="w-full h-full object-cover" />
                        ) : (
                          <Camera size={20} className="text-slate-300" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-slate-800 text-sm">{att.profiles?.full_name}</p>
                        <p className={`text-[10px] font-bold uppercase ${att.late_minutes > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                          {att.late_minutes > 0 ? `Telat ${att.late_minutes} Menit` : 'Tepat Waktu'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900">{att.clock_in?.substring(0,5)}</p>
                      <span className="text-[9px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded uppercase tracking-wider">Masuk</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: APPROVAL IZIN */}
        {!loading && activeTab === 'izin' && (
          <div className="space-y-4 animate-in slide-in-from-bottom-4">
            {leaveRequests.length === 0 ? (
              <div className="bg-white p-12 rounded-3xl border border-dashed border-slate-300 text-center shadow-sm">
                <Check size={48} className="mx-auto text-emerald-200 mb-4" />
                <p className="text-slate-500 font-bold">Semua pengajuan telah diproses</p>
              </div>
            ) : (
              leaveRequests.map((leave) => (
                <div key={leave.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col transition-all border-l-4 border-l-amber-400">
                  <div className="p-5">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-bold text-slate-900 text-base">{leave.profiles?.full_name}</h3>
                        <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 mt-0.5">
                          <Calendar size={12}/> {leave.start_date} {leave.end_date !== leave.start_date && `s/d ${leave.end_date}`}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 bg-amber-50 text-amber-600 rounded-lg text-[10px] font-bold uppercase border border-amber-100">{leave.type}</span>
                    </div>
                    
                    <div className="bg-slate-50 p-4 rounded-xl mb-5 flex gap-3 items-start border border-slate-100">
                      <MessageSquare size={16} className="text-slate-400 mt-0.5 shrink-0" />
                      <p className="text-sm text-slate-700 font-medium italic">"{leave.reason}"</p>
                    </div>

                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleLeaveAction(leave.id, 'rejected')} 
                        className="flex-1 py-3 bg-white text-rose-600 font-bold rounded-xl text-xs border border-rose-100 hover:bg-rose-50 transition-colors flex justify-center items-center gap-2"
                      >
                        <X size={16}/> Tolak
                      </button>
                      <button 
                        onClick={() => handleLeaveAction(leave.id, 'approved')} 
                        className="flex-1 py-3 bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-md shadow-emerald-200 hover:bg-emerald-600 transition-all flex justify-center items-center gap-2 active:scale-95"
                      >
                        <Check size={16}/> Izinkan
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: TUKAR SHIFT */}
        {!loading && activeTab === 'tukar' && (
          <div className="space-y-4 animate-in slide-in-from-right-4">
            {shiftExchanges.length === 0 ? (
              <div className="bg-white p-12 rounded-3xl border border-dashed border-slate-300 text-center shadow-sm">
                <ArrowRightLeft size={48} className="mx-auto text-blue-200 mb-4" />
                <p className="text-slate-500 font-bold">Tidak ada request tukar shift</p>
              </div>
            ) : (
              shiftExchanges.map((req) => (
                <div key={req.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm transition-all hover:border-blue-200">
                  <div className="flex items-center gap-2 mb-4 justify-center">
                    <span className="h-[1px] flex-1 bg-slate-100"></span>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Permintaan Tukar</p>
                    <span className="h-[1px] flex-1 bg-slate-100"></span>
                  </div>
                  
                  <div className="flex items-center justify-between gap-3 mb-6">
                    <div className="flex-1 text-center bg-blue-50/50 p-4 rounded-2xl border border-blue-100">
                      <p className="font-bold text-blue-900 text-xs leading-tight mb-1">{req.requester?.full_name}</p>
                      <p className="text-[8px] text-blue-400 uppercase font-black tracking-widest">Pemohon</p>
                    </div>
                    <ArrowRightLeft size={20} className="text-slate-300 shrink-0" />
                    <div className="flex-1 text-center bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100">
                      <p className="font-bold text-indigo-900 text-xs leading-tight mb-1">{req.target?.full_name}</p>
                      <p className="text-[8px] text-indigo-400 uppercase font-black tracking-widest">Target</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleExchangeAction(req, 'rejected')} 
                      className="flex-1 py-3 bg-white text-rose-600 font-bold rounded-xl text-xs border border-rose-100 hover:bg-rose-50 transition-colors flex justify-center items-center gap-2"
                    >
                      <X size={16}/> Tolak
                    </button>
                    <button 
                      onClick={() => handleExchangeAction(req, 'approved')} 
                      className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-200 hover:bg-blue-700 transition-all flex justify-center items-center gap-2 active:scale-95"
                    >
                      <Check size={16}/> Setujui
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

    </div>
  );
};

export default AdminShift;