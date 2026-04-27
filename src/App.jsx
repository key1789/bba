// File: src/App.jsx
import { Toaster } from 'react-hot-toast';
import { lazy, Suspense } from 'react';

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// --- IMPORTS ---
const Login = lazy(() => import('./pages/Login'));

// BBA
const BbaLayout = lazy(() => import('./layouts/BbaLayout'));
const Branches = lazy(() => import('./pages/bba/branches/Branches'));
const Users = lazy(() => import('./pages/bba/Users'));
const Owners = lazy(() => import('./pages/bba/Owners'));
const Dashboard = lazy(() => import('./pages/bba/Dashboard'));
const Products = lazy(() => import('./pages/bba/Products'));
const Appraisal = lazy(() => import('./pages/bba/appraisal/Appraisal'));
const Billing = lazy(() => import('./pages/bba/Billing'));

// CREW
const CrewLayout = lazy(() => import('./layouts/CrewLayout'));
const CrewDashboard = lazy(() => import('./pages/crew/CrewDashboard'));
const CrewSales = lazy(() => import('./pages/crew/CrewSales'));
const CrewShift = lazy(() => import('./pages/crew/CrewShift'));
const CrewReview = lazy(() => import('./pages/crew/CrewReview'));
const CrewGrooming = lazy(() => import('./pages/crew/CrewGrooming'));

// ADMIN TOKO
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminVerify = lazy(() => import('./pages/admin/AdminVerify'));
const AdminReviews = lazy(() => import('./pages/admin/AdminReviews'));
const AdminShift = lazy(() => import('./pages/admin/AdminShift'));

// OWNER (EXECUTIVE)
const OwnerLayout = lazy(() => import('./layouts/OwnerLayout'));
const OwnerDashboard = lazy(() => import('./pages/owner/OwnerDashboard'));
const OwnerReports = lazy(() => import('./pages/owner/OwnerReports'));
const OwnerBranches = lazy(() => import('./pages/owner/OwnerBranches'));
const OwnerBilling = lazy(() => import('./pages/owner/OwnerBilling'));

// --- HALAMAN 404 ---
const NotFound = () => (
  <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
    <h1 className="text-6xl font-bold text-emerald-600 mb-4">404</h1>
    <p className="text-xl text-slate-700 font-medium mb-6">Waduh, Ruangan Tidak Ditemukan!</p>
    <a href="/" className="px-6 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all">Kembali ke Dashboard</a>
  </div>
);

const RouteLoader = () => (
  <div className="min-h-screen flex items-center justify-center text-slate-500 font-semibold">
    Memuat halaman...
  </div>
);

// --- KOMPONEN SATPAM ---
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { authUser, userProfile, loading } = useAuth();
  if (loading) return null;
  if (!authUser) return <Navigate to="/login" replace />;
  if (!userProfile) return <Navigate to="/login" replace />; 
  if (!allowedRoles.includes(userProfile.role)) return <Navigate to="/unauthorized" replace />;
  return children;
};

const RootRedirect = () => {
  const { authUser, userProfile, loading } = useAuth();
  if (loading) return null;
  if (!authUser) return <Navigate to="/login" replace />;
  if (!userProfile) return <Navigate to="/login" replace />; 
  
  switch (userProfile.role) {
    case 'crew': return <Navigate to="/crew" replace />;
    case 'admin_toko': return <Navigate to="/admin" replace />;
    case 'super_admin':
    case 'superadmin':
    case 'bba': return <Navigate to="/bba" replace />;
    case 'owner': return <Navigate to="/owner" replace />;
    default: return <Navigate to="/login" replace />;
  }
};

function App() {
  return (
    <AuthProvider>
      {/* Tambahkan baris Toaster ini */}
      <Toaster 
        position="top-center" 
        reverseOrder={false} 
        toastOptions={{
          className: 'text-sm font-bold',
          style: { borderRadius: '16px', background: '#333', color: '#fff' }
        }} 
      />
      
      <Router>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<Login />} />

          {/* =========================================
              PINTU 1: CREW & ADMIN TOKO (MODE CREW)
          ========================================= */}
          <Route path="/crew" element={
            <ProtectedRoute allowedRoles={['crew', 'admin_toko']}>
              <CrewLayout />
            </ProtectedRoute>
          }>
            <Route index element={<CrewDashboard />} />
            <Route path="sales" element={<CrewSales />} />
            <Route path="shift" element={<CrewShift />} />
            <Route path="grooming" element={<CrewGrooming />} />
            <Route path="review" element={<CrewReview />} />
          </Route>

          {/* =========================================
              PINTU 2: ADMIN TOKO (PORTAL MANAJEMEN)
          ========================================= */}
          <Route path="/admin" element={
            <ProtectedRoute allowedRoles={['admin_toko']}>
              <AdminLayout />
            </ProtectedRoute>
          }>
            <Route index element={<AdminDashboard />} />
            <Route path="verify" element={<AdminVerify />} />
            <Route path="reviews" element={<AdminReviews />} />
            <Route path="shift" element={<AdminShift />} />
          </Route>

          {/* =========================================
              PINTU 3: BBA (SUPER ADMIN)
          ========================================= */}
          <Route path="/bba" element={
            <ProtectedRoute allowedRoles={['super_admin', 'superadmin', 'bba']}>
              <BbaLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Dashboard />} /> 
            <Route path="products" element={<Products />} />
            <Route path="owners" element={<Owners />} />
            <Route path="branches" element={<Branches />} />
            <Route path="users" element={<Users />} />
            <Route path="appraisal" element={<Appraisal />} />
            <Route path="billing" element={<Billing />} />
          </Route>

          {/* =========================================
              PINTU 4: OWNER (EXECUTIVE PORTAL)
          ========================================= */}
          <Route path="/owner" element={
            <ProtectedRoute allowedRoles={['owner']}>
              <OwnerLayout />
            </ProtectedRoute>
          }>
            <Route index element={<OwnerDashboard />} />
            <Route path="reports" element={<OwnerReports />} />
            <Route path="branches" element={<OwnerBranches />} />
            <Route path="billing" element={<OwnerBilling />} />
          </Route>
          
            <Route path="/unauthorized" element={<div className="min-h-screen flex items-center justify-center font-bold text-rose-500">Akses Ditolak!</div>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Router>
    </AuthProvider>
  );
}

export default App;