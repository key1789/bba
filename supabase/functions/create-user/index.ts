import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const allowedRoles = new Set(['crew', 'admin_toko', 'owner', 'super_admin']);

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') ?? '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
      status: 405,
    })
  }

  try {
    const { email, password, full_name, role, branch_id } = await req.json()

    if (!email || !password || !full_name || !role) {
      return new Response(JSON.stringify({ error: 'Data user belum lengkap.' }), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
        status: 400,
      })
    }

    if (!allowedRoles.has(role)) {
      return new Response(JSON.stringify({ error: 'Role tidak valid.' }), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
        status: 400,
      })
    }

    if (password.length < 8) {
      return new Response(JSON.stringify({ error: 'Password minimal 8 karakter.' }), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
        status: 400,
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    const authHeader = req.headers.get('Authorization') ?? ''

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      throw new Error('Konfigurasi Supabase function belum lengkap.')
    }

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: callerData, error: callerError } = await callerClient.auth.getUser()
    if (callerError || !callerData.user?.id) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
        status: 401,
      })
    }

    const { data: callerProfile, error: callerProfileError } = await callerClient
      .from('profiles')
      .select('role, branch_id, is_active')
      .eq('id', callerData.user.id)
      .maybeSingle()

    if (callerProfileError || !callerProfile?.is_active) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
        status: 403,
      })
    }

    const callerRole = callerProfile.role
    const isSuperAdmin = callerRole === 'super_admin' || callerRole === 'superadmin' || callerRole === 'bba'
    const isAdminToko = callerRole === 'admin_toko'

    if (!isSuperAdmin && !isAdminToko) {
      return new Response(JSON.stringify({ error: 'Akses ditolak.' }), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
        status: 403,
      })
    }

    if (isAdminToko && role !== 'crew') {
      return new Response(JSON.stringify({ error: 'Admin toko hanya boleh membuat akun crew.' }), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
        status: 403,
      })
    }

    if (isAdminToko && branch_id !== callerProfile.branch_id) {
      return new Response(JSON.stringify({ error: 'Cabang tidak sesuai akses admin toko.' }), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
        status: 403,
      })
    }

    // Gunakan SERVICE_ROLE_KEY untuk bypass RLS setelah caller lolos verifikasi.
    const supabaseAdmin = createClient(
      supabaseUrl,
      serviceRoleKey
    )

    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true 
    })

    if (authError) throw new Error(authError.message)

    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({ 
        full_name, 
        role, 
        branch_id 
      })
      .eq('id', authUser.user.id)

    if (profileError) throw new Error(profileError.message)

    return new Response(JSON.stringify({ message: 'User created successfully' }), { 
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
      status: 200 
    })

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { 
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
      status: 400 
    })
  }
})