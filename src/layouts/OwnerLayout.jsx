// File: src/layouts/OwnerLayout.jsx
import { useState, useEffect, useCallback } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { 
  LayoutDashboard, Store, Receipt, 
  LogOut, Crown, TrendingUp, CreditCard
} from 'lucide-react';

const OwnerLayout = () => {
  const { userProfile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [myBranches, setMyBranches] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchMyBranches = useCallback(async () => {
    if (!userProfile?.id) return;
    // Tarik semua cabang yang dimiliki oleh owner ini
    const { data } = await supabase
      .from('branches')
      .select('*')
      .eq('owner_id', userProfile.id)
      .eq('is_active', true);
      
    if (data) setMyBranches(data);
    setLoading(false);
  }, [userProfile]);

  useEffect(() => {
    fetchMyBranches();
  }, [fetchMyBranches]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (loading) return <div className="min-h-screen bg-slate-50 flex items-center justify-center text-amber-600 font-bold">Memuat Executive Portal...</div>;

  const navItems = [
    { name: 'Dashboard', path: '/owner', icon: <LayoutDashboard size={22} /> },
    { name: 'Apotek Saya', path: '/owner/branches', icon: <Store size={22} /> },
    { name: 'Laporan', path: '/owner/reports', icon: <TrendingUp size={22} /> },
    { name: 'Tagihan', path: '/owner/billing', icon: <CreditCard size={22} /> },
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      
      {/* DESKTOP SIDEBAR (Sembunyi di HP, Muncul di Layar md ke atas) */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-white h-full shadow-2xl">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-10 h-10 bg-amber-500 text-slate-900 rounded-xl flex items-center justify-center font-bold">
            <Crown size={20} />
          </div>
          <div>
            <h1 className="font-black text-sm tracking-widest uppercase text-amber-500">BBA Executive</h1>
            <p className="text-[10px] text-slate-400">Portal Pemilik Apotek</p>
          </div>
        </div>

        <div className="p-6">
          <p className="text-xs text-slate-500 mb-2 font-medium">Halo, Bapak/Ibu</p>
          <p className="font-bold text-lg leading-tight">{userProfile?.full_name}</p>
        </div>

        <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== '/owner' && location.pathname.startsWith(item.path));
            return (
              <Link key={item.path} to={item.path} className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm ${isActive ? 'bg-amber-500 text-slate-900 shadow-lg shadow-amber-500/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                {item.icon} {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-800 text-rose-400 rounded-xl hover:bg-slate-700 transition-colors text-sm font-bold">
            <LogOut size={18} /> Keluar
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER (Muncul di HP, Sembunyi di Desktop) */}
      <div className="md:hidden fixed top-0 left-0 right-0 bg-slate-900 text-white px-5 py-4 flex items-center justify-between shadow-md z-40">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-amber-500 text-slate-900 rounded-lg flex items-center justify-center font-bold">
            <Crown size={16} />
          </div>
          <h1 className="font-black text-sm tracking-widest uppercase text-amber-500">BBA Executive</h1>
        </div>
        {userProfile && (
          <button onClick={handleLogout} className="text-rose-400 p-2">
            <LogOut size={20} />
          </button>
        )}
      </div>

      {/* KONTEN UTAMA */}
      <main className="flex-1 h-full overflow-y-auto pt-16 md:pt-0 pb-20 md:pb-0 relative custom-scrollbar">
        <Outlet context={{ myBranches, userProfile }} />
      </main>

      {/* MOBILE BOTTOM NAVIGATION (Muncul di HP, Sembunyi di Desktop) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900 text-white px-2 py-2 flex justify-around items-center z-50 rounded-t-3xl shadow-[0_-10px_20px_rgba(0,0,0,0.2)] pb-safe border-t border-slate-800">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || (item.path !== '/owner' && location.pathname.startsWith(item.path));
          return (
            <Link key={item.path} to={item.path} className={`flex flex-col items-center p-2 rounded-xl min-w-[64px] transition-all ${isActive ? 'text-amber-500 -translate-y-2' : 'text-slate-500 hover:text-slate-300'}`}>
              <div className={`${isActive ? 'bg-amber-500/10 p-2 rounded-xl shadow-[0_0_15px_rgba(245,158,11,0.2)]' : 'p-2'}`}>{item.icon}</div>
              <span className={`text-[9px] font-bold mt-1 ${isActive ? 'text-amber-500' : 'text-slate-500'}`}>{item.name}</span>
            </Link>
          );
        })}
      </nav>

    </div>
  );
};

export default OwnerLayout;