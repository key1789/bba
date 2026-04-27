// File: src/pages/bba/branches/TabMasterShift.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../supabaseClient';
import { 
  Trash2, Clock, AlertTriangle, Plus, 
  Loader2, Moon, Sun, ArrowRight, Settings2 
} from 'lucide-react';
import toast from 'react-hot-toast';

// Helper: Memotong detik dari format waktu DB (08:00:00 -> 08:00)
const formatTime = (timeString) => {
  if (!timeString) return '';
  return timeString.substring(0, 5);
};

const TabMasterShift = ({ branchId }) => {
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // State Form Baru
  const [newShift, setNewShift] = useState({ shift_name: '', start_time: '', end_time: '' });
  const [isSaving, setIsSaving] = useState(false);

  // State Modal Hapus
  const [shiftToDelete, setShiftToDelete] = useState(null);

  const fetchShifts = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('master_shifts')
      .select('*')
      .eq('branch_id', branchId)
      .order('start_time');
      
    if (data) setShifts(data);
    setLoading(false);
  }, [branchId]);

  useEffect(() => { 
    if (branchId) fetchShifts(); 
  }, [branchId, fetchShifts]);

  const saveShift = async (e) => {
    e.preventDefault();
    if (!newShift.shift_name || !newShift.start_time || !newShift.end_time) {
      return toast.error('Lengkapi semua field!');
    }

    setIsSaving(true);
    const { error } = await supabase
      .from('master_shifts')
      .insert([{ branch_id: branchId, ...newShift }]);
      
    if (error) {
      toast.error('Gagal menyimpan shift!');
    } else {
      toast.success('Shift berhasil ditambahkan!');
      setNewShift({ shift_name: '', start_time: '', end_time: '' });
      fetchShifts();
    }
    setIsSaving(false);
  };

  const executeDelete = async () => {
    const { error } = await supabase
      .from('master_shifts')
      .delete()
      .eq('id', shiftToDelete.id);
      
    if (error) {
      toast.error('Gagal menghapus shift!');
    } else {
      toast.success('Shift dihapus!');
      setShifts(shifts.filter(s => s.id !== shiftToDelete.id));
      setShiftToDelete(null);
    }
  };

  // Logika mendeteksi shift malam (contoh: 22:00 - 06:00)
  const isCrossDay = newShift.start_time && newShift.end_time && (newShift.start_time > newShift.end_time);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      
      {/* HEADER */}
      <div className="flex items-center gap-4 bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
        <div className="p-3 bg-slate-100 text-slate-600 rounded-2xl"><Settings2 size={24}/></div>
        <div>
          <h3 className="text-xl font-black text-slate-800">Master Data Shift</h3>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Buat template jam kerja yang nantinya akan diplot ke kalender Kru.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* FORM TAMBAH SHIFT */}
        <div className="lg:col-span-1">
          <form onSubmit={saveShift} className="bg-white p-6 sm:p-8 rounded-[2rem] border border-slate-100 shadow-sm space-y-6 sticky top-24">
            <h4 className="font-black text-slate-800 uppercase tracking-widest text-[11px] flex items-center gap-2 mb-2">
              <Plus size={16} className="text-emerald-500" /> Buat Shift Baru
            </h4>

            <div className="space-y-5">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 pl-1">Nama Shift</label>
                <input 
                  type="text" 
                  required 
                  placeholder="Cth: Pagi, Siang, Malam" 
                  value={newShift.shift_name} 
                  onChange={e => setNewShift({...newShift, shift_name: e.target.value})} 
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-bold text-slate-700" 
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 pl-1">Jam Masuk</label>
                  <input 
                    type="time" 
                    required 
                    value={newShift.start_time} 
                    onChange={e => setNewShift({...newShift, start_time: e.target.value})} 
                    className="w-full px-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-bold text-slate-700" 
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 pl-1">Jam Pulang</label>
                  <input 
                    type="time" 
                    required 
                    value={newShift.end_time} 
                    onChange={e => setNewShift({...newShift, end_time: e.target.value})} 
                    className="w-full px-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-bold text-slate-700" 
                  />
                </div>
              </div>

              {/* Indikator Lintas Hari */}
              {isCrossDay && (
                <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-xl flex items-start gap-2 animate-in zoom-in-95 duration-200">
                  <Moon size={16} className="text-indigo-500 mt-0.5 shrink-0" />
                  <p className="text-[11px] font-bold text-indigo-700 leading-tight">
                    Shift ini melintasi pergantian hari (pulang di esok hari). Sistem akan memprosesnya sebagai Shift Malam.
                  </p>
                </div>
              )}
            </div>

            <button 
              type="submit" 
              disabled={isSaving} 
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-emerald-600/20 disabled:opacity-70 mt-2"
            >
              {isSaving ? <Loader2 className="animate-spin" size={20}/> : <Plus size={20}/>}
              Tambahkan Shift
            </button>
          </form>
        </div>

        {/* DAFTAR SHIFT AKTIF */}
        <div className="lg:col-span-2">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400 bg-white rounded-[2rem] border border-slate-100">
              <Loader2 className="animate-spin mb-4" size={32} />
              <p className="font-medium">Memuat data shift...</p>
            </div>
          ) : shifts.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400 bg-white rounded-[2rem] border border-slate-100">
              <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mb-4">
                <Clock size={32} />
              </div>
              <p className="font-bold text-slate-500">Belum ada Master Shift</p>
              <p className="text-sm mt-1">Buat shift pertama di form sebelah kiri.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {shifts.map((shift) => {
                const shiftIsCross = shift.start_time > shift.end_time;
                return (
                  <div key={shift.id} className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col justify-between group hover:border-emerald-200 transition-colors animate-in slide-in-from-bottom-4">
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl ${shiftIsCross ? 'bg-indigo-50 text-indigo-500' : 'bg-emerald-50 text-emerald-500'}`}>
                          {shiftIsCross ? <Moon size={20}/> : <Sun size={20}/>}
                        </div>
                        <div>
                          <h4 className="font-black text-slate-800 text-lg">{shift.shift_name}</h4>
                          {shiftIsCross && <span className="text-[9px] font-black uppercase tracking-widest text-indigo-500">Lintas Hari</span>}
                        </div>
                      </div>
                      <button 
                        onClick={() => setShiftToDelete(shift)} 
                        className="p-2 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                        title="Hapus Shift"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <div className="text-center">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Masuk</p>
                        <p className="font-bold text-slate-700 text-lg font-mono">{formatTime(shift.start_time)}</p>
                      </div>
                      <div className="text-slate-300"><ArrowRight size={20} /></div>
                      <div className="text-center">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Pulang</p>
                        <p className="font-bold text-slate-700 text-lg font-mono">{formatTime(shift.end_time)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* MODAL HAPUS PROFESIONAL */}
      {shiftToDelete && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 text-center shadow-2xl animate-in zoom-in duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mb-6 mx-auto">
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900 mb-2">Hapus Shift {shiftToDelete.shift_name}?</h3>
            <p className="text-sm text-slate-500 mb-8 font-medium leading-relaxed px-2">
              Karyawan yang sudah terlanjur diplot di kalender menggunakan shift ini mungkin akan terdampak (menjadi jadwal kosong). Lanjutkan?
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShiftToDelete(null)} 
                className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={executeDelete} 
                className="flex-1 py-4 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-2xl shadow-lg shadow-rose-500/20 active:scale-95 transition-all"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default TabMasterShift;