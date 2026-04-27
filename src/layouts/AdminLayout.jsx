// File: src/layouts/AdminLayout.jsx
import { useState, useEffect, useCallback } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { 
  Home, ClipboardCheck, CalendarClock, 
  Star, LogOut, ShieldCheck, UserCircle2,
  RefreshCw
} from 'lucide-react';

const AdminLayout = () => {
  const { userProfile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [branchConfig, setBranchConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchBranchConfig = useCallback(async () => {
    if (!userProfile?.branch_id) return;
    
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <RefreshCw className="animate-spin text-indigo-600" size={32} />
          <p className="text-sm font-bold text-slate-500">Memuat Command Center...</p>
        </div>
      </div>
    );
  }

  // --- MENU NAVIGASI ADMIN ---
  const navItems = [
    { name: 'Home', path: '/admin', icon: <Home size={22} /> },
    { name: 'Verify', path: '/admin/verify', icon: <ClipboardCheck size={22} /> },
  ];

  // Tambahkan menu berdasarkan Add-on
  if (branchConfig?.addon_absensi) {
    navItems.push({ name: 'SDM', path: '/admin/shift', icon: <CalendarClock size={22} /> });
  }
  if (branchConfig?.addon_customer_review) {
    navItems.push({ name: 'Reviews', path: '/admin/reviews', icon: <Star size={22} /> });
  }

  return (
    <div className="bg-slate-50 min-h-screen font-sans text-slate-900 pb-24">
      
      {/* HEADER PORTAL ADMIN */}
      <header className="bg-white/80 backdrop-blur-md px-5 py-4 flex items-center justify-between shadow-sm sticky top-0 z-40 border-b border-indigo-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 text-white rounded-2xl flex items-center justify-center font-bold shadow-lg shadow-indigo-200 relative">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h1 className="font-black text-sm text-slate-800 leading-tight">Admin Portal</h1>
            <p className="text-[10px] text-indigo-500 uppercase tracking-widest font-bold">{branchConfig?.name}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* TOMBOL PINDAH KE MODE CREW */}
          <Link 
            to="/crew" 
            className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-tighter border border-emerald-100 hover:bg-emerald-100 transition-all"
          >
            <UserCircle2 size={16} /> Mode Crew
          </Link>
          
          {userProfile && (
            <button 
              onClick={handleLogout} 
              className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
            >
              <LogOut size={20} />
            </button>
          )}
        </div>
      </header>

      {/* AREA KONTEN UTAMA */}
      <main className="max-w-lg mx-auto p-4 animate-in fade-in duration-500">
        <Outlet context={{ branchConfig, userProfile }} />
      </main>

      {/* BOTTOM NAVIGATION (Mobile Style) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-slate-100 px-4 py-3 flex justify-around items-center z-50 rounded-t-[2rem] shadow-[0_-10px_25px_-5px_rgba(0,0,0,0.05)]">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path));
          
          return (
            <Link 
              key={item.path} 
              to={item.path} 
              className={`flex flex-col items-center p-2 rounded-2xl min-w-[64px] transition-all duration-300 ${isActive ? 'text-indigo-600 scale-110' : 'text-slate-400 opacity-60'}`}
            >
              <div className={`${isActive ? 'bg-indigo-600 text-white p-2 rounded-xl shadow-md' : ''}`}>
                {item.icon}
              </div>
              <span className={`text-[9px] font-black mt-1 uppercase tracking-tighter ${isActive ? 'text-indigo-600' : 'text-slate-500'}`}>
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default AdminLayout;