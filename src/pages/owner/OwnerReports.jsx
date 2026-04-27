// File: src/pages/owner/OwnerReports.jsx
import { lazy, Suspense, useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext } from 'react-router-dom';
import { TrendingUp, Award, Store, Crown, Medal, Activity } from 'lucide-react';

const OwnerOmzetChart = lazy(() => import('./components/OwnerOmzetChart'));

const OwnerReports = () => {
  const { myBranches } = useOutletContext();
  const [loading, setLoading] = useState(true);
  const [branchRanking, setBranchRanking] = useState([]);
  const [crewRanking, setCrewRanking] = useState([]);
  const [chartData, setChartData] = useState([]); // State untuk grafik
  const [selectedMonth, setSelectedMonth] = useState(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);

  const fetchReportData = useCallback(async () => {
    setLoading(true);
    const branchIds = myBranches.map(b => b.id);
    
    const year = parseInt(selectedMonth.split('-')[0]);
    const month = parseInt(selectedMonth.split('-')[1]);
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

    const { data } = await supabase
      .from('daily_reports')
      .select(`
        omzet_amount, 
        report_date,
        branch_id, 
        crew_id,
        profiles!daily_reports_crew_id_fkey(full_name)
      `)
      .in('branch_id', branchIds)
      .eq('status', 'approved')
      .gte('report_date', startDate)
      .lte('report_date', endDate);

    if (data) {
      let bStats = {};
      let cStats = {};
      
      // Siapkan wadah untuk grafik harian (Tanggal 1 s/d Akhir Bulan)
      let dailyTrend = {};
      for (let i = 1; i <= lastDay; i++) {
        dailyTrend[String(i).padStart(2, '0')] = 0;
      }

      data.forEach(row => {
        const omzet = Number(row.omzet_amount) || 0;
        const dateDay = row.report_date.split('-')[2]; // Ambil tanggalnya aja (ex: "15")

        // 1. Grouping Harian (Untuk Grafik)
        if (dailyTrend[dateDay] !== undefined) {
          dailyTrend[dateDay] += omzet;
        }

        // 2. Grouping Cabang
        if (!bStats[row.branch_id]) bStats[row.branch_id] = 0;
        bStats[row.branch_id] += omzet;

        // 3. Grouping Karyawan
        const crewName = row.profiles?.full_name || 'Kru Tidak Diketahui';
        if (!cStats[row.crew_id]) cStats[row.crew_id] = { name: crewName, total: 0, branchId: row.branch_id };
        cStats[row.crew_id].total += omzet;
      });

      // Format data untuk Recharts
      const formattedChartData = Object.keys(dailyTrend).map(day => ({
        tgl: day,
        omzet: dailyTrend[day]
      }));

      const sortedBranches = Object.keys(bStats).map(id => ({
        id, name: myBranches.find(b => b.id === id)?.name || 'Unknown Branch', total: bStats[id]
      })).sort((a, b) => b.total - a.total);

      const sortedCrews = Object.keys(cStats).map(id => ({
        id, name: cStats[id].name, branchName: myBranches.find(b => b.id === cStats[id].branchId)?.name || '', total: cStats[id].total
      })).sort((a, b) => b.total - a.total);

      setChartData(formattedChartData);
      setBranchRanking(sortedBranches);
      setCrewRanking(sortedCrews);
    }
    setLoading(false);
  }, [myBranches, selectedMonth]);

  useEffect(() => {
    if (myBranches.length > 0) fetchReportData();
    else setLoading(false);
  }, [myBranches, fetchReportData]);

  const maxBranchOmzet = branchRanking.length > 0 ? branchRanking[0].total : 1;

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-24">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 flex items-center gap-3">
            <TrendingUp className="text-amber-500" size={28} /> Analytics & Laporan
          </h1>
          <p className="text-slate-500 mt-1">Pantau performa cabang dan klasemen karyawan terbaik.</p>
        </div>
        <input 
          type="month" 
          value={selectedMonth} 
          onChange={e => setSelectedMonth(e.target.value)}
          className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 font-bold text-slate-700 shadow-sm" 
        />
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-400 font-bold animate-pulse">Memuat visualisasi data...</div>
      ) : (
        <>
          {/* GRAFIK TREN OMZET HARIAN */}
          <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><Activity size={20} /></div>
              <div>
                <h2 className="text-lg font-black text-slate-800">Tren Omzet Harian</h2>
                <p className="text-xs text-slate-400 font-medium">Akumulasi seluruh apotek</p>
              </div>
            </div>
            
            <Suspense fallback={<div className="h-64 w-full animate-pulse bg-slate-50 rounded-2xl" />}>
              <OwnerOmzetChart chartData={chartData} selectedMonth={selectedMonth} />
            </Suspense>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* KIRI: RANKING CABANG */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-slate-900 text-amber-500 rounded-xl"><Store size={20} /></div>
                <h2 className="text-lg font-black text-slate-800">Peringkat Apotek</h2>
              </div>
              {branchRanking.length === 0 ? (
                <p className="text-center text-slate-400 py-10 text-sm">Belum ada data omzet.</p>
              ) : (
                <div className="space-y-6">
                  {branchRanking.map((branch, index) => (
                    <div key={branch.id} className="relative">
                      <div className="flex justify-between items-end mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-400 w-4">{index + 1}.</span>
                          <span className="font-bold text-slate-800">{branch.name}</span>
                        </div>
                        <span className="text-sm font-black text-slate-700">Rp {branch.total.toLocaleString('id-ID')}</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-1000 ${index === 0 ? 'bg-amber-500' : 'bg-slate-800'}`} style={{ width: `${(branch.total / maxBranchOmzet) * 100}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* KANAN: LEADERBOARD KARYAWAN */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-amber-100 text-amber-600 rounded-xl"><Award size={20} /></div>
                <h2 className="text-lg font-black text-slate-800">Top Performers (Kasir)</h2>
              </div>
              {crewRanking.length === 0 ? (
                <p className="text-center text-slate-400 py-10 text-sm">Belum ada data omzet.</p>
              ) : (
                <div className="space-y-4">
                  {crewRanking.slice(0, 10).map((crew, index) => (
                    <div key={crew.id} className={`flex items-center p-4 rounded-2xl border transition-all ${index === 0 ? 'bg-gradient-to-r from-amber-50 to-white border-amber-200' : 'bg-white border-slate-100'}`}>
                      <div className="w-10 flex justify-center">
                        {index === 0 ? <Crown className="text-amber-500" size={24} /> : 
                         index === 1 ? <Medal className="text-slate-400" size={24} /> : 
                         index === 2 ? <Medal className="text-amber-700" size={24} /> : 
                         <span className="font-black text-slate-300">{index + 1}</span>}
                      </div>
                      <div className="flex-1 ml-2">
                        <p className={`font-bold ${index === 0 ? 'text-amber-700' : 'text-slate-800'}`}>{crew.name}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{crew.branchName}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-black ${index === 0 ? 'text-amber-600' : 'text-slate-700'}`}>
                          Rp {(crew.total / 1000000).toFixed(1)} Jt
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default OwnerReports;