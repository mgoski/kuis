(function () {
  const form = document.getElementById("identityForm");
  const identitySection = form.closest("section");
  const survey = document.getElementById("surveySection");
  const questionHost = document.getElementById("questions");
  const submitBtn = document.getElementById("submitSurvey");
  const serviceWrap = document.getElementById("serviceWrap");
  const STORAGE_KEY = "skm_survey_progress_v1";

  let identity = null;
  let selectedService = "";
  // activeQuestions disimpan dalam urutan acak, tetapi setiap butir membawa
  // sourceIndex agar jawaban dikirim kembali dalam urutan baku untuk scoring.
  let activeQuestions = [];
  let answers = Array(10).fill(null); // indeks jawaban selalu indeks baku pertanyaan

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    identity = {
      nama: document.getElementById("nama").value.trim(),
      desa: document.getElementById("desa").value.trim(),
      kecamatan: document.getElementById("kecamatan").value.trim()
    };
    if (!identity.nama || !identity.desa || !identity.kecamatan) return;
    saveProgress("service");
    serviceWrap.classList.remove("hidden");
    serviceWrap.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  document.getElementById("continueService").addEventListener("click", () => {
    const selected = Array.from(document.querySelectorAll("input[name='service']:checked")).map(el => el.value);
    if (!selected.length) {
      Swal.fire("Pilih jenis pelayanan", "Silakan pilih Cetak KTP-el, Aktivasi IKD, atau keduanya.", "warning");
      return;
    }
    selectedService = selected.length === 2 ? "Keduanya" : selected[0];
    const sourceQuestions = window.SKM_QUESTION_SETS[selectedService] || [];
    if (sourceQuestions.length !== 10) {
      Swal.fire("Pertanyaan tidak tersedia", "Daftar pertanyaan untuk layanan ini belum lengkap.", "error");
      return;
    }

    // Acak urutan sekali saat responden menekan Lanjutkan. Simpan urutan
    // indeksnya ke sessionStorage agar reload tidak mengacak ulang.
    const shuffledIndexes = shuffle(Array.from({ length: sourceQuestions.length }, (_, i) => i));
    activeQuestions = shuffledIndexes.map(index => ({ ...sourceQuestions[index], sourceIndex: index }));
    answers = Array(10).fill(null);
    document.getElementById("saran").value = "";
    saveProgress("survey");
    showSurvey();
  });

  function showSurvey() {
    document.getElementById("selectedServiceLabel").textContent = "Jenis pelayanan: " + selectedService;
    renderQuestions();
    identitySection.classList.add("hidden");
    serviceWrap.classList.add("hidden");
    survey.classList.remove("hidden");
    survey.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderQuestions() {
    questionHost.innerHTML = activeQuestions.map((q, i) => `
      <article class="question-card">
        <div class="flex gap-3">
          <span class="question-number">${i + 1}</span>
          <div class="flex-1">
            <p class="text-xs font-bold text-sky-700 mb-1">${escapeHtml(q.element)} · ${escapeHtml(q.service)}</p>
            <h3 class="font-semibold leading-relaxed">${escapeHtml(q.text)}</h3>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-4">
          ${q.scale.map((label, idx) => `
            <label class="answer-option">
              <input type="radio" name="q${q.sourceIndex}" value="${idx + 1}" ${answers[q.sourceIndex] === idx + 1 ? "checked" : ""}>
              <span><small>${escapeHtml(label)}</small></span>
            </label>`).join("")}
        </div>
      </article>`).join("");

    questionHost.querySelectorAll("input[type=radio]").forEach(input => {
      input.addEventListener("change", () => {
        const index = Number(input.name.slice(1));
        answers[index] = Number(input.value);
        saveProgress("survey");
        updateProgress();
      });
    });
    updateProgress();
  }

  function updateProgress() {
    const count = answers.filter(v => v !== null).length;
    const total = 10;
    document.getElementById("progressText").textContent = `${count}/${total}`;
    document.getElementById("progressBar").style.width = `${count / total * 100}%`;
    submitBtn.disabled = count !== total;
  }

  submitBtn.addEventListener("click", async () => {
    if (answers.length !== 10 || answers.some(v => ![1,2,3,4,5].includes(v))) {
      Swal.fire("Belum lengkap", "Mohon jawab seluruh 10 pertanyaan.", "warning"); return;
    }
    const confirmation = await Swal.fire({
      title: "Kirim jawaban survei?",
      text: "Pastikan jawaban Anda sudah benar.",
      icon: "question", showCancelButton: true,
      confirmButtonText: "Ya, kirim", cancelButtonText: "Periksa lagi",
      confirmButtonColor: "#0369a1"
    });
    if (!confirmation.isConfirmed) return;

    submitBtn.disabled = true;
    submitBtn.textContent = "Mengirim...";
    try {
      // Backend memetakan skor berdasarkan urutan baku 10 butir.
      // Karena itu, kirim jawaban dalam sourceIndex 0..9, bukan urutan acak tampilan.
      const canonicalAnswers = Array.from({ length: 10 }, (_, i) => answers[i]);
      const answerElements = window.SKM_QUESTION_SETS[selectedService].map(q => q.element);
      const result = await window.SKM_API.call("submit", {
        ...identity, serviceType: selectedService, answers: canonicalAnswers,
        answerElements: answerElements,
        saran: document.getElementById("saran").value.trim()
      });
      if (!result.success) throw new Error(result.message || "Gagal menyimpan survei.");
      await Swal.fire({
        title: "Terima kasih atas partisipasi Anda!",
        html: `<p class="text-sm text-slate-600">Jawaban survei Anda berhasil disimpan.</p>
          <div class="text-left mt-4 rounded-xl bg-slate-50 p-3 text-sm">
            <div class="flex justify-between gap-3 py-1"><span>Nama</span><b>${escapeHtml(identity.nama)}</b></div>
            <div class="flex justify-between gap-3 py-1"><span>Desa</span><b>${escapeHtml(identity.desa)}</b></div>
            <div class="flex justify-between gap-3 py-1"><span>Kecamatan</span><b>${escapeHtml(identity.kecamatan)}</b></div>
            <div class="flex justify-between gap-3 py-1"><span>Jenis pelayanan</span><b>${escapeHtml(selectedService)}</b></div>
            <div class="flex justify-between gap-3 py-1"><span>Jumlah pertanyaan</span><b>10 pertanyaan</b></div>
          </div>`,
        confirmButtonText: "Selesai", confirmButtonColor: "#0369a1"
      });
      clearProgress();
      form.reset();
      document.querySelectorAll("input[name='service']").forEach(el => el.checked = false);
      answers = Array(10).fill(null); activeQuestions = []; identity = null; selectedService = "";
      survey.classList.add("hidden"); serviceWrap.classList.add("hidden");
      identitySection.classList.remove("hidden");
      questionHost.innerHTML = "";
      document.getElementById("saran").value = "";
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      Swal.fire("Belum berhasil", err.message, "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Kirim Jawaban Survei";
      if (activeQuestions.length) updateProgress();
    }
  });

  document.getElementById("saran").addEventListener("input", () => {
    if (activeQuestions.length) saveProgress("survey");
  });

  function shuffle(items) {
    // Fisher-Yates: setiap urutan memiliki peluang yang setara.
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  function saveProgress(stage) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
        stage, identity, selectedService,
        order: activeQuestions.map(q => q.sourceIndex),
        answers,
        saran: document.getElementById("saran").value
      }));
    } catch (_) { /* Jika penyimpanan sesi tidak tersedia, survei tetap bisa digunakan. */ }
  }

  function restoreProgress() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null"); } catch (_) { return; }
    if (!saved || !saved.identity) return;
    identity = saved.identity;
    document.getElementById("nama").value = identity.nama || "";
    document.getElementById("desa").value = identity.desa || "";
    document.getElementById("kecamatan").value = identity.kecamatan || "";

    if (saved.stage === "survey" && saved.selectedService && Array.isArray(saved.order) && saved.order.length === 10) {
      selectedService = saved.selectedService;
      const sourceQuestions = window.SKM_QUESTION_SETS[selectedService] || [];
      if (sourceQuestions.length === 10 && new Set(saved.order).size === 10 && saved.order.every(i => Number.isInteger(i) && i >= 0 && i < 10)) {
        activeQuestions = saved.order.map(index => ({ ...sourceQuestions[index], sourceIndex: index }));
        answers = Array.isArray(saved.answers) && saved.answers.length === 10 ? saved.answers : Array(10).fill(null);
        document.getElementById("saran").value = saved.saran || "";
        document.querySelectorAll("input[name='service']").forEach(el => el.checked = saved.selectedService === "Keduanya" || el.value === saved.selectedService);
        showSurvey();
        return;
      }
    }
    identitySection.classList.remove("hidden");
    serviceWrap.classList.remove("hidden");
    serviceWrap.scrollIntoView({ behavior: "auto", block: "center" });
  }

  function clearProgress() {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch (_) {}
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  }

  restoreProgress();
})();
