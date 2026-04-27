// File: src/pages/bba/branches/TabAddons.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../../../supabaseClient';
import { Clock, Camera, Users, Star, Settings2, ShieldCheck, Info } from 'lucide-react';
import toast from 'react-hot-toast';

const TabAddons = ({ branch, refresh }) => {
  // State lokal untuk Optimistic UI
  const [localBranch, setLocalBranch] = useState(branch);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    setLocalBranch(branch);
  }, [branch]);

  const toggleAddon = async (field, currentValue) => {
    if (isUpdating) return; 
    setIsUpdating(true);

    const newValue = !currentValue;
    // 1. Optimistic Update (UI langsung merespon)
    setLocalBranch(prev => ({ ...prev, [field]: newValue }));

    // 2. Eksekusi ke Database
    const { error } = await supabase
      .from('branches')
      .update({ [field]: newValue })
      .eq('id', branch.id);

    if (error) {
      // Rollback jika database gagal
      setLocalBranch(prev => ({ ...prev, [field]: currentValue }));
      toast.error("Gagal mengubah status Add-on!");
    } else {
      toast.success(`Add-on ${newValue ? 'diaktifkan' : 'dinonaktifkan'}`);
      refresh(); // Beri tahu parent komponen
    }
    
    setIsUpdating(false);
  };

  // Daftar Modul Add-on
  const addonsList = [
    {
      id: 'addon_absensi',
      label: 'Sistem Absensi & Shift',
      desc: 'Membuka fitur Master Shift, Kalender Jadwal, dan deteksi keterlambatan kru untuk otomatisasi denda/bonus.',
      icon: <Clock size={24} />,
      color: 'blue'
    },
    {
      id: 'addon_grooming',
      label: 'Laporan Grooming',
      desc: 'Kru wajib mengirimkan foto selfie dan kondisi apotek setiap hari. BBA dapat memberikan rating kebersihan.',
      icon: <Camera size={24} />,
      color: 'emerald'
    },
    {
      id: 'addon_peer_review',
      label: 'Review Antar Kru (Peer)',
      desc: 'Membuka fitur di mana kru dapat menilai kinerja rekan kerjanya dalam satu shift untuk transparansi tim.',
      icon: <Users size={24} />,
      color: 'purple'
    },
    {
      id: 'addon_customer_review',
      label: 'Review Pelanggan',
      desc: 'Sistem input rating dan ulasan dari pelanggan apotek yang akan mempengaruhi KPI pelayanan cabang.',
      icon: <Star size={24} />,
      color: 'amber'
    }
  ];

  // Helper warna untuk UI
  const colorMap = {
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-100', active: 'bg-blue-500' },
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-100', active: 'bg-emerald-500' },
    purple: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-100', active: 'bg-purple-500' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-100', active: 'bg-amber-500' },
  };

  if (!localBranch) return null;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      
      {/* HEADER SECTION */}
      <div className="flex items-center gap-4 bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
        <div className="p-3 bg-slate-100 text-slate-600 rounded-2xl"><Settings2 size={24}/></div>
        <div>
          <h3 className="text-xl font-black text-slate-800">Manajemen Add-ons</h3>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Aktifkan atau matikan modul fitur untuk cabang <strong className="text-slate-700">{localBranch.name}</strong>.
          </p>
        </div>
      </div>

      {/* GRID ADDONS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {addonsList.map((addon) => {
          const isActive = localBranch[addon.id];
          const colors = colorMap[addon.color];

          return (
            <div 
              key={addon.id} 
              className={`relative p-6 sm:p-8 rounded-[2rem] border-2 transition-all duration-300 flex flex-col h-full ${
                isActive ? `${colors.border} bg-white shadow-lg shadow-${addon.color}-500/5` : 'border-slate-100 bg-slate-50/50 grayscale opacity-80'
              }`}
            >
              <div className="flex justify-between items-start mb-6">
                <div className={`p-4 rounded-2xl ${isActive ? `${colors.bg} ${colors.text}` : 'bg-slate-200 text-slate-400'} transition-colors`}>
                  {addon.icon}
                </div>
                
                {/* MODERN TOGGLE SWITCH */}
                <button 
                  onClick={() => toggleAddon(addon.id, isActive)}
                  disabled={isUpdating}
                  className={`relative w-14 h-7 rounded-full transition-colors duration-300 outline-none ${
                    isActive ? colors.active : 'bg-slate-300'
                  } ${isUpdating ? 'cursor-wait opacity-70' : 'cursor-pointer hover:shadow-md'}`}
                >
                  <div className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-300 ${
                    isActive ? 'translate-x-8' : 'translate-x-1'
                  }`}></div>
                </button>
              </div>

              <div className="flex-1">
                <h4 className="font-black text-slate-800 mb-2 flex items-center gap-2 text-lg">
                  {addon.label}
                  {isActive && <ShieldCheck size={18} className={colors.text} />}
                </h4>
                <p className="text-sm text-slate-500 leading-relaxed font-medium">
                  {addon.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      
      {/* INFO FOOTER */}
      <div className="bg-slate-50 border border-slate-200 p-6 rounded-[2rem] flex gap-4 items-start">
        <div className="text-slate-400 mt-1"><Info size={24} /></div>
        <div>
          <p className="text-sm font-black text-slate-700 mb-1 uppercase tracking-widest">Informasi Sistem</p>
          <p className="text-xs text-slate-500 leading-relaxed font-medium">
            Mematikan sebuah Add-on akan menyembunyikan menu terkait dari aplikasi Kru dan Admin Toko secara *real-time*. 
            Namun, data historis laporan sebelumnya (seperti foto grooming lama atau riwayat absensi) tidak akan terhapus dari database BBA.
          </p>
        </div>
      </div>

    </div>
  );
};

export default TabAddons;