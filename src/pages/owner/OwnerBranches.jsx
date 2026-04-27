// File: src/pages/owner/OwnerBranches.jsx
import { useOutletContext } from 'react-router-dom';
import { MapPin, User, Phone, ShieldCheck, ArrowRight } from 'lucide-react';

const OwnerBranches = () => {
  const { myBranches } = useOutletContext();

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500 pb-24">
      <div>
        <h1 className="text-2xl md:text-3xl font-black text-slate-900">Apotek Saya</h1>
        <p className="text-slate-500 mt-1">Daftar cabang resmi di bawah kepemilikan Anda.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {myBranches.map((branch) => (
          <div key={branch.id} className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col">
            <div className="p-6 flex-1">
              <div className="flex justify-between items-start mb-4">
                <div className="w-14 h-14 bg-amber-500 text-slate-900 rounded-2xl flex items-center justify-center font-black text-2xl shadow-lg shadow-amber-200">
                  {branch.name.charAt(0)}
                </div>
                <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100">
                  Aktif
                </span>
              </div>
              
              <h2 className="text-xl font-black text-slate-800 mb-4">{branch.name}</h2>
              
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-slate-500">
                  <MapPin size={16} className="shrink-0 text-slate-400" />
                  <p className="text-xs font-medium leading-relaxed">{branch.address || 'Alamat belum diset'}</p>
                </div>
                <div className="flex items-center gap-3 text-slate-500">
                  <ShieldCheck size={16} className="shrink-0 text-indigo-500" />
                  <p className="text-xs font-bold">Admin: <span className="text-slate-700">Terlampir di Pintu BBA</span></p>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Target Bulanan</span>
                <span className="text-sm font-black text-slate-700">Rp {Number(branch.target_omzet || 0).toLocaleString('id-ID')}</span>
              </div>
              <button className="p-2 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-amber-600 hover:border-amber-200 transition-all">
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OwnerBranches;