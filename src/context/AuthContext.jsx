// File: src/context/AuthContext.jsx
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);
const LOCAL_USER_ID_KEY = 'bba_hr_user_id';
const PROFILE_FIELDS = 'id, full_name, username, role, branch_id, is_active, created_at';
const ALLOWED_ROLES = ['crew', 'admin_toko', 'super_admin', 'superadmin', 'bba', 'owner'];

// ... (kode import dan inisialisasi context tetap sama) ...

export const AuthProvider = ({ children }) => {
  const [authUser, setAuthUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBranches = useCallback(async () => {
    // ... (fungsi fetchBranches tetap sama) ...
  }, []);

  const clearAuthState = useCallback(() => {
    localStorage.removeItem(LOCAL_USER_ID_KEY);
    setAuthUser(null);
    setUserProfile(null);
    setBranches([]);
  }, []);

  const sanitizeProfile = useCallback((rawProfile) => {
    if (!rawProfile) return null;
    const role = String(rawProfile.role ?? '').trim();
    const isActive = rawProfile.is_active !== false;
    if (!ALLOWED_ROLES.includes(role) || !isActive) return null;

    return {
      ...rawProfile,
      id: rawProfile.id ?? null,
      role,
      is_active: isActive,
      username: String(rawProfile.username ?? '').trim(),
      full_name: String(rawProfile.full_name ?? '').trim(),
    };
  }, []);

  const applyAuthProfile = useCallback(async (rawProfile) => {
    const safeProfile = sanitizeProfile(rawProfile);
    if (!safeProfile?.id) return null;

    setAuthUser({ id: safeProfile.id });
    setUserProfile(safeProfile);

    if (['super_admin', 'superadmin', 'bba', 'owner'].includes(safeProfile.role)) {
      await fetchBranches();
    } else {
      setBranches([]);
    }

    return safeProfile;
  }, [fetchBranches, sanitizeProfile]);

  const loadProfileById = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_FIELDS)
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      return { userProfile: null, error };
    }

    const safeProfile = await applyAuthProfile(data);

    return { userProfile: safeProfile, error: null };
  }, [applyAuthProfile]);

  useEffect(() => {
    const bootstrapSession = async () => {
      const storedUserId = localStorage.getItem(LOCAL_USER_ID_KEY);

      if (!storedUserId) {
        setLoading(false);
        return;
      }

      const { userProfile: loadedUserProfile } = await loadProfileById(storedUserId);
      if (!loadedUserProfile) {
        clearAuthState();
      }

      setLoading(false);
    };

    bootstrapSession();
  }, [clearAuthState, loadProfileById]);

  const login = useCallback(async (username, password) => {
    try {
      const safeUsername = String(username ?? '').trim().toLowerCase();
      const safePassword = String(password ?? '');
      if (!safeUsername || !safePassword) {
        return { error: { message: 'Username atau password wajib diisi' } };
      }

      const { data: authResult, error } = await supabase.rpc('verify_profile_password', {
        p_username: safeUsername,
        p_password: safePassword
      });
      const rpcRow = Array.isArray(authResult) ? authResult[0] : authResult;
      if (error || !rpcRow) {
        return { error: { message: "Username atau password salah" } };
      }

      const resolvedUserId = rpcRow.user_id || rpcRow.id || null;
      const resolvedProfile = {
        id: rpcRow.id ?? rpcRow.user_id ?? null,
        full_name: rpcRow.full_name ?? '',
        username: rpcRow.username ?? '',
        role: rpcRow.role ?? null,
        branch_id: rpcRow.branch_id ?? null,
        is_active: rpcRow.is_active ?? true,
        created_at: rpcRow.created_at ?? null
      };

      if (!resolvedUserId || !resolvedProfile.id) {
        return { error: { message: "Username atau password salah" } };
      }

      const appliedProfile = await applyAuthProfile(resolvedProfile);
      if (!appliedProfile) {
        clearAuthState();
        return { error: { message: "Akun tidak aktif atau role tidak valid." } };
      }

      localStorage.setItem(LOCAL_USER_ID_KEY, resolvedUserId);
      return { error: null };
    } catch {
      return { error: { message: "Gagal terhubung ke database." } };
    }
  }, [applyAuthProfile, clearAuthState]);

  const logout = () => {
    // Cabut tiket, langsung tendang ke luar instan!
    clearAuthState();
  };

  return (
    <AuthContext.Provider value={{ authUser, userProfile, branches, loading, login, logout }}>
      {/* Nggak ada lagi layar putih "Menyiapkan mesin..." yang nyangkut */}
      {!loading && children}
    </AuthContext.Provider>
  );
};