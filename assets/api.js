/* Backend Supabase: tidak menggunakan Google Apps Script. */
(function () {
  "use strict";
  const cfg = window.SKM_CONFIG || {};
  if (!window.supabase || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || cfg.SUPABASE_URL.includes("PROJECT-ID")) {
    console.error("Konfigurasi Supabase belum lengkap. Periksa assets/config.js.");
  }
  const client = window.supabase && cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY
    ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      }) : null;

  function ready() {
    if (!client) throw new Error("Supabase belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_ANON_KEY pada assets/config.js.");
  }
  window.SKM_API = {
    client,
    async call(action, payload) {
      ready();
      payload = payload || {};
      if (action === "submit") {
        const row = {
          nama: String(payload.nama || "").trim(),
          desa: String(payload.desa || "").trim(),
          kecamatan: String(payload.kecamatan || "").trim(),
          service_type: payload.serviceType,
          answers: payload.answers,
          answer_elements: payload.answerElements,
          saran: String(payload.saran || "").trim()
        };
        if (!row.nama || !row.desa || !row.kecamatan) throw new Error("Nama, desa, dan kecamatan wajib diisi.");
        const { data, error } = await client.from("skm_responses").insert(row).select("id,created_at,ikm,grade,element_scores,service_type").single();
        if (error) throw new Error(error.message);
        return { success: true, data: { id: data.id, timestamp: data.created_at, ikm: Number(data.ikm), grade: data.grade, elementScores: data.element_scores, serviceType: data.service_type } };
      }
      if (action === "login") {
        const { data, error } = await client.auth.signInWithPassword({
          email: String(payload.username || "").trim(), password: String(payload.password || "")
        });
        if (error) throw new Error(error.message);
        return { success: true, token: data.session.access_token, expiresIn: data.session.expires_in };
      }
      if (action === "dashboard") {
        const { data: sessionData, error: sessionError } = await client.auth.getSession();
        if (sessionError || !sessionData.session) throw new Error("Sesi admin tidak valid. Silakan login kembali.");
        const { data, error } = await client.from("skm_responses").select("id,created_at,nama,desa,kecamatan,answers,element_scores,ikm,grade,saran,service_type,answer_elements").order("created_at", { ascending: false }).limit(10000);
        if (error) throw new Error(error.message);
        return { success: true, rows: (data || []).map(r => ({
          id: r.id, timestamp: r.created_at, nama: r.nama, desa: r.desa, kecamatan: r.kecamatan,
          answers: r.answers || [], elementScores: r.element_scores || {}, ikm: Number(r.ikm || 0),
          grade: r.grade || "", saran: r.saran || "", serviceType: r.service_type || "", answerElements: r.answer_elements || []
        })) };
      }
      if (action === "logout") {
        const { error } = await client.auth.signOut();
        if (error) throw new Error(error.message);
        return { success: true };
      }
      throw new Error("Aksi tidak dikenal: " + action);
    }
  };
  console.info("SKM API siap menggunakan Supabase.");
})();
