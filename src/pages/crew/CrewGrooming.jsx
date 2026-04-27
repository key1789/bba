// File: src/pages/crew/CrewGrooming.jsx
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext } from 'react-router-dom';
import { Camera, Image as ImageIcon, Send, CheckCircle2, AlertCircle, Loader2, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';

const CrewGrooming = () => {
  const { userProfile } = useOutletContext();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const [selfieFile, setSelfieFile] = useState(null);
  const [storeFile, setStoreFile] = useState(null);

  const safeRevokeObjectUrl = useCallback((url) => {
    if (!url) return;
    // Delay revoke to avoid race with <img> still decoding blob.
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }, []);

  // Membersihkan URL memori agar HP tidak lemot
  useEffect(() => {
    return () => {
      safeRevokeObjectUrl(selfieFile?.previewUrl);
      safeRevokeObjectUrl(storeFile?.previewUrl);
    };
  }, [safeRevokeObjectUrl, selfieFile, storeFile]);

  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      if (type === 'selfie') {
        safeRevokeObjectUrl(selfieFile?.previewUrl);
        setSelfieFile({ file, previewUrl });
      } else {
        safeRevokeObjectUrl(storeFile?.previewUrl);
        setStoreFile({ file, previewUrl });
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selfieFile || !storeFile) return toast.error("Wajib lampirkan kedua foto!");
    
    setIsSubmitting(true);
    const today = new Date().toISOString().split('T')[0];

    try {
      const uploadedPaths = [];
      const uploadImage = async (fileObj, folder) => {
        const fileExt = fileObj.file.name.split('.').pop();
        const pathName = `${userProfile.branch_id}/${userProfile.id}/${today.slice(0,7)}/${folder}_${Date.now()}.${fileExt}`;
        
        const { error } = await supabase.storage
          .from('grooming')
          .upload(pathName, fileObj.file);

        if (error) {
          console.error(`🚨 ERROR STORAGE (${folder}):`, error);
          throw new Error(`Gagal upload foto. Pastikan bucket 'grooming' sudah dibuat!`);
        }

        uploadedPaths.push(pathName);
        return pathName;
      };

      const [urlSelfie, urlStore] = await Promise.all([
        uploadImage(selfieFile, 'selfie'),
        uploadImage(storeFile, 'store')
      ]);

      // Insert ke database TANPA bba_rating (biar gak kena constraint error)
      const { error: dbError } = await supabase
        .from('addon_grooming_logs')
        .insert([{
          crew_id: userProfile.id,
          branch_id: userProfile.branch_id,
          date: today,
          selfie_image_url: urlSelfie,
          store_image_url: urlStore
        }]);

      if (dbError) {
        if (uploadedPaths.length > 0) {
          await supabase.storage.from('grooming').remove(uploadedPaths);
        }
        console.error("🚨 ERROR DATABASE:", dbError);
        if (dbError.code === '23505') throw new Error("Kamu sudah mengirim laporan 5R hari ini!");
        throw new Error(dbError.message);
      }

      setIsSuccess(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-in zoom-in duration-300">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-5 shadow-sm border border-emerald-200">
          <CheckCircle2 size={40} />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">5R Terkirim!</h2>
        <p className="text-slate-500 mt-2 text-center max-w-xs font-medium text-sm">Terima kasih sudah menjaga standar kebersihan toko hari ini.</p>
        <button onClick={() => setIsSuccess(false)} className="mt-8 text-emerald-600 hover:text-emerald-700 font-bold text-sm flex items-center gap-2 transition-colors">
          <RotateCcw size={16} /> Kirim Laporan Lainnya
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      
      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-emerald-100 text-emerald-600 rounded-xl"><Camera size={24} /></div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Lapor 5R & Grooming</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Verifikasi Kebersihan Harian</p>
        </div>
      </div>

      {/* ALERT INFO */}
      <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex gap-3 text-amber-800 shadow-sm">
        <AlertCircle size={18} className="shrink-0 text-amber-500 mt-0.5" />
        <p className="text-xs font-medium leading-relaxed">Pastikan pencahayaan terang dan foto tidak buram. Laporan ini dinilai langsung oleh tim BBA.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        
        {/* FOTO 1: SELFIE */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-3">
          <h3 className="font-bold text-slate-800 text-sm">1. Foto Selfie Seragam</h3>
          <div className="relative">
            {selfieFile ? (
              <div className="relative w-full h-56 max-w-[280px] mx-auto rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                <img src={selfieFile.previewUrl} alt="Preview" className="w-full h-full object-cover" />
                <button type="button" onClick={() => {
                  safeRevokeObjectUrl(selfieFile?.previewUrl);
                  setSelfieFile(null);
                }} className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-sm text-white px-3 py-1.5 rounded-lg text-xs font-bold">Ganti Foto</button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 transition-colors cursor-pointer group">
                <Camera size={32} className="text-slate-400 group-hover:text-emerald-500 transition-colors mb-2" />
                <span className="text-xs font-bold text-slate-500 group-hover:text-emerald-600">Ambil Foto Selfie</span>
                <input type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => handleFileChange(e, 'selfie')} />
              </label>
            )}
          </div>
        </div>

        {/* FOTO 2: KONDISI TOKO */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-3">
          <h3 className="font-bold text-slate-800 text-sm">2. Foto Kondisi Toko (5R)</h3>
          <div className="relative">
            {storeFile ? (
              <div className="relative w-full h-56 max-w-[280px] mx-auto rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                <img src={storeFile.previewUrl} alt="Preview" className="w-full h-full object-cover" />
                <button type="button" onClick={() => {
                  safeRevokeObjectUrl(storeFile?.previewUrl);
                  setStoreFile(null);
                }} className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-sm text-white px-3 py-1.5 rounded-lg text-xs font-bold">Ganti Foto</button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 transition-colors cursor-pointer group">
                <ImageIcon size={32} className="text-slate-400 group-hover:text-emerald-500 transition-colors mb-2" />
                <span className="text-xs font-bold text-slate-500 group-hover:text-emerald-600">Jepret Area Toko</span>
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFileChange(e, 'store')} />
              </label>
            )}
          </div>
        </div>

        <button 
          type="submit" 
          disabled={isSubmitting || !selfieFile || !storeFile} 
          className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 text-white font-bold rounded-xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 text-sm"
        >
          {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />} 
          {isSubmitting ? 'Mengirim Data...' : 'Kirim Laporan 5R'}
        </button>
      </form>
    </div>
  );
};

export default CrewGrooming;