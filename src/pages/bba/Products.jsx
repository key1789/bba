// File: src/pages/bba/Products.jsx
import { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import { 
  Package, Plus, Search, Edit2, X, Trash2, 
  Loader2, LayoutList, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ id: null, product_name: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchProducts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('focus_products')
      .select('*')
      .order('product_name', { ascending: true });
    
    if (!error && data) setProducts(data);
    setLoading(false);
  };

  useEffect(() => { fetchProducts(); }, []);

  const openModal = (product = null) => {
    if (product) {
      setFormData({ id: product.id, product_name: product.product_name });
    } else {
      setFormData({ id: null, product_name: '' });
    }
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const payload = { product_name: formData.product_name };

    let error;
    if (formData.id) {
      const res = await supabase.from('focus_products').update(payload).eq('id', formData.id);
      error = res.error;
    } else {
      const res = await supabase.from('focus_products').insert([payload]);
      error = res.error;
    }

    if (error) {
      toast.error("Gagal menyimpan produk");
    } else {
      toast.success(formData.id ? "Produk diperbarui" : "Produk ditambahkan");
      setIsModalOpen(false);
      fetchProducts();
    }
    setIsSubmitting(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Hapus produk ini dari daftar global?")) return;
    const { error } = await supabase.from('focus_products').delete().eq('id', id);
    if (error) toast.error("Produk tidak bisa dihapus karena sedang digunakan di target cabang.");
    else {
      toast.success("Produk dihapus");
      fetchProducts();
    }
  };

  const filteredProducts = products.filter(p => 
    p.product_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            <Package className="text-indigo-600" size={32} />
            Master Produk Fokus
          </h1>
          <p className="text-slate-500 font-medium mt-1">Kelola daftar obat dan produk untuk target KPI seluruh cabang.</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="w-full md:w-auto px-6 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-indigo-600/20 transition-all active:scale-95"
        >
          <Plus size={20}/> Tambah Produk Baru
        </button>
      </div>

      {/* SEARCH BAR */}
      <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text"
            placeholder="Cari nama produk..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl outline-none font-bold text-slate-700 transition-all"
          />
        </div>
        <div className="flex items-center gap-2 px-6 py-3 bg-indigo-50 text-indigo-700 rounded-2xl font-black text-xs uppercase tracking-widest shrink-0">
          <LayoutList size={16} />
          Total: {filteredProducts.length} Produk
        </div>
      </div>

      {/* CONTENT AREA (LIST STYLE) */}
      {loading ? (
        <div className="py-20 flex flex-col items-center text-slate-400">
          <Loader2 className="animate-spin mb-4" size={48} />
          <p className="font-bold uppercase tracking-widest text-xs">Menyusun Katalog...</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="py-20 bg-white rounded-[2.5rem] border border-dashed border-slate-200 flex flex-col items-center text-slate-400">
          <Package size={64} className="mb-4 opacity-20" />
          <p className="font-bold italic">Belum ada produk yang terdaftar.</p>
        </div>
      ) : (
        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
          {/* List Header */}
          <div className="px-8 py-5 bg-slate-50 border-b border-slate-100 items-center justify-between hidden sm:flex">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Detail Produk</span>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-4">Aksi</span>
          </div>

          {/* List Body */}
          <div className="divide-y divide-slate-50">
            {filteredProducts.map((p) => (
              <div key={p.id} className="p-5 sm:px-8 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors group">
                
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shrink-0">
                    <Package size={20} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-black text-slate-800 text-base capitalize truncate">{p.product_name}</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">ID: {p.id.substring(0,8)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:opacity-0 group-hover:opacity-100 transition-opacity ml-16 sm:ml-0">
                  <button 
                    onClick={() => openModal(p)}
                    className="flex-1 sm:flex-none px-4 py-2.5 sm:p-3 bg-white border border-slate-200 hover:border-emerald-200 text-slate-500 hover:text-emerald-600 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Edit2 size={16} /> <span className="sm:hidden">Edit</span>
                  </button>
                  <button 
                    onClick={() => handleDelete(p.id)}
                    className="p-2.5 sm:p-3 bg-white border border-slate-200 hover:border-rose-200 text-slate-500 hover:text-rose-600 rounded-xl transition-all flex items-center justify-center shadow-sm"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL FORM (Tetap Sama) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">
                  {formData.id ? 'Edit Produk' : 'Produk Baru'}
                </h3>
                <p className="text-xs text-slate-500 font-bold mt-1">Gunakan nama yang jelas dan spesifik.</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:bg-rose-50 hover:text-rose-500 transition-all">
                <X size={20}/>
              </button>
            </div>
            
            <form onSubmit={handleSaveProduct} className="p-8 space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Nama Produk / Obat</label>
                <input 
                  type="text" 
                  required 
                  autoFocus
                  value={formData.product_name} 
                  onChange={e => setFormData({...formData, product_name: e.target.value})} 
                  placeholder="Contoh: Amoxicillin 500mg"
                  className="w-full px-5 py-4 bg-slate-50 border border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl outline-none font-bold text-slate-700 transition-all" 
                />
              </div>

              <div className="bg-amber-50 p-4 rounded-2xl flex gap-3 items-start border border-amber-100">
                <AlertCircle className="text-amber-600 shrink-0" size={18} />
                <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
                  Perubahan nama produk akan berimbas pada laporan seluruh cabang yang menggunakan produk ini.
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-all">Batal</button>
                <button 
                  type="submit" 
                  disabled={isSubmitting} 
                  className="flex-[2] py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-lg shadow-indigo-600/20 active:scale-95 transition-all disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="animate-spin mx-auto" size={20}/> : (formData.id ? 'Simpan Perubahan' : 'Tambahkan Produk')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Products;