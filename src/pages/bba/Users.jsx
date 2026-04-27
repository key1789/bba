// File: src/pages/bba/Users.jsx
import { useState, useEffect } from 'react';
import bcrypt from 'bcryptjs';
import { supabase } from '../../supabaseClient';
import { 
  Search, Shield, Plus, X, Power, Edit2, 
  Loader2, Users as UsersIcon, CheckCircle2, AlertCircle 
} from 'lucide-react';
import toast from 'react-hot-toast';

const SALT_ROUNDS = 10;
const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';
const isUsernameConflict = (error) => error?.code === '23505' || (error?.message || '').toLowerCase().includes('unique');
const toPgBcryptCompatibleHash = (hash) => hash.replace(/^\$2b\$/, '$2a$');

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ id: null, full_name: '', username: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_FIELDS)
      .eq('role', 'super_admin') 
      .order('created_at', { ascending: false });

    if (error) console.error("Gagal narik data tim BBA:", error.message);
    if (data) setUsers(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openModal = (user = null) => {
    if (user) {
      setFormData({ id: user.id, full_name: user.full_name, username: user.username, password: '' });
    } else {
      setFormData({ id: null, full_name: '', username: '', password: '' });
    }
    setIsModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const normalizedUsername = formData.username.trim().toLowerCase();

    const { data: existingUser, error: checkError } = await supabase
      .from('profiles')
      .select('id')
      .ilike('username', normalizedUsername)
      .maybeSingle();

    if (checkError) {
      toast.error('Gagal validasi username');
      setIsSubmitting(false);
      return;
    }

    if (existingUser && existingUser.id !== formData.id) {
      toast.error('Username sudah dipakai!');
      setIsSubmitting(false);
      return;
    }

    const hashedPassword = toPgBcryptCompatibleHash(
      await bcrypt.hash(formData.password, SALT_ROUNDS)
    );
    const payload = {
      full_name: formData.full_name,
      username: normalizedUsername,
      password: hashedPassword,
      role: 'super_admin'
    };

    let error;
    if (formData.id) {
      const res = await supabase.from('profiles').update(payload).eq('id', formData.id);
      error = res.error;
    } else {
      const res = await supabase.from('profiles').insert([payload]);
      error = res.error;
    }

    if (error) {
      toast.error(isUsernameConflict(error) ? 'Username sudah dipakai!' : 'Gagal menyimpan data');
    } else {
      toast.success(formData.id ? "Data admin diperbarui" : "Admin BBA ditambahkan");
      setIsModalOpen(false);
      fetchData();
    }
    setIsSubmitting(false);
  };

  const handleToggleStatus = async (id, currentStatus) => {
    const confirmMsg = currentStatus ? "Bekukan akses admin ini?" : "Aktifkan kembali akses admin ini?";
    if (!window.confirm(confirmMsg)) return;

    const { error } = await supabase.from('profiles').update({ is_active: !currentStatus }).eq('id', id);
    if (error) {
      toast.error("Gagal mengubah status");
    } else {
      toast.success(`Akses berhasil ${currentStatus ? 'dibekukan' : 'diaktifkan'}`);
      fetchData();
    }
  };

  const filteredUsers = users.filter(u => 
    u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            <Shield className="text-indigo-600" size={32} />
            Manajemen Akses BBA
          </h1>
          <p className="text-slate-500 font-medium mt-1">Kelola akun Super Admin yang memiliki akses ke portal ini.</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="w-full md:w-auto px-6 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-indigo-600/20 transition-all active:scale-95"
        >
          <Plus size={20}/> Tambah Admin Baru
        </button>
      </div>

      {/* SEARCH BAR */}
      <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text"
            placeholder="Cari nama atau username admin..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl outline-none font-bold text-slate-700 transition-all"
          />
        </div>
        <div className="flex items-center gap-2 px-6 py-3 bg-indigo-50 text-indigo-700 rounded-2xl font-black text-xs uppercase tracking-widest shrink-0">
          <UsersIcon size={16} />
          Total: {filteredUsers.length} Akun
        </div>
      </div>

      {/* CONTENT AREA (LIST STYLE) */}
      {loading ? (
        <div className="py-20 flex flex-col items-center text-slate-400">
          <Loader2 className="animate-spin mb-4" size={48} />
          <p className="font-bold uppercase tracking-widest text-xs">Memuat Data Akun...</p>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="py-20 bg-white rounded-[2.5rem] border border-dashed border-slate-200 flex flex-col items-center text-slate-400">
          <Shield size={64} className="mb-4 opacity-20" />
          <p className="font-bold italic">Tidak ada data admin ditemukan.</p>
        </div>
      ) : (
        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
          {/* List Header */}
          <div className="px-8 py-5 bg-slate-50 border-b border-slate-100 items-center justify-between hidden sm:flex">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Detail Admin</span>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-4">Aksi & Status</span>
          </div>

          {/* List Body */}
          <div className="divide-y divide-slate-50">
            {filteredUsers.map((user) => (
              <div key={user.id} className="p-5 sm:px-8 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors group">
                
                {/* Info Admin */}
                <div className="flex items-center gap-4 min-w-0">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 font-black text-lg ${user.is_active ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
                    {user.full_name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className={`font-black text-base truncate ${user.is_active ? 'text-slate-800' : 'text-slate-400'}`}>
                      {user.full_name}
                    </h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">@{user.username}</span>
                      {!user.is_active && (
                        <span className="px-2 py-0.5 bg-rose-50 text-rose-500 text-[9px] font-black uppercase rounded-md">Dibekukan</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 sm:opacity-0 group-hover:opacity-100 transition-opacity ml-16 sm:ml-0">
                  <button 
                    onClick={() => openModal(user)}
                    className="flex-1 sm:flex-none px-4 py-2.5 sm:p-3 bg-white border border-slate-200 hover:border-emerald-200 text-slate-500 hover:text-emerald-600 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Edit2 size={16} /> <span className="sm:hidden">Edit</span>
                  </button>
                  <button 
                    onClick={() => handleToggleStatus(user.id, user.is_active)}
                    title={user.is_active ? "Bekukan Akses" : "Aktifkan Akses"}
                    className={`flex-1 sm:flex-none px-4 py-2.5 sm:p-3 bg-white border rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-sm ${
                      user.is_active 
                      ? 'border-slate-200 hover:border-rose-200 text-slate-500 hover:text-rose-600' 
                      : 'border-rose-200 hover:border-emerald-200 text-rose-500 hover:text-emerald-600'
                    }`}
                  >
                    <Power size={16} /> <span className="sm:hidden">{user.is_active ? 'Bekukan' : 'Aktifkan'}</span>
                  </button>
                </div>

              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL FORM */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">
                  {formData.id ? 'Edit Admin' : 'Admin Baru'}
                </h3>
                <p className="text-xs text-slate-500 font-bold mt-1">Hak akses Super Admin BBA.</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:bg-rose-50 hover:text-rose-500 transition-all">
                <X size={20}/>
              </button>
            </div>
            
            <form onSubmit={handleSaveUser} className="p-8 space-y-5">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Nama Lengkap</label>
                <input 
                  type="text" 
                  required 
                  autoFocus
                  value={formData.full_name} 
                  onChange={e => setFormData({...formData, full_name: e.target.value})} 
                  placeholder="Masukkan nama lengkap"
                  className="w-full px-5 py-4 bg-slate-50 border border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl outline-none font-bold text-slate-700 transition-all" 
                />
              </div>
              
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Username Login</label>
                <input 
                  type="text" 
                  required 
                  value={formData.username} 
                  onChange={e => setFormData({...formData, username: e.target.value})} 
                  placeholder="contoh: budi_bba"
                  className="w-full px-5 py-4 bg-slate-50 border border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl outline-none font-bold text-slate-700 transition-all" 
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Password</label>
                <input 
                  type="password" 
                  autoComplete="new-password"
                  required 
                  value={formData.password} 
                  onChange={e => setFormData({...formData, password: e.target.value})} 
                  placeholder="Gunakan password yang kuat"
                  className="w-full px-5 py-4 bg-slate-50 border border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl outline-none font-bold text-slate-700 transition-all" 
                />
              </div>

              <div className="bg-indigo-50 p-4 rounded-2xl flex gap-3 items-start border border-indigo-100 mt-2">
                <CheckCircle2 className="text-indigo-600 shrink-0" size={18} />
                <p className="text-[11px] text-indigo-800 font-medium leading-relaxed">
                  Admin yang ditambahkan akan memiliki hak akses penuh ke seluruh data cabang dan pengaturan KPI di Portal BBA ini.
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-all">Batal</button>
                <button 
                  type="submit" 
                  disabled={isSubmitting} 
                  className="flex-[2] py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-lg shadow-indigo-600/20 active:scale-95 transition-all disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="animate-spin mx-auto" size={20}/> : (formData.id ? 'Simpan Perubahan' : 'Tambahkan Admin')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Users;