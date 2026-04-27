// File: src/pages/bba/branches/Branches.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../../../supabaseClient';
import { 
  Plus, Search, Store, ChevronLeft, 
  Settings2, Users, Target, Info, Clock, 
  CalendarDays, Loader2, X, Lock, ChevronRight,
  Filter
} from 'lucide-react';

// Import Sub-Komponen
import TabInfo from './TabInfo';
import TabUsers from './TabUsers';
import TabKpi from './TabKpi';
import TabMasterShift from './TabMasterShift';
import TabCalendar from './TabCalendar';
import TabAddons from './TabAddons';

const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';

const Branches = () => {
  const [branches, setBranches] = useState([]);
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // State Pencarian & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'active', 'inactive'
  
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [activeTab, setActiveTab] = useState('info'); 

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newBranchForm, setNewBranchForm] = useState({ name: '', owner_id: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchBranchesAndOwners = async () => {
    setLoading(true);
    // Narik data cabang beserta nama owner-nya
    const { data: branchData } = await supabase
      .from('branches')
      .select(`*, profiles!branches_owner_id_fkey(full_name)`)
      .order('name', { ascending: true });

    const { data: ownerData } = await supabase
      .from('profiles')
      .select(PROFILE_FIELDS)
      .eq('role', 'owner')
      .eq('is_active', true);

    if (branchData) setBranches(branchData);
    if (ownerData) setOwners(ownerData);
    setLoading(false);
  };

  useEffect(() => {
    fetchBranchesAndOwners();
  }, []);

  const handleAddBranch = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const { error } = await supabase
      .from('branches')
      .insert([{ 
        name: newBranchForm.name, 
        owner_id: newBranchForm.owner_id || null,
        is_active: true
      }]);

    if (error) alert("Gagal nambah cabang!");
    else {
      setIsAddModalOpen(false);
      setNewBranchForm({ name: '', owner_id: '' });
      fetchBranchesAndOwners();
    }
    setIsSubmitting(false);
  };

  const toggleBranchStatus = async (id, currentStatus) => {
    // Optimistic UI Update
    setBranches(branches.map(b => b.id === id ? { ...b, is_active: !currentStatus } : b));
    if (selectedBranch && selectedBranch.id === id) {
      setSelectedBranch({ ...selectedBranch, is_active: !currentStatus });
    }
    await supabase.from('branches').update({ is_active: !currentStatus }).eq('id', id);
  };

  // --- LAPIS 2: TAMPILAN KELOLA CABANG (DETAIL) ---
  if (selectedBranch) {
    const tabs = [
      { id: 'info', icon: <Info size={16} />, label: 'Info Cabang', component: <TabInfo branch={selectedBranch} owners={owners} refresh={fetchBranchesAndOwners} /> },
      { id: 'users', icon: <Users size={16} />, label: 'Karyawan', component: <TabUsers branchId={selectedBranch.id} /> },
      { id: 'kpi', icon: <Target size={16} />, label: 'KPI & Produk', component: <TabKpi branchId={selectedBranch.id} /> },
      { id: 'shift', icon: <Clock size={16} />, label: 'Master Shift', component: <TabMasterShift branchId={selectedBranch.id} /> },
      { 
        id: 'calendar', 
        icon: selectedBranch.addon_absensi ? <CalendarDays size={16} /> : <Lock size={16} className="text-slate-400" />, 
        label: 'Jadwal Kru', 
        component: selectedBranch.addon_absensi 
          ? <TabCalendar branchId={selectedBranch.id} /> 
          : (
            <div className="flex flex-col items-center justify-center py-20 text-center animate-in fade-in duration-300">
              <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mb-4">
                <Lock size={32} />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Fitur Terkunci</h3>
              <p className="text-sm text-slate-500 max-w-xs mt-2">
                Silakan aktifkan <strong>Add-on Absensi & Shift</strong> di tab Add-ons untuk mengelola jadwal kerja karyawan.
              </p>
            </div>
          )
      },
      { id: 'addons', icon: <Settings2 size={16} />, label: 'Add-ons', component: <TabAddons branch={selectedBranch} refresh={fetchBranchesAndOwners} /> },
    ];

    return (
      <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Header Sticky Detail */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-white p-4 rounded-3xl shadow-sm border border-slate-100 sticky top-4 z-30">
          <button onClick={() => setSelectedBranch(null)} className="p-2.5 bg-slate-50 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-2xl transition-all self-start sm:self-auto">
            <ChevronLeft size={20} />
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Store className="text-emerald-600" size={20} /> {selectedBranch.name}
            </h1>
            <p className="text-xs text-slate-500 font-medium flex items-center gap-1 mt-1">
              <Users size={12} /> Owner: <span className="font-bold text-slate-700">{selectedBranch.profiles?.full_name || 'Tanpa Owner'}</span>
            </p>
          </div>
          <button 
            onClick={() => toggleBranchStatus(selectedBranch.id, selectedBranch.is_active)} 
            className={`px-5 py-2.5 rounded-xl text-xs font-bold border transition-all shadow-sm active:scale-95 ${
              selectedBranch.is_active ? 'bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100'
            }`}
          >
            {selectedBranch.is_active ? 'Suspend Cabang' : 'Aktifkan Cabang'}
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 p-1.5 bg-slate-100/50 rounded-2xl overflow-x-auto custom-scrollbar no-scrollbar border border-slate-100">
          {tabs.map(tab => (
            <button 
              key={tab.id} 
              onClick={() => setActiveTab(tab.id)} 
              className={`flex items-center gap-2 px-6 py-3 text-sm font-bold rounded-xl transition-all whitespace-nowrap ${
                activeTab === tab.id ? 'bg-white text-emerald-600 shadow-sm border border-slate-100/50' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="bg-white p-6 sm:p-8 rounded-[2rem] shadow-sm border border-slate-100 min-h-[400px]">
          {tabs.find(t => t.id === activeTab)?.component}
        </div>
      </div>
    );
  }

  // --- LAPIS 1: TAMPILAN DAFTAR CABANG ---
  const filteredBranches = branches.filter(b => {
    const matchSearch = b.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = filterStatus === 'all' ? true : filterStatus === 'active' ? b.is_active : !b.is_active;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Pusat Data Cabang</h1>
          <p className="text-sm text-slate-500 mt-1">Total {branches.length} apotek terdaftar di sistem BBA.</p>
        </div>
        <button onClick={() => setIsAddModalOpen(true)} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-emerald-600/20 transition-all active:scale-95">
          <Plus size={20} /> Tambah Cabang
        </button>
      </div>

      {/* Search & Filter Section */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={20} />
          <input 
            type="text" 
            placeholder="Cari nama apotek..." 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
            className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-sm font-medium text-slate-700" 
          />
        </div>
        
        <div className="relative min-w-[160px]">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            <Filter size={18} />
          </div>
          <select 
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full pl-11 pr-10 py-3.5 bg-white border border-slate-200 text-slate-600 font-bold rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-sm appearance-none cursor-pointer"
          >
            <option value="all">Semua Status</option>
            <option value="active">Cabang Aktif</option>
            <option value="inactive">Non-Aktif</option>
          </select>
        </div>
      </div>

      {/* Grid Cards (Menggantikan Table Lama) */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 bg-white rounded-[2rem] border border-slate-100 shadow-sm">
          <Loader2 className="animate-spin mb-4" size={32} />
          <p className="font-medium">Menghubungkan ke database...</p>
        </div>
      ) : filteredBranches.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 bg-white rounded-[2rem] border border-slate-100 shadow-sm animate-in zoom-in-95 duration-300">
          <Store size={48} className="mb-4 text-slate-200" />
          <p className="font-bold text-slate-500">Cabang tidak ditemukan.</p>
          <p className="text-sm mt-1">Coba sesuaikan filter atau kata kunci pencarian.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBranches.map((branch) => (
            <div 
              key={branch.id}
              onClick={() => setSelectedBranch(branch)}
              className="group bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-emerald-600/5 hover:border-emerald-200 transition-all cursor-pointer relative overflow-hidden"
            >
              {/* Garis Indikator Status di Atas Card */}
              <div className={`absolute top-0 left-0 w-full h-1.5 transition-colors ${branch.is_active ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
              
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3.5 rounded-2xl transition-colors ${branch.is_active ? 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100' : 'bg-slate-100 text-slate-400'}`}>
                  <Store size={24} />
                </div>
                <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border ${
                  branch.is_active ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-slate-50 text-slate-400 border-slate-200'
                }`}>
                  {branch.is_active ? 'Aktif' : 'Non-Aktif'}
                </span>
              </div>

              <h3 className="font-extrabold text-slate-800 text-xl group-hover:text-emerald-600 transition-colors mb-2 line-clamp-1">
                {branch.name}
              </h3>
              
              <p className="text-sm text-slate-500 font-medium flex items-center gap-2">
                <Users size={16} className="text-slate-400" /> 
                <span className="line-clamp-1">{branch.profiles?.full_name || 'Belum ada Owner'}</span>
              </p>

              <div className="mt-6 pt-4 border-t border-slate-50 flex justify-between items-center text-slate-400 group-hover:text-emerald-500 transition-colors">
                <span className="text-xs font-bold uppercase tracking-widest">Kelola Cabang</span>
                <ChevronRight size={18} className="transform group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* --- MODAL TAMBAH CABANG --- */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-extrabold text-2xl text-slate-900">Cabang Baru</h3>
                <button onClick={() => setIsAddModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"><X size={24} /></button>
              </div>
              <form onSubmit={handleAddBranch} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Nama Apotek</label>
                  <input type="text" required placeholder="Cth: Apotek BBA Pusat" value={newBranchForm.name} onChange={e => setNewBranchForm({...newBranchForm, name: e.target.value})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-bold text-slate-700" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Pilih Owner</label>
                  <div className="relative">
                    <select value={newBranchForm.owner_id} onChange={e => setNewBranchForm({...newBranchForm, owner_id: e.target.value})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-bold text-slate-700 appearance-none cursor-pointer">
                      <option value="">-- Tanpa Owner (Draft) --</option>
                      {owners.map(o => <option key={o.id} value={o.id}>{o.full_name}</option>)}
                    </select>
                    <ChevronRight size={16} className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none rotate-90" />
                  </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setIsAddModalOpen(false)} className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-colors">Batal</button>
                  <button type="submit" disabled={isSubmitting} className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/20 active:scale-95 transition-all disabled:opacity-70 disabled:cursor-not-allowed">
                    {isSubmitting ? 'Menyimpan...' : 'Buat Cabang'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Branches;