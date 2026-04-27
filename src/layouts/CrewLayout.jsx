// File: src/layouts/CrewLayout.jsx
import { useState, useEffect, useCallback } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { 
  Home, Receipt, CalendarClock, Camera, 
  MessageSquare, LogOut, ShieldCheck 
} from 'lucide-react';

const CrewLayout = () => {
  const { userProfile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [branchConfig, setBranchConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchBranchConfig = useCallback(async () => {
    if (!userProfile?.branch_id) {
      setLoading(false);
      return;
    }
    
    // Cek fitur apa aja yang diaktifkan BBA untuk cabang kru ini
    const { data } = await supabase
      .from('branches')
      .select('*')
      .eq('id', userProfile.branch_id)
      .single();
      
    if (data) setBranchConfig(data);
    setLoading(false);
  }, [userProfile]);

  useEffect(() => {
    fetchBranchConfig();
  }, [fetchBranchConfig]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-emerald-600 font-bold">
        Memuat Portal Crew...
      </div>
    );
  }

  // --- MENU DINAMIS BERDASARKAN ADD-ON ---
  const navItems = [
    { name: 'Home', path: '/crew', icon: <Home size={22} /> },
    { name: 'Lapor', path: '/crew/sales', icon: <Receipt size={22} /> },
  ];

  if (branchConfig?.addon_absensi) navItems.push({ name: 'Shift', path: '/crew/shift', icon: <CalendarClock size={22} /> });
  if (branchConfig?.addon_grooming) navItems.push({ name: '5R', path: '/crew/grooming', icon: <Camera size={22} /> });
  if (branchConfig?.addon_peer_review) navItems.push({ name: 'Review', path: '/crew/review', icon: <MessageSquare size={22} /> });

  return (
    <div className="bg-slate-100 min-h-screen font-sans text-slate-900 pb-20">
      
      {/* HEADER MOBILE */}
      <header className="bg-white px-5 py-4 flex items-center justify-between shadow-sm sticky top-0 z-40 rounded-b-3xl mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center font-bold">
            {userProfile?.full_name?.charAt(0) || 'C'}
          </div>
          <div>
            <h1 className="font-bold text-sm text-slate-800 leading-tight">{userProfile?.full_name}</h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">{branchConfig?.name}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {/* TOMBOL BALIK KE ADMIN (Cuma muncul buat Admin Toko) */}
          {userProfile?.role === 'admin_toko' && (
            <Link 
              to="/admin" 
              className="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-3 py-2 rounded-xl text-[10px] font-black uppercase border border-indigo-100 transition-all hover:bg-indigo-100"
            >
              <ShieldCheck size={16} /> Mode Admin
            </Link>
          )}
          
          {userProfile && (
            <button onClick={handleLogout} className="p-2 text-rose-500 hover:bg-rose-50 rounded-full transition-colors">
              <LogOut size={20} />
            </button>
          )}
        </div>
      </header>

      {/* KONTEN UTAMA (Kirim data branchConfig ke anak-anaknya) */}
      <main className="px-4">
        <Outlet context={{ branchConfig, userProfile }} />
      </main>

      {/* BOTTOM NAVIGATION (Gaya Aplikasi HP) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-2 py-2 flex justify-around items-center z-50 pb-safe">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || (item.path !== '/crew' && location.pathname.startsWith(item.path));
          return (
            <Link 
              key={item.path} 
              to={item.path} 
              className={`flex flex-col items-center p-2 rounded-xl min-w-[60px] transition-all ${isActive ? 'text-emerald-600 -translate-y-1' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <div className={`${isActive ? 'bg-emerald-50 p-1.5 rounded-xl' : 'p-1.5'}`}>
                {item.icon}
              </div>
              <span className={`text-[9px] font-bold mt-1 ${isActive ? 'text-emerald-600' : 'text-slate-500'}`}>
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default CrewLayout;