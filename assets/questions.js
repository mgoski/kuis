/*
 * 10 pertanyaan untuk setiap pilihan layanan.
 * Keduanya = 5 butir Cetak KTP-el + 5 butir Aktivasi IKD.
 * Skor internal 1-5 mengikuti urutan opsi; angka tidak ditampilkan ke responden.
 */
(function () {
  const q = (element, service, text, scale) => ({ element, service, text, scale });
  const satisfaction = ["Tidak puas", "Kurang puas", "Cukup puas", "Puas", "Sangat puas"];
  const ease = ["Sangat sulit", "Sulit", "Cukup mudah", "Mudah", "Sangat mudah"];
  const clarity = ["Tidak jelas", "Kurang jelas", "Cukup jelas", "Jelas", "Sangat jelas"];
  const speed = ["Sangat lama", "Lama", "Cukup cepat", "Cepat", "Sangat cepat"];
  const fairness = ["Tidak sesuai", "Kurang sesuai", "Cukup sesuai", "Sesuai", "Sangat sesuai"];
  const competence = ["Tidak kompeten", "Kurang kompeten", "Cukup kompeten", "Kompeten", "Sangat kompeten"];
  const courtesy = ["Tidak ramah", "Kurang ramah", "Cukup ramah", "Ramah", "Sangat ramah"];
  const comfort = ["Sangat tidak nyaman", "Tidak nyaman", "Cukup nyaman", "Nyaman", "Sangat nyaman"];

  const cetak = [
    q("Persyaratan", "Cetak KTP-el", "Bagaimana kesesuaian persyaratan untuk memperoleh layanan pencetakan KTP-el?", fairness),
    q("Sistem, Mekanisme, dan Prosedur", "Cetak KTP-el", "Bagaimana kemudahan prosedur pengajuan pencetakan KTP-el?", ease),
    q("Sistem, Mekanisme, dan Prosedur", "Cetak KTP-el", "Bagaimana kejelasan informasi tahapan dan alur pencetakan KTP-el?", clarity),
    q("Waktu Penyelesaian", "Cetak KTP-el", "Bagaimana kecepatan penyelesaian layanan pencetakan KTP-el?", speed),
    q("Biaya/Tarif", "Cetak KTP-el", "Bagaimana kejelasan informasi bahwa layanan pencetakan KTP-el tidak dipungut biaya?", clarity),
    q("Produk Spesifikasi Jenis Pelayanan", "Cetak KTP-el", "Bagaimana kesesuaian hasil cetak KTP-el dengan data dan kebutuhan Anda?", fairness),
    q("Kompetensi Pelaksana", "Cetak KTP-el", "Bagaimana kemampuan petugas dalam membantu proses pencetakan KTP-el?", competence),
    q("Perilaku Pelaksana", "Cetak KTP-el", "Bagaimana keramahan dan kesopanan petugas saat melayani pencetakan KTP-el?", courtesy),
    q("Penanganan Pengaduan, Saran dan Masukan", "Cetak KTP-el", "Bagaimana kemudahan memperoleh bantuan jika terdapat kendala pada layanan pencetakan KTP-el?", ease),
    q("Sarana dan Prasarana", "Cetak KTP-el", "Bagaimana kenyamanan fasilitas selama Anda mengurus pencetakan KTP-el?", comfort)
  ];

  const ikd = [
    q("Persyaratan", "Aktivasi IKD", "Bagaimana kesesuaian persyaratan untuk melakukan aktivasi Identitas Kependudukan Digital (IKD)?", fairness),
    q("Sistem, Mekanisme, dan Prosedur", "Aktivasi IKD", "Bagaimana kemudahan langkah-langkah aktivasi IKD dengan bantuan petugas?", ease),
    q("Sistem, Mekanisme, dan Prosedur", "Aktivasi IKD", "Bagaimana kejelasan petunjuk penggunaan aplikasi dan proses aktivasi IKD?", clarity),
    q("Waktu Penyelesaian", "Aktivasi IKD", "Bagaimana kecepatan proses aktivasi IKD sampai selesai?", speed),
    q("Biaya/Tarif", "Aktivasi IKD", "Bagaimana kejelasan informasi bahwa layanan aktivasi IKD tidak dipungut biaya?", clarity),
    q("Produk Spesifikasi Jenis Pelayanan", "Aktivasi IKD", "Bagaimana keberhasilan aktivasi IKD pada perangkat Anda?", satisfaction),
    q("Kompetensi Pelaksana", "Aktivasi IKD", "Bagaimana kemampuan petugas dalam membimbing aktivasi dan penggunaan IKD?", competence),
    q("Perilaku Pelaksana", "Aktivasi IKD", "Bagaimana keramahan dan kesopanan petugas saat membantu aktivasi IKD?", courtesy),
    q("Penanganan Pengaduan, Saran dan Masukan", "Aktivasi IKD", "Bagaimana kemampuan petugas membantu ketika Anda mengalami kendala aktivasi atau penggunaan IKD?", satisfaction),
    q("Sarana dan Prasarana", "Aktivasi IKD", "Bagaimana kenyamanan fasilitas yang tersedia untuk proses aktivasi IKD?", comfort)
  ];

  // Untuk pilihan Keduanya, 5 butir dari masing-masing layanan disusun bergantian.
  const keduanya = [cetak[0], ikd[1], cetak[2], ikd[4], cetak[3], ikd[6], cetak[5], ikd[8], cetak[7], ikd[9]];
  window.SKM_QUESTION_SETS = {
    "Cetak KTP-el": cetak,
    "Aktivasi IKD": ikd,
    "Keduanya": keduanya
  };
  window.SKM_ELEMENTS = [
    "Persyaratan", "Sistem, Mekanisme, dan Prosedur", "Waktu Penyelesaian", "Biaya/Tarif",
    "Produk Spesifikasi Jenis Pelayanan", "Kompetensi Pelaksana", "Perilaku Pelaksana",
    "Penanganan Pengaduan, Saran dan Masukan", "Sarana dan Prasarana"
  ];
})();
