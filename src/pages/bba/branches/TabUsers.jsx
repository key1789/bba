// File: src/pages/bba/branches/TabUsers.jsx
import { useState, useEffect, useCallback } from 'react';
import bcrypt from 'bcryptjs';
import { supabase } from '../../../supabaseClient';
import { 
  Users, Plus, Edit2, Power, Loader2, X, 
  AlertTriangle, ShieldCheck, User as UserIcon, Key,
  ChevronRight, Search, CheckCircle2
} from 'lucide-react';

const SALT_ROUNDS = 10;
const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';
const isUsernameConflict = (error) => error?.code === '23505' || (error?.message || '').toLowerCase().includes('unique');
const toPgBcryptCompatibleHash = (hash) => hash.replace(/^\$2b\$/, '$2a$');

const TabUsers = ({ branchId }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // State Modal Form (Add/Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ id: null, full_name: '', username: '', password: '', role: 'crew' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State Reset Password
  const [resetData, setResetData] = useState({ isOpen: false, userId: null, userName: '', newPassword: '' });

  // State Modal Konfirmasi Status (Suspend/Active)
  const [userToToggle, setUserToToggle] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select(PROFILE_FIELDS)
      .eq('branch_id', branchId)
      .in('role', ['crew', 'admin_toko'])
      .order('role', { ascending: true });
      
    if (data) setUsers(data);
    setLoading(false);
  }, [branchId]);

  useEffect(() => { 
    if (branchId) fetchUsers(); 
  }, [branchId, fetchUsers]);

  // Handler Simpan (Create atau Update Tanpa Password)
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
      alert("Gagal validasi username.");
      setIsSubmitting(false);
      return;
    }

    if (existingUser && existingUser.id !== formData.id) {
      alert("Username sudah dipakai, pakai username lain.");
      setIsSubmitting(false);
      return;
    }
    
    if (formData.id) {
      // UPDATE (Hanya Nama, Username, dan Role)
      const { error } = await supabase
        .from('profiles')
        .update({ 
          full_name: formData.full_name, 
          username: normalizedUsername,
          role: formData.role
        })
        .eq('id', formData.id);
      
      if (error) alert(isUsernameConflict(error) ? "Username sudah dipakai." : "Gagal update data!");
    } else {
      // CREATE (Termasuk Password Awal)
      const hashedPassword = toPgBcryptCompatibleHash(
        await bcrypt.hash(formData.password, SALT_ROUNDS)
      );
      const createPayload = {
        full_name: formData.full_name,
        username: normalizedUsername,
        role: formData.role,
        password: hashedPassword,
        branch_id: branchId,
        is_active: true
      };
      const { error } = await supabase
        .from('profiles')
        .insert([createPayload]);
      
      if (error) alert(isUsernameConflict(error) ? "Username sudah dipakai." : "Gagal tambah karyawan! " + error.message);
    }

    setIsSubmitting(false);
    setIsModalOpen(false);
    fetchUsers();
  };

  // Handler Reset Password Saja
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const hashedPassword = toPgBcryptCompatibleHash(
      await bcrypt.hash(resetData.newPassword, SALT_ROUNDS)
    );
    const { error } = await supabase
      .from('profiles')
      .update({ password: hashedPassword })
      .eq('id', resetData.userId);

    if (!error) {
      alert(`Password untuk ${resetData.userName} berhasil direset!`);
      setResetData({ isOpen: false, userId: null, userName: '', newPassword: '' });
    } else {
      alert("Gagal reset password!");
    }
    setIsSubmitting(false);
  };

  const executeToggleStatus = async () => {
    const newStatus = !userToToggle.is_active;
    const { error } = await supabase
      .from('profiles')
      .update({ is_active: newStatus })
      .eq('id', userToToggle.id);
    
    if (!error) {
      setUsers(users.map(u => u.id === userToToggle.id ? { ...u, is_active: newStatus } : u));
      setUserToToggle(null);
    }
  };

  const filteredUsers = users.filter(u => 
    u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* HEADER TAB */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="text-emerald-600" size={22} /> Manajemen Karyawan
          </h3>
          <p className="text-sm text-slate-500">Kelola akses Admin Toko dan Crew untuk cabang ini.</p>
        </div>
        <button 
          onClick={() => {
            setFormData({ id: null, full_name: '', username: '', password: '', role: 'crew' });
            setIsModalOpen(true);
          }} 
          className="flex items-center gap-2 bg-slate-900 hover:bg-emerald-600 text-white px-5 py-2.5 rounded-2xl font-bold text-sm transition-all active:scale-95 shadow-lg shadow-slate-900/10"
        >
          <Plus size={18} /> Tambah Karyawan
        </button>
      </div>

      {/* SEARCH BAR */}
      <div className="relative max-w-md group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={18} />
        <input 
          type="text" 
          placeholder="Cari nama atau username..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium text-slate-700"
        />
      </div>

      {/* USER LIST (MODERN LIST) */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-20 flex flex-col items-center text-slate-400"><Loader2 className="animate-spin mb-2" /> Menarik data krew...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-20 text-center bg-slate-50 rounded-[2rem] border border-dashed border-slate-200 text-slate-400 font-medium">Belum ada karyawan terdaftar.</div>
        ) : (
          filteredUsers.map(user => (
            <div key={user.id} className="group bg-white border border-slate-100 p-4 rounded-3xl flex items-center gap-4 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-600/5 transition-all">
              <div className={`p-3 rounded-2xl ${user.role === 'admin_toko' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
                {user.role === 'admin_toko' ? <ShieldCheck size={24} /> : <UserIcon size={24} />}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <h4 className="font-extrabold text-slate-800 truncate">{user.full_name}</h4>
                  <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest ${
                    user.role === 'admin_toko' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {user.role.replace('_', ' ')}
                  </span>
                  {!user.is_active && <span className="bg-rose-100 text-rose-600 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest">Suspended</span>}
                </div>
                <p className="text-xs text-slate-400 font-medium italic">@{user.username}</p>
              </div>

              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => {
                    setResetData({ isOpen: true, userId: user.id, userName: user.full_name, newPassword: '' });
                  }}
                  title="Reset Password"
                  className="p-2.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition-all"
                >
                  <Key size={18} />
                </button>
                <button 
                  onClick={() => {
                    setFormData({ id: user.id, full_name: user.full_name, username: user.username, role: user.role });
                    setIsModalOpen(true);
                  }}
                  className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                >
                  <Edit2 size={18} />
                </button>
                <button 
                  onClick={() => setUserToToggle(user)}
                  className={`p-2.5 transition-all rounded-xl ${user.is_active ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50' : 'text-emerald-500 hover:bg-emerald-50'}`}
                >
                  <Power size={18} />
                </button>
              </div>
              <ChevronRight size={20} className="text-slate-200 group-hover:text-emerald-300 transition-colors" />
            </div>
          ))
        )}
      </div>

      {/* --- MODAL ADD / EDIT --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-extrabold text-2xl text-slate-900">{formData.id ? 'Edit Data' : 'Karyawan Baru'}</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 rounded-xl"><X size={24} /></button>
              </div>
              
              <form onSubmit={handleSaveUser} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Nama Lengkap</label>
                  <input type="text" required value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-slate-700" placeholder="Cth: Budi Santoso" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Username</label>
                    <input type="text" required value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-slate-700" placeholder="budi_123" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Role</label>
                    <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-slate-700 appearance-none cursor-pointer">
                      <option value="crew">Crew</option>
                      <option value="admin_toko">Admin Toko</option>
                    </select>
                  </div>
                </div>

                {/* Password hanya muncul saat CREATE */}
                {!formData.id && (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Password Awal</label>
                    <input type="password" autoComplete="new-password" required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full px-5 py-3 bg-emerald-50 border border-emerald-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-emerald-700" placeholder="Masukkan password" />
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl">Batal</button>
                  <button type="submit" disabled={isSubmitting} className="flex-1 py-4 bg-emerald-600 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/20 active:scale-95 transition-all">
                    {isSubmitting ? 'Menyimpan...' : formData.id ? 'Update Data' : 'Buat Akun'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL RESET PASSWORD --- */}
      {resetData.isOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl p-8 animate-in zoom-in duration-200">
            <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mb-6">
              <Key size={28} />
            </div>
            <h3 className="font-extrabold text-2xl text-slate-900 mb-2">Reset Password</h3>
            <p className="text-sm text-slate-500 mb-6 font-medium">Reset password untuk <span className="text-slate-900 font-bold">{resetData.userName}</span></p>
            
            <form onSubmit={handleResetPassword} className="space-y-4">
              <input 
                type="password" 
                autoComplete="new-password"
                required 
                autoFocus
                placeholder="Masukkan password baru" 
                value={resetData.newPassword} 
                onChange={e => setResetData({...resetData, newPassword: e.target.value})}
                className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500 font-bold"
              />
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setResetData({...resetData, isOpen: false})} className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-2xl">Batal</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 py-3 bg-amber-500 text-white font-bold rounded-2xl shadow-lg shadow-amber-500/20 active:scale-95">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL SUSPEND CONFIRMATION --- */}
      {userToToggle && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 text-center animate-in zoom-in duration-200">
            <div className={`w-16 h-16 mx-auto mb-6 rounded-2xl flex items-center justify-center ${userToToggle.is_active ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}`}>
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900 mb-2">
              {userToToggle.is_active ? 'Suspend Karyawan?' : 'Aktifkan Kembali?'}
            </h3>
            <p className="text-sm text-slate-500 mb-8 font-medium px-2">
              {userToToggle.is_active 
                ? `Apakah kamu yakin ingin menonaktifkan akses login untuk ${userToToggle.full_name}?` 
                : `${userToToggle.full_name} akan bisa login kembali.`}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setUserToToggle(null)} className="flex-1 py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl">Batal</button>
              <button onClick={executeToggleStatus} className={`flex-1 py-4 text-white font-bold rounded-2xl shadow-lg transition-all active:scale-95 ${
                userToToggle.is_active ? 'bg-rose-500 shadow-rose-500/20' : 'bg-emerald-500 shadow-emerald-500/20'
              }`}>
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default TabUsers;