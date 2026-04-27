// File: src/layouts/BbaLayout.jsx
import { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, Building2, Store, Users, 
  ClipboardCheck, ReceiptText, LogOut, Package,
  ChevronRight, Bell, PanelLeftClose, PanelLeftOpen
} from 'lucide-react';

const BbaLayout = () => {
  const { userProfile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Menu dengan tambahan Master Produk
  const menuItems = [
    { name: 'Dashboard', path: '/bba', icon: <LayoutDashboard size={20} /> },
    { name: 'Data Owner', path: '/bba/owners', icon: <Building2 size={20} /> },
    { name: 'Data Cabang', path: '/bba/branches', icon: <Store size={20} /> },
    { name: 'Master Produk', path: '/bba/products', icon: <Package size={20} /> },
    { name: 'Data User', path: '/bba/users', icon: <Users size={20} /> },
    { name: 'Appraisal Room', path: '/bba/appraisal', icon: <ClipboardCheck size={20} /> },
    { name: 'Billing', path: '/bba/billing', icon: <ReceiptText size={20} /> },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Di dalam BbaLayout.jsx
return (
  <div className="flex h-screen bg-slate-50 font-sans antialiased text-slate-900">
    {/* SIDEBAR - Lebih Modern */}
    <aside className={`${isSidebarOpen ? 'w-72' : 'w-20'} bg-slate-900 transition-all duration-300 flex flex-col z-50 shadow-2xl`}>
       {/* Logo Area dengan Padding yang lega */}
       <div className="p-8 mb-4">
         <div className="w-10 h-10 bg-emerald-500 rounded-2xl rotate-3 shadow-lg shadow-emerald-500/20 flex items-center justify-center font-black text-white text-xl">B</div>
       </div>
       
       <nav className="flex-1 px-4 space-y-2">
         {menuItems.map((item) => (
           <Link 
             key={item.path} 
             to={item.path}
             className={`flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-300 group ${
               location.pathname === item.path 
               ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 scale-[1.02]' 
               : 'text-slate-400 hover:bg-white/5 hover:text-white'
             }`}
           >
             <div className={`${location.pathname === item.path ? 'text-white' : 'group-hover:text-indigo-400'} transition-colors`}>
               {item.icon}
             </div>
             {isSidebarOpen && <span className="font-bold text-sm tracking-wide">{item.name}</span>}
           </Link>
         ))}
       </nav>
    </aside>

    {/* MAIN CONTENT */}
    <main className="flex-1 flex flex-col overflow-hidden relative">
      {/* TOP NAV - Cleaner & Floating Feel */}
      <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-100 flex items-center justify-between px-8 sticky top-0 z-40">
        <div className="flex items-center gap-4">
           <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400">
             {isSidebarOpen ? <PanelLeftClose size={20}/> : <PanelLeftOpen size={20}/>}
           </button>
           <div className="h-6 w-[1px] bg-slate-200 mx-2"></div>
           {/* Breadcrumb yang lebih proper */}
           <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Portal BBA</span>
        </div>
        
        {/* Profile Area */}
        <div className="flex items-center gap-4 bg-slate-50 p-1.5 pl-4 rounded-2xl border border-slate-100">
           <div className="text-right">
             <p className="text-xs font-black text-slate-800 leading-none">{userProfile?.full_name}</p>
             <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-tighter mt-1">Super Admin</p>
           </div>
           <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold shadow-inner">
             {userProfile?.full_name?.charAt(0)}
           </div>
           {userProfile && (
             <button
               onClick={handleLogout}
               className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
             >
               <LogOut size={18} />
             </button>
           )}
        </div>
      </header>

      {/* PAGE SCROLL AREA */}
      <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-slate-50/50">
        {/* Wrapper Otomatis untuk Judul Halaman */}
        <div className="max-w-7xl mx-auto space-y-8">
           {/* Outlet adalah tempat halaman (Users, Products, dll) muncul */}
           <Outlet />
        </div>
      </div>
    </main>
  </div>
);
};

export default BbaLayout;