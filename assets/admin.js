(function () {
  const loginPanel = document.getElementById("loginPanel");
  const dashboardPanel = document.getElementById("dashboardPanel");
  const logoutBtn = document.getElementById("logoutBtn");
  let token = sessionStorage.getItem("skm_admin_session") || "";
  let allRows = [];
  let gradeChart = null, elementChart = null;
  let activePeriod = { type: "all", start: "", end: "", label: "Keseluruhan" };

  document.getElementById("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    const btn = e.submitter; btn.disabled = true; btn.textContent = "Memeriksa...";
    try {
      const res = await window.SKM_API.call("login", {
        username: document.getElementById("username").value.trim(),
        password: document.getElementById("password").value
      });
      if (!res.success) throw new Error(res.message || "Login gagal.");
      token = res.token; sessionStorage.setItem("skm_admin_session", token);
      await loadDashboard();
    } catch (err) { Swal.fire("Login gagal", err.message, "error"); }
    finally { btn.disabled = false; btn.textContent = "Masuk Dashboard"; }
  });

  logoutBtn.addEventListener("click", async () => {
    try { await window.SKM_API.call("logout", { token }); } catch (_) {}
    token = ""; sessionStorage.removeItem("skm_admin_session");
    showLogin();
  });

  document.getElementById("refreshBtn").addEventListener("click", loadDashboard);
  document.getElementById("filterBtn").addEventListener("click", renderRows);
  document.getElementById("searchInput").addEventListener("input", renderRows);
  document.getElementById("excelBtn").addEventListener("click", exportExcel);
  document.getElementById("pdfBtn").addEventListener("click", exportPdf);
  document.getElementById("periodType").addEventListener("change", updatePeriodInputs);
  document.getElementById("applyPeriodBtn").addEventListener("click", applyPeriod);
  document.getElementById("serviceFilter").addEventListener("change", () => { renderDashboard(); renderRows(); });

  function showLogin() {
    loginPanel.classList.remove("hidden"); dashboardPanel.classList.add("hidden"); logoutBtn.classList.add("hidden");
  }
  async function loadDashboard() {
    try {
      const res = await window.SKM_API.call("dashboard", { token });
      if (!res.success) throw new Error(res.message || "Sesi tidak valid.");
      allRows = res.rows || [];
      loginPanel.classList.add("hidden"); dashboardPanel.classList.remove("hidden"); logoutBtn.classList.remove("hidden");
      updatePeriodInputs();
      applyPeriod();
    } catch (err) {
      token = ""; sessionStorage.removeItem("skm_admin_session"); showLogin();
      Swal.fire("Tidak dapat memuat data", err.message, "error");
    }
  }

  function updatePeriodInputs() {
    const type = document.getElementById("periodType").value;
    document.getElementById("periodDateWrap").classList.toggle("hidden", type === "all" || type === "monthly");
    document.getElementById("periodMonthWrap").classList.toggle("hidden", type !== "monthly");
  }

  function applyPeriod() {
    const type = document.getElementById("periodType").value;
    let start = "", end = "", label = "Keseluruhan data";
    if (type === "daily") {
      const date = document.getElementById("periodDate").value;
      if (!date) return Swal.fire("Tanggal belum dipilih", "Pilih tanggal laporan terlebih dahulu.", "warning");
      start = end = date;
      label = "Harian: " + formatDateOnly(date);
    } else if (type === "weekly") {
      const date = document.getElementById("periodDate").value;
      if (!date) return Swal.fire("Tanggal belum dipilih", "Pilih salah satu tanggal dalam minggu laporan.", "warning");
      const d = new Date(date + "T12:00:00");
      const day = (d.getDay() + 6) % 7;
      d.setDate(d.getDate() - day);
      const monday = dateFromLocalDate(d);
      d.setDate(d.getDate() + 6);
      const sunday = dateFromLocalDate(d);
      start = monday; end = sunday;
      label = `Mingguan: ${formatDateOnly(start)} s.d. ${formatDateOnly(end)} (Senin–Minggu)`;
    } else if (type === "monthly") {
      const month = document.getElementById("periodMonth").value;
      if (!month) return Swal.fire("Bulan belum dipilih", "Pilih bulan laporan terlebih dahulu.", "warning");
      start = month + "-01";
      const [y,m] = month.split("-").map(Number);
      end = dateFromLocalDate(new Date(y, m, 0, 12));
      label = "Bulanan: " + formatMonth(month);
    }
    activePeriod = { type, start, end, label };
    document.getElementById("periodDescription").textContent = label;
    renderDashboard();
    renderRows();
  }

  function periodRows() {
    const selected = document.getElementById("serviceFilter").value;
    return allRows.filter(r => {
      const date = dateKey(r.timestamp);
      const inPeriod = (!activePeriod.start || date >= activePeriod.start) &&
                       (!activePeriod.end || date <= activePeriod.end);
      const service = r.serviceType || "Data lama / belum ditentukan";
      const inService = selected === "all" ||
        (selected === "legacy" ? service === "Data lama / belum ditentukan" : service === selected);
      return inPeriod && inService;
    });
  }

  function renderDashboard() {
    const rows = periodRows();
    const total = rows.length;
    const avg = total ? rows.reduce((s, r) => s + Number(r.ikm || 0), 0) / total : 0;
    document.getElementById("total").textContent = total.toLocaleString("id-ID");
    document.getElementById("ikm").textContent = avg.toFixed(2).replace(".", ",");
    document.getElementById("grade").textContent = total ? gradeOf(avg) : "-";
    const dates = rows.map(r => dateKey(r.timestamp)).filter(Boolean).sort();
    document.getElementById("period").textContent = dates.length ? `${formatDateOnly(dates[0])} s.d. ${formatDateOnly(dates[dates.length-1])}` : "-";

    const grades = ["A","B","C","D"].map(g => rows.filter(r => gradeLetter(Number(r.ikm)) === g).length);
    if (gradeChart) gradeChart.destroy();
    gradeChart = new Chart(document.getElementById("gradeChart"), {
      type: "doughnut", data: { labels: ["A · Sangat Baik","B · Baik","C · Kurang Baik","D · Tidak Baik"], datasets: [{ data: grades }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
    });

    const labels = ["Persyaratan","Prosedur","Waktu","Biaya","Produk","Kompetensi","Perilaku","Pengaduan","Sarana"];
    const keys = ["Persyaratan","Sistem, Mekanisme, dan Prosedur","Waktu Penyelesaian","Biaya/Tarif","Produk Spesifikasi Jenis Pelayanan","Kompetensi Pelaksana","Perilaku Pelaksana","Penanganan Pengaduan, Saran dan Masukan","Sarana dan Prasarana"];
    const values = keys.map(k => {
      const vals = rows.map(r => Number((r.elementScores || {})[k] || 0)).filter(v => v > 0);
      return vals.length ? vals.reduce((a,b)=>a+b,0)/vals.length : 0;
    });
    if (elementChart) elementChart.destroy();
    elementChart = new Chart(document.getElementById("elementChart"), {
      type: "bar", data: { labels, datasets: [{ label: "Rata-rata jawaban (1–5)", data: values }] },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 5 } }, plugins: { legend: { display: false } } }
    });
  }

  function renderRows() {
    const q = document.getElementById("searchInput").value.toLowerCase();
    const rows = periodRows().filter(r => {
      const hay = `${r.nama} ${r.desa} ${r.kecamatan}`.toLowerCase();
      return !q || hay.includes(q);
    });
    document.getElementById("respondentRows").innerHTML = rows.length ? rows.map(r => `
      <tr><td>${esc(formatDate(r.timestamp))}</td><td>${esc(r.serviceType || "Data lama / belum ditentukan")}</td><td class="font-semibold">${esc(r.nama)}</td><td>${esc(r.desa)}</td><td>${esc(r.kecamatan)}</td>
      <td class="font-bold text-sky-700">${Number(r.ikm).toFixed(2)}</td><td>${esc(gradeOf(Number(r.ikm)))}</td>
      <td class="max-w-xs whitespace-normal">${esc(r.saran || "-")}</td></tr>`).join("") :
      `<tr><td colspan="8" class="text-center text-slate-400 py-8">Tidak ada data yang cocok.</td></tr>`;
    document.getElementById("rowCount").textContent = `Menampilkan ${rows.length} dari ${periodRows().length} responden · ${document.getElementById("serviceFilter").selectedOptions[0].textContent} · ${activePeriod.label}`;
  }

  // Excel adalah lampiran data internal admin: memuat nama dan jawaban rinci.
  function exportExcel() {
    const rows = searchedPeriodRows();
    if (!rows.length) return Swal.fire("Tidak ada data", "Tidak ada data untuk diekspor.", "info");
    const elementNames = [
      "Persyaratan","Sistem, Mekanisme, dan Prosedur","Waktu Penyelesaian","Biaya/Tarif",
      "Produk Spesifikasi Jenis Pelayanan","Kompetensi Pelaksana","Perilaku Pelaksana",
      "Penanganan Pengaduan, Saran dan Masukan","Sarana dan Prasarana"
    ];
    const data = rows.map(r => {
      const item = {
        Tanggal: formatDate(r.timestamp), "Jenis Pelayanan": r.serviceType || "Data lama / belum ditentukan",
        "Nama Lengkap": r.nama, Desa: r.desa, Kecamatan: r.kecamatan,
        "Indeks SKM": Number(r.ikm), Predikat: gradeOf(Number(r.ikm))
      };
      const questionSet = window.SKM_QUESTION_SETS && window.SKM_QUESTION_SETS[r.serviceType];
      (r.answers || []).forEach((v,i) => {
        item["Nilai Pertanyaan "+(i+1)] = Number(v);
        if (questionSet && questionSet[i]) item["Pilihan Pertanyaan "+(i+1)] = questionSet[i].scale[Number(v)-1] || "";
      });
      elementNames.forEach((name,i) => item["Skor Unsur "+(i+1)+" - "+name] = Number((r.elementScores || {})[name] || 0));
      item["Koreksi / Catatan Tambahan"] = r.saran || "";
      return item;
    });
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    ws["!cols"] = Object.keys(data[0]).map(k => ({ wch: Math.min(36, Math.max(14, k.length + 2)) }));
    XLSX.utils.book_append_sheet(wb, ws, "Data Responden");
    XLSX.writeFile(wb, `Data_SKM_${filePeriodSuffix()}.xlsx`);
  }

  // PDF hanya berisi agregat: tidak pernah menuliskan nama/identitas responden.
  function exportPdf() {
    const rows = periodRows();
    if (!rows.length) return Swal.fire("Tidak ada data", "Tidak ada data pada periode yang dipilih.", "info");
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const avg = rows.reduce((s,r) => s + Number(r.ikm || 0), 0) / rows.length;
    const grade = gradeOf(avg);
    const elementNames = [
      "Persyaratan","Sistem, Mekanisme, dan Prosedur","Waktu Penyelesaian","Biaya/Tarif",
      "Produk Spesifikasi Jenis Pelayanan","Kompetensi Pelaksana","Perilaku Pelaksana",
      "Penanganan Pengaduan, Saran dan Masukan","Sarana dan Prasarana"
    ];
    const elementLabels = ["Persyaratan","Sistem, Mekanisme, dan Prosedur","Waktu Penyelesaian","Biaya/Tarif",
      "Produk Spesifikasi Jenis Pelayanan","Kompetensi Pelaksana","Perilaku Pelaksana",
      "Penanganan Pengaduan, Saran dan Masukan","Sarana dan Prasarana"];
    doc.setFont("helvetica", "bold"); doc.setFontSize(14);
    doc.text("REKAPITULASI SURVEI KEPUASAN MASYARAKAT", 105, 17, { align: "center" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(10);
    const serviceLabel = document.getElementById("serviceFilter").selectedOptions[0].textContent;
    doc.text("Periode: " + activePeriod.label, 14, 27);
    doc.text("Jenis pelayanan: " + serviceLabel, 14, 33);
    doc.text("Tanggal cetak: " + new Date().toLocaleString("id-ID"), 14, 39);
    doc.setFont("helvetica", "bold"); doc.setFontSize(11);
    doc.text("RINGKASAN HASIL", 14, 50);
    doc.autoTable({
      startY: 54,
      head: [["Indikator", "Hasil"]],
      body: [
        ["Jenis pelayanan", serviceLabel],
        ["Jumlah responden", String(rows.length)],
        ["Indeks SKM (skala kustom 20–100)", avg.toFixed(2)],
        ["Predikat mutu pelayanan", grade]
      ],
      theme: "grid", styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [15,108,189] }, columnStyles: { 0: { cellWidth: 95 }, 1: { cellWidth: 75 } }
    });
    doc.setFont("helvetica", "bold"); doc.setFontSize(11);
    doc.text("REKAPITULASI NILAI 9 UNSUR PELAYANAN", 14, doc.lastAutoTable.finalY + 12);
    const body = elementNames.map((name,i) => {
      const scores = rows.map(r => Number((r.elementScores || {})[name] || 0)).filter(v => v > 0);
      const score = scores.length ? scores.reduce((a,b)=>a+b,0)/scores.length : 0;
      return [i+1, elementLabels[i], score ? score.toFixed(2) : "-"];
    });
    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 16,
      head: [["No","Unsur Pelayanan","Rata-rata Nilai (1–5)"]],
      body,
      theme: "grid", styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [15,108,189] }, columnStyles: { 0: { cellWidth: 14 }, 1: { cellWidth: 112 }, 2: { cellWidth: 42, halign: "center" } }
    });
    doc.setFont("helvetica", "italic"); doc.setFontSize(8);
    doc.text("Laporan ini menyajikan data agregat. Identitas responden tidak dicantumkan.", 14, doc.lastAutoTable.finalY + 10);
    doc.save(`Rekap_SKM_${filePeriodSuffix()}.pdf`);
  }

  function searchedPeriodRows() {
    const q = document.getElementById("searchInput").value.toLowerCase();
    return periodRows().filter(r => {
      const hay = `${r.nama} ${r.desa} ${r.kecamatan}`.toLowerCase();
      return !q || hay.includes(q);
    });
  }
  function gradeLetter(n) { return n >= 88.31 ? "A" : n >= 76.61 ? "B" : n >= 65 ? "C" : "D"; }
  function gradeOf(n) { return n >= 88.31 ? "A · Sangat Baik" : n >= 76.61 ? "B · Baik" : n >= 65 ? "C · Kurang Baik" : "D · Tidak Baik"; }
  function dateKey(v) {
    if (!v) return "";
    const d = new Date(v);
    if (isNaN(d)) return String(v).slice(0,10);
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
    const p = Object.fromEntries(parts.map(x => [x.type,x.value]));
    return `${p.year}-${p.month}-${p.day}`;
  }
  function formatDate(v) { const d = new Date(v); return isNaN(d) ? (v || "-") : d.toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }); }
  function formatDateOnly(v) { const [y,m,d] = v.split("-"); return `${d}/${m}/${y}`; }
  function formatMonth(v) { const [y,m] = v.split("-").map(Number); return new Date(y,m-1,1).toLocaleDateString("id-ID",{month:"long",year:"numeric"}); }
  function dateFromLocalDate(d) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
  function filePeriodSuffix() {
    if (!activePeriod.start) return "Keseluruhan";
    return activePeriod.start + (activePeriod.end && activePeriod.end !== activePeriod.start ? "_sd_" + activePeriod.end : "");
  }
  function esc(v) { return String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

  if (token) loadDashboard(); else showLogin();
})();
