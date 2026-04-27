// File: src/pages/bba/appraisal/components/KpiEditorModal.jsx
import { X, Target, Info, AlertTriangle } from 'lucide-react';
import KpiFormEngine from "../../KpiFormEngine";

export default function KpiEditorModal({ isOpen, onClose, isLocked, branchId, periodMonth, onUpdateSuccess }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-50 w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-[2.5rem] shadow-2xl flex flex-col animate-in zoom-in duration-300">
        
        {/* HEADER MODAL */}
        <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-white sticky top-0 z-10">
          <div>
            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Sesuaikan Target KPI</h3>
            <p className="text-xs text-slate-500 font-bold flex items-center gap-2 mt-1">
              Override target untuk cabang dan bulan yang sedang dihitung.
            </p>
          </div>
          <button onClick={onClose} className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:bg-rose-50 hover:text-rose-500 transition-all">
            <X size={20}/>
          </button>
        </div>

        {/* BODY MODAL */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          {isLocked && (
            <div className="p-4 mb-6 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3 items-center text-amber-700">
              <AlertTriangle size={20} className="shrink-0" />
              <p className="text-xs font-black uppercase tracking-tight">Penilaian Terkunci: Target tidak dapat diubah (Status: Published).</p>
            </div>
          )}
          
          {/* PANGGIL ENGINE DI SINI */}
          <div className={isLocked ? 'pointer-events-none opacity-60' : ''}>
            <KpiFormEngine 
               branchId={branchId} 
               fixedMonth={periodMonth} // Kunci bulannya
               onSaveSuccess={() => {
                 onUpdateSuccess(); // Trigger refetch di AppraisalRoom
                 onClose(); // Auto-close modal setelah save
               }} 
            />
          </div>
        </div>

      </div>
    </div>
  );
}