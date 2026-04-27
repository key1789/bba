// File: src/pages/bba/branches/TabInfo.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../../../supabaseClient';
import { 
  Save, Store, UserCheck, MapPin, Phone, 
  Hash, AlertTriangle, Info, Loader2 
} from 'lucide-react';

const TabInfo = ({ branch, owners, refresh }) => {
  // State untuk form & perbandingan "Dirty State"
  const [formData, setFormData] = useState({
    name: '',
    branch_code: '',
    phone: '',
    address: '',
    owner_id: ''
  });
  const [originalData, setOriginalData] = useState({});
  const [saving, setSaving] = useState(false);

  // Sinkronisasi data awal
  useEffect(() => {
    if (branch) {
      const initialData = {
        name: branch.name || '',
        branch_code: branch.branch_code || '',
        phone: branch.phone || '',
        address: branch.address || '',
        owner_id: branch.owner_id || ''
      };
      setFormData(initialData);
      setOriginalData(initialData);
    }
  }, [branch]);

  // Cek apakah ada perubahan (Dirty State Checker)
  const isDirty = JSON.stringify(formData) !== JSON.stringify(originalData);

  // Fungsi Handle Input
  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    const { error } = await supabase
      .from('branches')
      .update({ 
        name: formData.name, 
        branch_code: formData.branch_code || null,
        phone: formData.phone || null,
        address: formData.address || null,
        owner_id: formData.owner_id || null 
      })
      .eq('id', branch.id);
      
    if (error) {
      // Jika error karena branch_code ganda
      if (error.code === '23505') {
        alert('Gagal: Kode Cabang sudah digunakan oleh apotek lain!');
      } else {
        alert('Gagal memperbarui info cabang: ' + error.message);
      }
    } else {
      setOriginalData(formData); // Reset dirty state
      refresh(); // Update nama di header parent
    }
    
    setSaving(false);
  };

  return (
    <form onSubmit={handleUpdate} className="max-w-4xl space-y-8 animate-in fade-in duration-300">
      
      {/* BANNER DIRTY STATE */}
      {isDirty && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between shadow-sm animate-in slide-in-from-top-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 text-amber-600 rounded-full">
              <AlertTriangle size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-900">Perubahan Belum Disimpan</p>
              <p className="text-xs text-amber-700">Jangan lupa klik tombol simpan sebelum pindah ke menu lain.</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* SECTION 1: PROFIL APOTEK */}
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 mb-1">
              <Store className="text-emerald-600" size={20} /> Profil Apotek
            </h3>
            <p className="text-sm text-slate-500 mb-4">Informasi dasar yang akan muncul di nota dan laporan.</p>
          </div>

          <div className="space-y-4">
            {/* Input Nama Cabang */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Nama Apotek *</label>
              <input 
                type="text" 
                required 
                value={formData.name} 
                onChange={e => handleChange('name', e.target.value)} 
                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all font-bold text-slate-800"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Input Kode Cabang */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">
                  <Hash size={14} /> Kode Cabang
                </label>
                <input 
                  type="text" 
                  placeholder="Cth: BBA-001"
                  value={formData.branch_code} 
                  onChange={e => handleChange('branch_code', e.target.value.toUpperCase())} 
                  className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all font-bold text-slate-800 uppercase"
                />
              </div>

              {/* Input Telepon */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">
                  <Phone size={14} /> WhatsApp Toko
                </label>
                <input 
                  type="text" 
                  placeholder="0812..."
                  value={formData.phone} 
                  onChange={e => handleChange('phone', e.target.value)} 
                  className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all font-medium text-slate-800"
                />
              </div>
            </div>

            {/* Input Alamat */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">
                <MapPin size={14} /> Alamat Lengkap
              </label>
              <textarea 
                rows="3"
                placeholder="Jl. Raya Utama No.123..."
                value={formData.address} 
                onChange={e => handleChange('address', e.target.value)} 
                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all font-medium text-slate-800 resize-none"
              />
            </div>
          </div>
        </div>

        {/* SECTION 2: KEPEMILIKAN */}
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 mb-1">
              <UserCheck className="text-blue-600" size={20} /> Pemilik (Owner)
            </h3>
            <p className="text-sm text-slate-500 mb-4">Tentukan siapa yang berhak melihat laporan cabang ini.</p>
          </div>

          <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Pilih Owner</label>
            <select 
              value={formData.owner_id} 
              onChange={e => handleChange('owner_id', e.target.value)} 
              className="w-full px-5 py-3.5 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all font-bold text-slate-800 cursor-pointer appearance-none"
            >
              <option value="">-- Belum ada / Kosongkan --</option>
              {owners.map(o => (
                <option key={o.id} value={o.id}>{o.full_name}</option>
              ))}
            </select>
            
            {/* Warning jika owner diganti */}
            {formData.owner_id !== originalData.owner_id && originalData.owner_id !== '' && (
              <div className="mt-4 flex items-start gap-2 text-rose-600 bg-rose-50 p-3 rounded-xl border border-rose-100">
                <Info size={16} className="shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed font-medium">
                  <strong>Perhatian:</strong> Mengubah Owner akan memindahkan akses seluruh laporan historis cabang ini ke dashboard Owner yang baru.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TOMBOL AKSI STICKY/BOTTOM */}
      <div className="pt-8 border-t border-slate-100 flex items-center justify-end gap-4">
        {isDirty && (
          <button 
            type="button" 
            onClick={() => setFormData(originalData)} 
            className="px-6 py-3.5 text-sm font-bold text-slate-500 hover:bg-slate-100 rounded-2xl transition-colors"
          >
            Batal
          </button>
        )}
        <button 
          type="submit" 
          disabled={saving || !isDirty || !formData.name} 
          className={`flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl text-sm font-bold transition-all min-w-[200px] ${
            isDirty 
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30 active:scale-95' 
              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
          }`}
        >
          {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </div>

    </form>
  );
};

export default TabInfo;