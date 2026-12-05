'use strict';
// Data contoh untuk demo dan tutorial: satu admin, pendaftar di semua tahap, kode undangan, keputusan.
// Semua nama, akun, dan hasil analisis di sini rekaan (bukan hasil AI sungguhan) dan ditandai "Data contoh".
// Dipakai lewat tombol di layar "Siapkan akun admin", tautan #/demo, dan menu Pengaturan.

const SANDI_DEMO = 'demo1234';
const AKUN_DEMO = [
  ['Admin (panitia)', 'admin@demo.test'],
  ['Pendaftar baru, belum mulai', 'rizki@demo.test'],
  ['Pendaftar yang sudah selesai', 'andi@demo.test'],
];
const MODEL_CONTOH = 'Data contoh';

// Angka acak yang selalu sama untuk benih yang sama, supaya data contoh tidak berubah tiap kali diisi ulang.
function acakTetap(benih) {
  let h = 2166136261;
  for (const c of String(benih)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// Jawaban psikotes dengan rata-rata nilai sekitar `target` (1-4). Alasan mengikuti mutu pilihannya.
function jawabanSampel(benih, target, jumlahSoal = SOAL.length) {
  const r = acakTetap(benih);
  const jawaban = {};
  SOAL.slice(0, jumlahSoal).forEach((s, i) => {
    const nilai = Math.max(1, Math.min(4, Math.round(target + (r() - 0.5) * 1.8)));
    const choice = s.o.reduce((terbaik, o, k) => (Math.abs(o[1] - nilai) < Math.abs(s.o[terbaik][1] - nilai) ? k : terbaik), 0);
    const v = s.o[choice][1];
    const opsi = s.o[choice][0].replace(/\.$/, '').toLowerCase();
    const reason = v >= 4 ? `Saya memilih ${opsi}, karena ${ALASAN_KARAKTER[s.d]}.`
      : v === 3 ? ALASAN_KUNING[(i + Math.floor(r() * 5)) % 5]
      : ALASAN_MERAH[(i + Math.floor(r() * 5)) % 5];
    jawaban[s.id] = { choice, reason };
  });
  return jawaban;
}

function analisisPsikotesSampel(p) {
  const urut = DIMENSI.map(d => ({ ...d, pct: p.skor[d.kode].pct })).sort((a, b) => b.pct - a.pct);
  const atas = urut.slice(0, 3), bawah = urut.slice(-3);
  const kesesuaian = p.total >= 75 ? 'tinggi' : p.total >= 55 ? 'sedang' : 'rendah';
  const nada = { tinggi: 'Pilihan jawaban konsisten mengutamakan aturan dan kepentingan masyarakat, dan alasan yang ditulis selaras dengan pilihannya.',
    sedang: 'Sebagian besar pilihan wajar, tetapi beberapa alasan cenderung praktis dan kurang menjelaskan nilai yang dipegang.',
    rendah: 'Banyak pilihan mendahulukan kepentingan pribadi atau melonggarkan aturan, dan alasannya membenarkan pilihan tersebut.' }[kesesuaian];
  return {
    status: 'ok', mode: 'ai', model: MODEL_CONTOH,
    data: {
      ringkasan_karakter: `Skor total ${p.total}%. ${nada} Karakter paling menonjol: ${atas.map(d => d.nama).join(', ')}.`,
      kekuatan: atas.map(d => `${d.nama} (${d.pct}%): sikap yang dipilih sesuai karakter ini di hampir semua situasi.`),
      area_perhatian: bawah.map(d => `${d.nama} (${d.pct}%): perlu digali saat wawancara.`),
      konsistensi: kesesuaian === 'tinggi' ? 'Tidak ada pola jawaban asal. Alasan cukup panjang dan sesuai pilihan.'
        : kesesuaian === 'sedang' ? 'Beberapa alasan berulang dengan kalimat yang mirip (mis. di soal DI dan KA).'
        : 'Alasan di banyak soal bernada membenarkan pelanggaran kecil ("semua orang juga begitu").',
      catatan_dimensi: bawah.map(d => ({ kode: d.kode, catatan: `Skor ${d.pct}%, terendah di antara karakter lain.` })),
      kesesuaian,
    },
  };
}

// Temuan media sosial contoh per status. Sumber ditulis sebagai keterangan, bukan tautan, karena akunnya rekaan.
const TEMUAN_SAMPEL = {
  kuning: [
    [{ tanya: 'Siapa yang mengendarai motor di video tersebut, dan dalam acara apa?', kategori: 'Balap liar', deskripsi: 'Video motor dengan knalpot bising di jalan raya malam hari, caption "gas pol". Tidak jelas apakah pendaftar yang mengendarai.', sumber: 'Postingan contoh, 3 bulan lalu', tingkat: 'sedang' },
      { tanya: 'Bagaimana pandangan Anda tentang minuman keras di acara pribadi?', kategori: 'Minuman keras', deskripsi: 'Foto di acara ulang tahun dengan botol yang tampak seperti minuman beralkohol di meja.', sumber: 'Postingan contoh, 7 bulan lalu', tingkat: 'rendah' }],
    [{ tanya: 'Bagaimana Anda mengendalikan emosi saat berdebat dengan orang lain?', kategori: 'Ujaran kasar', deskripsi: 'Balasan komentar memakai kata kasar kepada akun lain saat berdebat soal sepak bola.', sumber: 'Komentar contoh, 2 bulan lalu', tingkat: 'sedang' }],
    [{ tanya: 'Dari mana barang-barang bermerek di foto tersebut?', kategori: 'Gaya hidup', deskripsi: 'Beberapa foto memamerkan barang bermerek. Tidak jelas sumbernya, perlu klarifikasi.', sumber: 'Postingan contoh, 1 bulan lalu', tingkat: 'rendah' },
      { tanya: 'Apakah Anda pernah memainkan permainan di situs pada story tersebut?', kategori: 'Perjudian', deskripsi: 'Story yang diarsipkan menampilkan tautan situs permainan yang mirip judi online.', sumber: 'Sorotan contoh', tingkat: 'sedang' }],
  ],
  merah: [
    [{ tanya: 'Jelaskan konteks foto dengan senjata tajam tersebut.', kategori: 'Senjata tajam', deskripsi: 'Foto memegang celurit dengan caption bernada menantang kelompok lain.', sumber: 'Postingan contoh, 5 bulan lalu', tingkat: 'tinggi' },
      { tanya: 'Pernahkah Anda terlibat perkelahian kelompok? Ceritakan.', kategori: 'Tawuran', deskripsi: 'Video kerumunan pelajar saling lempar batu, akun pendaftar ditandai dan ikut berkomentar mendukung.', sumber: 'Postingan contoh, 6 bulan lalu', tingkat: 'tinggi' }],
    [{ tanya: 'Apa maksud foto dan caption tersebut? Pernahkah Anda memakai narkoba?', kategori: 'Narkoba', deskripsi: 'Foto lintingan dengan caption yang mengarah ke ganja. Perlu verifikasi, bisa jadi lelucon.', sumber: 'Postingan contoh, 4 bulan lalu', tingkat: 'tinggi' },
      { tanya: 'Bagaimana sikap Anda terhadap warga dari suku yang berbeda?', kategori: 'Ujaran kebencian', deskripsi: 'Caption merendahkan suku tertentu.', sumber: 'Postingan contoh, 8 bulan lalu', tingkat: 'tinggi' }],
  ],
};
const RINGKAS_SOSMED = {
  hijau: n => `Tidak ditemukan indikasi negatif pada ${n} postingan terbaru beserta komentarnya. Isi akun didominasi kegiatan olahraga, keluarga, dan sekolah.`,
  kuning: n => `Dari ${n} postingan, ada beberapa konten ambigu yang perlu diklarifikasi. Belum ada bukti pelanggaran berat.`,
  merah: n => `Dari ${n} postingan, ditemukan konten dengan indikasi kuat pelanggaran hukum atau etika berat. Verifikasi kepemilikan akun sebelum memutuskan.`,
};
// Pertanyaan wawancara: satu per temuan (dari field `tanya`), ditambah satu pertanyaan umum.
const PERTANYAAN_UMUM = {
  hijau: ['Ceritakan pengalaman Anda memimpin kegiatan di sekolah atau lingkungan.', 'Apa yang Anda lakukan jika rekan kerja melanggar aturan kecil?'],
  kuning: ['Apa yang akan Anda lakukan bila diajak teman melakukan hal yang melanggar aturan?'],
  merah: ['Apakah akun ini benar milik Anda? Siapa saja yang punya akses?'],
};

function analisisAkhirSampel(status, total, temuan) {
  const nTemuan = temuan.length;
  const ringkas = {
    hijau: `Skor PPIK ${total}% dan rekam jejak media sosial bersih. Layak dilanjutkan ke tahap berikutnya.`,
    kuning: `Skor PPIK ${total}% dengan ${nTemuan} konten ambigu di media sosial. Perlu klarifikasi saat wawancara sebelum diputuskan.`,
    merah: `Ditemukan ${nTemuan} konten dengan indikasi pelanggaran berat di media sosial. Skor PPIK ${total}%. Tidak disarankan lolos kecuali ada klarifikasi kuat.`,
  }[status];
  return {
    status: 'ok', mode: 'ai', model: MODEL_CONTOH,
    data: {
      status, ringkasan: ringkas,
      alasan: [`Skor PPIK ${total}%.`, nTemuan ? `${nTemuan} temuan media sosial.` : 'Tidak ada temuan media sosial.'],
      rekomendasi_admin: { hijau: 'Lanjutkan ke tahap tes berikutnya.', kuning: 'Jadwalkan wawancara klarifikasi dan minta pendaftar menjelaskan konten yang ditandai.', merah: 'Periksa bukti secara langsung dan verifikasi kepemilikan akun sebelum menolak.' }[status],
      pertanyaan_wawancara: [...temuan.map(t => t.tanya), ...PERTANYAAN_UMUM[status]],
    },
  };
}

// [nama, panggilan email, kondisi, target nilai psikotes 1-4, hari lalu mendaftar, opsi]
// kondisi: baru | persetujuan | psikotes | sosmed | selesai
// opsi: ig (status cek IG: hijau/kuning/merah/gagal/belum), igLain (akun IG tambahan), kep (disetujui/ditolak), hp (nomor tetap untuk contoh akun ganda)
const PENDAFTAR_SAMPEL = [
  ['Andi Pratama', 'andi', 'selesai', 3.8, 12, { ig: 'hijau', kep: 'disetujui' }],
  ['Siti Rahmawati', 'siti', 'selesai', 3.7, 11, { ig: 'hijau', kep: 'disetujui' }],
  ['Budi Santoso', 'budi', 'selesai', 3.0, 11, { ig: 'kuning' }],
  ['Citra Lestari', 'citra', 'selesai', 2.1, 10, { ig: 'merah', kep: 'ditolak' }],
  ['Dewi Anggraini', 'dewi', 'selesai', 3.6, 9, { ig: 'hijau', igLain: ['dewi.kuliner_contoh'] }],
  ['Eko Saputra', 'eko', 'selesai', 3.3, 9, { ig: 'gagal' }],
  ['Fajar Nugroho', 'fajar', 'selesai', 2.9, 8, { ig: 'kuning', hp: '081234500777' }],
  ['Hendra Wijaya', 'hendra', 'selesai', 3.9, 7, { ig: 'hijau', kep: 'disetujui' }],
  ['Indah Permatasari', 'indah', 'selesai', 3.5, 6, { ig: 'hijau' }],
  ['Joko Susilo', 'joko', 'selesai', 2.0, 6, { ig: 'merah' }],
  ['Kartika Sari', 'kartika', 'selesai', 3.2, 5, { ig: 'kuning' }],
  ['Lukman Hakim', 'lukman', 'selesai', 3.6, 4, { ig: 'belum' }],
  ['Maya Puspita', 'maya', 'selesai', 3.4, 3, { ig: 'hijau' }],
  ['Nanda Kurniawan', 'nanda', 'sosmed', 3.1, 2, { hp: '081234500777' }],
  ['Oki Firmansyah', 'oki', 'psikotes', 3.0, 1.5, { soal: 34 }],
  ['Putri Ayu', 'putri', 'psikotes', 3.5, 1, { soal: 12 }],
  ['Qori Ramadhan', 'qori', 'persetujuan', 0, 0.6, {}],
  ['Rizki Maulana', 'rizki', 'baru', 0, 0.2, {}],
];

async function isiDataSampel() {
  const pengaturanLama = await DB.get('kv', 'settings'); // API key & token tetap dipakai setelah diisi ulang
  await DB.hapusSemua();
  if (pengaturanLama) await DB.put('kv', pengaturanLama, 'settings');

  const garam = idAcak();
  const sandi = await hashSandi(SANDI_DEMO, garam); // satu sandi untuk semua akun demo
  const hari = d => new Date(Date.now() - d * 864e5).toISOString();
  const admin = { id: idAcak(), role: 'admin', nama: 'Admin Demo', email: 'admin@demo.test', garam, sandi, dibuat: hari(14) };
  await DB.put('users', admin);

  const urutStatus = {}; // giliran set temuan per status, supaya tiap pendaftar kuning/merah dapat temuan berbeda
  for (const [i, [nama, panggil, kondisi, target, d, opsi]] of PENDAFTAR_SAMPEL.entries()) {
    const id = idAcak();
    const code = kodeBaru();
    const r = acakTetap(panggil);
    const user = {
      id, role: 'pendaftar', nama, email: `${panggil}@demo.test`,
      hp: opsi.hp || `0812${String(10000000 + Math.floor(r() * 89999999))}`,
      lahir: `${2002 + (i % 5)}-${String(1 + (i % 12)).padStart(2, '0')}-${String(3 + i).padStart(2, '0')}`,
      kode: code, garam, sandi, dibuat: hari(d),
    };
    await DB.put('users', user);
    await DB.put('codes', { code, dibuat: hari(d + 1), kedaluwarsa: null, dipakaiOleh: id, dipakaiPada: hari(d) });
    if (kondisi === 'baru') continue;

    const a = { userId: id, dibuat: hari(d), persetujuan: hari(d - 0.01) };
    if (kondisi === 'psikotes') a.psikotes = { answers: jawabanSampel(panggil, target, opsi.soal) };
    if (['sosmed', 'selesai'].includes(kondisi)) {
      const answers = jawabanSampel(panggil, target);
      a.psikotes = { answers, dikirim: hari(d - 0.08), ...hitungSkor(answers) };
      a.aiPsikotes = { waktu: hari(d - 0.08), ...analisisPsikotesSampel(a.psikotes) };
    }
    if (kondisi === 'selesai') {
      const ig = `${panggil}_contoh`;
      a.sosmed = { instagram: ig, tiktok: i % 3 === 0 ? `@${panggil}.contoh` : '', facebook: '', x: '', lainnya: '', email: user.email, akunLain: opsi.igLain ? { instagram: opsi.igLain } : {}, fileIds: [], dikirim: hari(d - 0.12) };
      const status = ['kuning', 'merah'].includes(opsi.ig) ? opsi.ig : 'hijau';
      const temuanContoh = status === 'hijau' ? [] : TEMUAN_SAMPEL[status][(urutStatus[status] = (urutStatus[status] ?? -1) + 1) % TEMUAN_SAMPEL[status].length];
      const daftarTemuan = temuanContoh.map(({ tanya, ...t }) => t);
      const nPost = 18 + Math.floor(r() * 30);
      const lewatApify = ['hijau', 'kuning', 'merah'].includes(opsi.ig);
      a.aiSosmed = {
        status: 'ok', waktu: hari(d - 0.5), mode: lewatApify ? 'apify' : 'ai', model: MODEL_CONTOH, postingan: [],
        data: {
          status, ringkasan: RINGKAS_SOSMED[status](nPost),
          cakupan: lewatApify ? `${nPost} postingan Instagram terbaru beserta komentar (contoh).` : 'Akun yang diisi pendaftar, tanpa membuka isi Instagram (contoh).',
          temuan: daftarTemuan,
          keterbatasan: 'Ini data contoh untuk demo tampilan, bukan hasil pemeriksaan sungguhan.',
        },
      };
      if (opsi.ig === 'gagal') a.cekIGGagal = { waktu: hari(d - 0.5), error: 'Akun private, postingan tidak bisa dibaca' };
      a.aiAkhir = { waktu: hari(d - 0.5), ...analisisAkhirSampel(status, a.psikotes.total, temuanContoh) };
      if (opsi.kep) {
        a.keputusan = {
          status: opsi.kep, oleh: admin.nama, waktu: hari(Math.max(d - 2, 0.3)),
          catatan: opsi.kep === 'disetujui' ? 'Rekam jejak bersih, lanjut tes kesehatan.' : 'Temuan media sosial sudah diverifikasi panitia dan tidak ada klarifikasi yang meyakinkan.',
          catatanUntukPendaftar: opsi.kep === 'disetujui' ? 'Selamat, Anda lolos tahap ini. Jadwal tes berikutnya diumumkan lewat email.' : 'Terima kasih sudah mengikuti seleksi.',
        };
      }
    }
    a.diubah = hari(Math.max(d - 0.5, 0.05));
    await DB.put('apps', a);
  }

  // Kode yang belum dipakai dan dua yang sudah kedaluwarsa, supaya halaman Kode Undangan terisi.
  for (let i = 0; i < 6; i++) await DB.put('codes', { code: kodeBaru(), dibuat: hari(i * 0.5), kedaluwarsa: null, dipakaiOleh: null });
  for (let i = 0; i < 2; i++) await DB.put('codes', { code: kodeBaru(), dibuat: hari(20), kedaluwarsa: hari(6), dipakaiOleh: null });

  await DB.put('kv', true, 'sampel');
  await DB.put('kv', admin.id, 'session');
  return admin;
}

// Kotak akun demo di halaman Masuk (hanya bila data contoh sedang dipakai).
async function kotakAkunDemo() {
  if (!(await DB.get('kv', 'sampel'))) return '';
  return `
    <div class="kotak-demo">
      <b>Akun demo</b> <span class="redup kecil">kata sandi semua akun: <code>${SANDI_DEMO}</code></span>
      <ul>${AKUN_DEMO.map(([peran, email]) => `
        <li><span>${esc(peran)}<small>${esc(email)}</small></span><button type="button" class="tombol tombol-tipis" data-akun-demo="${esc(email)}">Pakai</button></li>`).join('')}
      </ul>
      <a class="tombol tombol-tipis tombol-penuh" href="#/demo/step-1">Ikuti demo alur langkah demi langkah</a>
    </div>`;
}

function pasangAkunDemo(form) {
  app.querySelectorAll('[data-akun-demo]').forEach(b => b.addEventListener('click', () => {
    form.email.value = b.dataset.akunDemo;
    form.sandi.value = SANDI_DEMO;
    form.requestSubmit();
  }));
}

async function bukaDemo() {
  const tutup = sibuk('Menyiapkan data contoh...');
  try {
    saya = await isiDataSampel();
  } catch (e) {
    toast(`Gagal menyiapkan data contoh: ${e.message}`, 'gagal');
    return;
  } finally {
    tutup();
  }
  toast(`Data contoh siap. Semua akun demo memakai kata sandi ${SANDI_DEMO}.`, 'sukses');
  pergi('/admin');
}

// Tautan #/demo: langsung ke dashboard berisi data contoh. Data asli tidak ditimpa tanpa konfirmasi.
async function viewDemo() {
  const users = await DB.all('users');
  const adminDemo = users.find(u => u.email === 'admin@demo.test');
  if (adminDemo && (await DB.get('kv', 'sampel'))) {
    saya = adminDemo;
    await DB.put('kv', adminDemo.id, 'session');
    return pergi('/admin');
  }
  if (users.length && !confirm('Browser ini sudah berisi data. Ganti SEMUA data dengan data contoh?')) return pergi('/');
  await bukaDemo();
}
