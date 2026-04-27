// File: src/pages/bba/branches/TabCalendar.jsx
import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../../../supabaseClient';
import { 
  Save, CalendarDays, Copy, Loader2, 
  ChevronLeft, ChevronRight, AlertTriangle, X,
  MousePointer2, CheckCircle2, Info
} from 'lucide-react';
import toast from 'react-hot-toast';

const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';
const scheduleKey = (crewId, date) => `${crewId}__${date}`;

const TabCalendar = ({ branchId }) => {
  const [selectedMonth, setSelectedMonth] = useState(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);
  const [crews, setCrews] = useState([]);
  const [masterShifts, setMasterShifts] = useState([]);
  const [localSchedules, setLocalSchedules] = useState({}); 
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [activePaintShift, setActivePaintShift] = useState(null); 

  const fetchPlotData = useCallback(async () => {
    setLoading(true);
    try {
      // FIX ERROR 400: Hitung tanggal terakhir di bulan yang dipilih secara dinamis
      const [year, month] = selectedMonth.split('-');
      const lastDay = new Date(year, month, 0).getDate();
      const startDate = `${selectedMonth}-01`;
      const endDate = `${selectedMonth}-${lastDay}`;

      const [shiftsRes, crewsRes, schedulesRes] = await Promise.all([
        supabase.from('master_shifts').select('*').eq('branch_id', branchId).order('start_time'),
        supabase.from('profiles').select(PROFILE_FIELDS).eq('branch_id', branchId).in('role', ['crew', 'admin_toko']).eq('is_active', true),
        supabase.from('employee_schedules')
          .select('*')
          .eq('branch_id', branchId)
          .filter('date', 'gte', startDate)
          .filter('date', 'lte', endDate)
      ]);

      if (shiftsRes.data) setMasterShifts(shiftsRes.data);
      if (crewsRes.data) setCrews(crewsRes.data);
      
      const mapped = {};
      schedulesRes.data?.forEach(s => {
        mapped[scheduleKey(s.crew_id, s.date)] = s.shift_id;
      });
      setLocalSchedules(mapped);

    } catch {
      toast.error("Gagal menarik data jadwal");
    }
    setLoading(false);
  }, [branchId, selectedMonth]);

  useEffect(() => {
    if (branchId) fetchPlotData();
  }, [branchId, fetchPlotData]);

  const daysInMonth = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const date = new Date(year, month, 0);
    const days = [];
    for (let i = 1; i <= date.getDate(); i++) {
      const d = new Date(year, month - 1, i);
      days.push({
        fullDate: `${selectedMonth}-${String(i).padStart(2, '0')}`,
        dayName: d.toLocaleDateString('id-ID', { weekday: 'short' }),
        dateNum: i,
        isWeekend: d.getDay() === 0 || d.getDay() === 6
      });
    }
    return days;
  }, [selectedMonth]);

  const handleCellClick = (crewId, date) => {
    // Kalau belum pilih warna shift/OFF di atas, jangan lakukan apa-apa
    if (!activePaintShift) {
      toast('Pilih Shift atau Libur di atas dulu!', { icon: '👆' });
      return;
    }

    const key = scheduleKey(crewId, date);
    setLocalSchedules(prev => {
      const next = { ...prev };
      if (activePaintShift === 'OFF') {
        delete next[key]; 
      } else {
        next[key] = activePaintShift;
      }
      return next;
    });
  };

  const handlePublish = async () => {
    setIsSaving(true);
    try {
      // FIX ERROR 400: Hitung tanggal terakhir untuk penghapusan
      const [year, month] = selectedMonth.split('-');
      const lastDay = new Date(year, month, 0).getDate();
      const startDate = `${selectedMonth}-01`;
      const endDate = `${selectedMonth}-${lastDay}`;

      // Hapus data lama
      const { error: deleteError } = await supabase.from('employee_schedules')
        .delete()
        .eq('branch_id', branchId)
        .filter('date', 'gte', startDate)
        .filter('date', 'lte', endDate);
      if (deleteError) throw deleteError;

      // Insert data baru
      const payload = Object.entries(localSchedules).map(([key, shift_id]) => {
        const [crew_id, date] = key.split('__');
        return { branch_id: branchId, crew_id, date, shift_id };
      });

      if (payload.length > 0) {
        const { error } = await supabase.from('employee_schedules').insert(payload);
        if (error) throw error;
      }
      
      toast.success("Jadwal Berhasil Dipublish!");
    } catch (error) {
      toast.error(`Gagal publish jadwal: ${error.message}`);
    }
    setIsSaving(false);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-slate-50 p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
        <div className="space-y-4 w-full lg:w-auto">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 text-emerald-600 rounded-xl"><MousePointer2 size={20}/></div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Alat Pelukis Shift</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button 
              onClick={() => setActivePaintShift('OFF')}
              className={`px-4 py-2 rounded-xl text-xs font-bold border-2 transition-all ${activePaintShift === 'OFF' ? 'bg-rose-500 border-rose-600 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-500 hover:border-rose-200'}`}
            >
              Set LIBUR (OFF)
            </button>
            {masterShifts.map(s => (
              <button 
                key={s.id}
                onClick={() => setActivePaintShift(s.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border-2 transition-all ${activePaintShift === s.id ? 'bg-emerald-500 border-emerald-600 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-500 hover:border-emerald-200'}`}
              >
                {s.shift_name} ({s.start_time.substring(0,5)})
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto border-t lg:border-t-0 pt-4 lg:pt-0">
          <input 
            type="month" 
            value={selectedMonth} 
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full sm:w-auto px-5 py-3.5 bg-white border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          />
          <button 
            onClick={handlePublish}
            disabled={isSaving}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-900 hover:bg-emerald-600 text-white px-8 py-3.5 rounded-2xl font-black text-sm shadow-xl shadow-slate-900/10 transition-all active:scale-95 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="animate-spin" size={18}/> : <Save size={18}/>}
            Publish Jadwal
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="sticky left-0 z-20 bg-white border-r border-b border-slate-100 p-6 min-w-[200px] text-left">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Kru / Tanggal</span>
                </th>
                {daysInMonth.map(day => (
                  <th 
                    key={day.fullDate} 
                    className={`border-r border-b border-slate-100 p-3 min-w-[50px] text-center transition-colors ${day.isWeekend ? 'bg-rose-50/30 text-rose-500' : 'text-slate-600'}`}
                  >
                    <p className="text-[10px] font-black uppercase tracking-tighter mb-1">{day.dayName}</p>
                    <p className="text-sm font-black">{day.dateNum}</p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={daysInMonth.length + 1} className="py-40 text-center"><Loader2 className="animate-spin mx-auto text-slate-300 mb-4" size={40}/></td></tr>
              ) : crews.length === 0 ? (
                <tr><td colSpan={daysInMonth.length + 1} className="py-20 text-center font-bold text-slate-400">Belum ada kru di cabang ini.</td></tr>
              ) : (
                crews.map(crew => (
                  <tr key={crew.id} className="group hover:bg-slate-50/30 transition-colors">
                    <td className="sticky left-0 z-10 bg-white group-hover:bg-slate-50 border-r border-b border-slate-100 p-4 px-6 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                      <p className="font-extrabold text-slate-800 text-sm truncate">{crew.full_name}</p>
                    </td>
                    {daysInMonth.map(day => {
                      const shiftId = localSchedules[scheduleKey(crew.id, day.fullDate)];
                      const shift = masterShifts.find(s => s.id === shiftId);
                      
                      return (
                        <td 
                          key={`${crew.id}-${day.fullDate}`}
                          onClick={() => handleCellClick(crew.id, day.fullDate)}
                          className={`border-r border-b border-slate-100 p-1 cursor-pointer hover:bg-emerald-50 hover:border-emerald-200 transition-all ${day.isWeekend ? 'bg-rose-50/10' : ''}`}
                        >
                          <div className={`h-10 rounded-xl flex items-center justify-center text-[10px] font-black transition-all ${
                            shift 
                              ? 'bg-emerald-500 text-white shadow-sm' 
                              : 'bg-transparent text-slate-300 group-hover:text-slate-200'
                          }`}>
                            {shift ? shift.shift_name.charAt(0).toUpperCase() : '—'}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap gap-6 items-start">
        <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-200 flex-1 min-w-[300px]">
          <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Legend Shift</h5>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-emerald-500 rounded-lg"></div>
              <span className="text-xs font-bold text-slate-600">Terisi (Shift Aktif)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 border-2 border-slate-200 rounded-lg"></div>
              <span className="text-xs font-bold text-slate-600">Libur (OFF)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-rose-100 rounded-lg"></div>
              <span className="text-xs font-bold text-slate-600">Hari Weekend</span>
            </div>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-100 p-6 sm:p-8 rounded-[2.5rem] flex-1 min-w-[300px] flex gap-4">
          <div className="text-amber-500"><Info size={24}/></div>
          <div>
            <p className="text-xs font-black text-amber-900 uppercase tracking-widest mb-1.5">Cara Penggunaan</p>
            <p className="text-xs text-amber-700 leading-relaxed font-medium">
              1. Klik tombol jenis Shift di kotak atas (Misal: Shift Pagi).<br/>
              2. Klik pada kotak-kotak di kalender untuk "mewarnai" jadwal Kru.<br/>
              3. Klik tombol merah "Set LIBUR" jika ingin menghapus jadwal.<br/>
              4. Jangan lupa klik <strong>Publish Jadwal</strong> untuk menyimpan ke *database*.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
};

export default TabCalendar;