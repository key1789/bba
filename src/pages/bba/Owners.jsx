// File: src/pages/bba/Owners.jsx
import { useState, useEffect } from 'react';
import bcrypt from 'bcryptjs';
import { supabase } from '../../supabaseClient';
import { Search, Plus, Building2, Store, X, Power, Edit2 } from 'lucide-react';

const SALT_ROUNDS = 10;
const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';
const isUsernameConflict = (error) => error?.code === '23505' || (error?.message || '').toLowerCase().includes('unique');
const toPgBcryptCompatibleHash = (hash) => hash.replace(/^\$2b\$/, '$2a$');

const Owners = () => {
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ id: null, full_name: '', username: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchOwners = async () => {
    setLoading(true);
    // Tambahkan nama relasi eksplisit biar Supabase gak bingung
    const { data, error } = await supabase
      .from('profiles')
      .select(`${PROFILE_FIELDS}, branches!branches_owner_id_fkey(id, name, is_active)`)
      .eq('role', 'owner')
      .order('full_name', { ascending: true });

    if (error) {
      console.error("Gagal narik data owner:", error.message);
    }

    if (data) setOwners(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchOwners();
  }, []);

  const openModal = (owner = null) => {
    if (owner) {
      setFormData({ id: owner.id, full_name: owner.full_name, username: owner.username || '', password: '' });
    } else {
      setFormData({ id: null, full_name: '', username: '', password: '' });
    }
    setIsModalOpen(true);
  };

  const handleSaveOwner = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const normalizedUsername = formData.username.trim().toLowerCase();

    const { data: existingUser, error: checkError } = await supabase
      .from('profiles')
      .select('id')
      .ilike('username', normalizedUsername)
      .maybeSingle();

    if (checkError) {
      alert("Gagal validasi username.");
      setIsSubmitting(false);
      return;
    }

    if (existingUser && existingUser.id !== formData.id) {
      alert("Username sudah dipakai, pakai username lain.");
      setIsSubmitting(false);
      return;
    }

    const hashedPassword = toPgBcryptCompatibleHash(
      await bcrypt.hash(formData.password, SALT_ROUNDS)
    );

    if (formData.id) {
      // UPDATE DATA (Sekarang update ke profiles)
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: formData.full_name, username: normalizedUsername, password: hashedPassword })
        .eq('id', formData.id);
      if (error) alert(isUsernameConflict(error) ? "Username sudah dipakai." : "Gagal update: " + error.message);
    } else {
      // INSERT DATA BARU (Sebagai akun profiles dengan role = owner)
      const { error } = await supabase
        .from('profiles')
        .insert([{ full_name: formData.full_name, username: normalizedUsername, password: hashedPassword, role: 'owner', is_active: true }]);
      if (error) alert(isUsernameConflict(error) ? "Username sudah dipakai." : "Gagal nambah owner: " + error.message);
    }

    setIsModalOpen(false);
    fetchOwners(); 
    setIsSubmitting(false);
  };

  const toggleStatus = async (id, currentStatus) => {
    // Optimistic UI Update
    setOwners(owners.map(o => o.id === id ? { ...o, is_active: !currentStatus } : o));
    
    // Update DB
    const { error } = await supabase.from('profiles').update({ is_active: !currentStatus }).eq('id', id);
    if (error) {
      alert("Gagal ngubah status owner!");
      fetchOwners(); // Balikin state kalau error
    }
  };

  const filteredOwners = owners.filter(o => 
    o.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    o.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Master Data Owner</h1>
          <p className="text-sm text-slate-500 mt-1">Kelola data pemilik modal dan pantau jumlah apotek mereka.</p>
        </div>
        <button onClick={() => openModal()} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-medium shadow-sm transition-all">
          <Plus size={18} /> Tambah Owner Baru
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input type="text" placeholder="Cari PT atau nama owner..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all" />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold">Nama PT / Owner</th>
                <th className="px-6 py-4 font-semibold">Akses Login (Pintu 4)</th>
                <th className="px-6 py-4 font-semibold text-center">Total Cabang</th>
                <th className="px-6 py-4 font-semibold text-center">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="5" className="px-6 py-8 text-center text-slate-400">Memuat data owner...</td></tr>
              ) : filteredOwners.length === 0 ? (
                <tr><td colSpan="5" className="px-6 py-8 text-center text-slate-400">Belum ada data owner.</td></tr>
              ) : (
                filteredOwners.map((owner) => {
                  const activeBranches = owner.branches?.filter(b => b.is_active).length || 0;
                  const totalBranches = owner.branches?.length || 0;

                  return (
                    <tr key={owner.id} className={`hover:bg-slate-50 transition-colors ${!owner.is_active && 'opacity-60 bg-slate-50'}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold ${owner.is_active ? 'bg-amber-100 text-amber-600' : 'bg-slate-200 text-slate-500'}`}>
                            <Building2 size={20} />
                          </div>
                          <span className={`font-bold text-base ${owner.is_active ? 'text-slate-800' : 'text-slate-500 line-through'}`}>{owner.full_name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-slate-700">Usr: <span className="text-emerald-600 font-semibold">{owner.username || '-'}</span></p>
                        <p className="text-xs text-slate-400 mt-0.5">Pass: Tersimpan aman (hashed)</p>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full font-semibold text-slate-700 text-xs cursor-help" title={`${activeBranches} Aktif / ${totalBranches} Total`}>
                          <Store size={14} className="text-slate-400" /> {activeBranches} / {totalBranches} Apotek
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                         <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider border ${owner.is_active ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                          {owner.is_active ? 'Aktif' : 'Suspended'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => openModal(owner)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-transparent hover:border-blue-100" title="Edit Data">
                            <Edit2 size={18} />
                          </button>
                          <button onClick={() => toggleStatus(owner.id, owner.is_active)} className={`p-2 rounded-lg transition-colors border ${owner.is_active ? 'text-rose-500 hover:bg-rose-50 border-transparent hover:border-rose-100' : 'text-emerald-600 hover:bg-emerald-50 border-transparent hover:border-emerald-100'}`} title={owner.is_active ? "Bekukan Owner (Suspend)" : "Aktifkan Owner"}>
                            <Power size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-lg text-slate-900">{formData.id ? 'Edit Data Owner' : 'Tambah Owner Baru'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSaveOwner} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nama Owner / PT</label>
                <input type="text" required value={formData.full_name} onChange={(e) => setFormData({...formData, full_name: e.target.value})} className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-emerald-500 outline-none text-sm" placeholder="Misal: PT Makmur Sentosa" />
              </div>
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 space-y-3">
                <p className="text-xs font-bold text-blue-800 uppercase tracking-wider">Akses Pintu 4 (Dashboard Owner)</p>
                <div>
                  <label className="block text-xs font-medium text-blue-900 mb-1">Username Login</label>
                  <input type="text" required value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} className="w-full px-3 py-2 border border-blue-200 rounded-lg focus:ring-blue-500 outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-blue-900 mb-1">Password</label>
                  <input type="password" autoComplete="new-password" required value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} className="w-full px-3 py-2 border border-blue-200 rounded-lg focus:ring-blue-500 outline-none text-sm" />
                </div>
              </div>
              <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">Batal</button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors">{isSubmitting ? 'Menyimpan...' : 'Simpan Data'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Owners;