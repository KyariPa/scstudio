'use strict';
// Demo alur langkah demi langkah: #/demo/step-1 sampai #/demo/step-11 (juga /demo/step-N di Vercel, lihat index.html).
// Tiap langkah menyiapkan keadaan browser untuk tahap itu (di atas data contoh dari js/sampel.js), membuka layarnya,
// lalu menampilkan pita panduan di bawah layar. Pendaftar yang diikuti selama demo: Tari Wulandari (rekaan).
// Contoh penolakan memakai Joko Susilo dari data contoh, yang rekam jejak media sosialnya Merah.

const TARI = { nama: 'Tari Wulandari', email: 'tari@demo.test', hp: '081298765432', lahir: '2004-08-17', ig: 'tari_contoh' };

// [judul, siapa yang mengerjakan, petunjuk, fungsi penyiap yang mengembalikan rute tujuan]
const LANGKAH_TUR = [
  ['Admin membuat kode undangan', 'Admin',
    'Di halaman Kode Undangan, isi jumlah lalu klik <b>Buat kode</b>. Klik <b>Salin</b> untuk membagikan kode ke calon pendaftar.',
    async () => { await hapusTari(); await masukSebagai('admin@demo.test'); return '/admin/kode'; }],
  ['Pendaftar membuat akun dengan kode', 'Pendaftar',
    'Formulir sudah diisi contoh dengan kode undangan yang masih tersedia. Klik <b>Daftar</b>. Kode itu langsung tercatat dipakai.',
    async () => { await hapusTari(); await DB.put('kv', await kodeTersedia(), 'turKode'); await keluarAkun(); return '/daftar'; }],
  ['Persetujuan data pribadi', 'Pendaftar',
    'Pendaftar membaca penggunaan data sesuai UU PDP. Centang persetujuan, lalu klik <b>Setuju dan lanjut</b>.',
    async () => { await siapkanTari(0); await masukSebagai(TARI.email); return '/persetujuan'; }],
  ['Psikotes 12 karakter', 'Pendaftar',
    'Ada 60 soal situasional: pilih jawaban dan tulis alasan. Untuk demo, pakai tombol <b>Isi otomatis</b> (Hijau, Kuning, atau Merah), lalu kirim di halaman terakhir.',
    async () => { await siapkanTari(1); await masukSebagai(TARI.email); return '/psikotes/0'; }],
  ['Data media sosial', 'Pendaftar',
    'Akun Instagram contoh sudah terisi. Centang pernyataan, lalu klik <b>Kirim data media sosial</b>. AI langsung membuat rangkuman awal.',
    async () => { await siapkanTari(2); await masukSebagai(TARI.email); return '/sosmed'; }],
  ['Pendaftar masuk ke dashboard admin', 'Admin',
    'Tari Wulandari muncul di Daftar Pendaftar dengan status <b>Menunggu keputusan</b> dan Cek IG <b>Belum dicek</b>. Klik namanya untuk membuka detail, lalu <b>Scan IG via Apify</b> (butuh token Apify di Pengaturan).',
    async () => { await siapkanTari(3); await masukSebagai('admin@demo.test'); return '/admin'; }],
  ['Analisis AI dan cek Instagram', 'Admin',
    'Instagram Tari sudah dicek. Baca rangkuman akhir, skor psikotes, dan hasil media sosial, lalu putuskan di kotak <b>Keputusan admin</b>. Langkah berikutnya menunjukkan hasil bila diterima dan bila ditolak.',
    async () => { const t = await siapkanTari(4); await masukSebagai('admin@demo.test'); return `/admin/p/${t.id}`; }],
  ['Keputusan: diterima', 'Admin',
    'Admin mengisi catatan internal dan pesan untuk pendaftar, lalu klik <b>Setujui</b>. Status Tari menjadi <b>Disetujui</b>. Catatan internal hanya terlihat panitia.',
    async () => { const t = await siapkanTari(5); await masukSebagai('admin@demo.test'); return `/admin/p/${t.id}`; }],
  ['Pendaftar cek hasil: lolos', 'Pendaftar',
    'Tari masuk ke akunnya. Beranda menampilkan <b>Keputusan panitia: Lolos tahap ini</b> beserta pesan dari panitia.',
    async () => { await siapkanTari(5); await masukSebagai(TARI.email); return '/beranda'; }],
  ['Keputusan: ditolak', 'Admin',
    'Contoh penolakan memakai pendaftar lain, <b>Joko Susilo</b>, yang rekam jejak media sosialnya Merah. Admin memeriksa bukti, mengisi pesan, lalu klik <b>Tolak</b>. Status menjadi <b>Ditolak</b>.',
    async () => { const j = await keputusanJoko(true); await masukSebagai('admin@demo.test'); return `/admin/p/${j.id}`; }],
  ['Pendaftar cek hasil: tidak lolos', 'Pendaftar',
    'Joko masuk ke akunnya. Beranda menampilkan <b>Keputusan panitia: Tidak lolos</b> beserta pesan dari panitia. Status Merah dan temuan media sosial tidak ditampilkan ke pendaftar. Alur seleksi selesai.',
    async () => { await keputusanJoko(true); await masukSebagai(JOKO); return '/beranda'; }],
];

// ---------- Penyiapan keadaan ----------

const JOKO = 'joko@demo.test';

// Keputusan Joko: ditolak untuk langkah penolakan, dikosongkan lagi di langkah lain supaya dashboard tiap langkah sama.
async function keputusanJoko(tolak) {
  const j = await cariAkun(JOKO);
  if (!j) return null;
  const a = await DB.get('apps', j.id);
  if (!a) return j;
  if (tolak) a.keputusan = { status: 'ditolak', oleh: 'Admin Demo', waktu: sekarang(), catatan: 'Bukti narkoba dan ujaran kebencian sudah diverifikasi panitia. Akun dipastikan milik pendaftar.', catatanUntukPendaftar: 'Terima kasih sudah mengikuti seleksi. Anda belum lolos tahap ini.' };
  else delete a.keputusan;
  await DB.put('apps', a);
  return j;
}

const cariAkun = async email => (await DB.all('users')).find(u => u.email === email);

async function masukSebagai(email) {
  const u = await cariAkun(email);
  saya = u;
  await DB.put('kv', u.id, 'session');
}

async function keluarAkun() {
  saya = null;
  await DB.del('kv', 'session');
}

// Kode yang belum dipakai dan belum kedaluwarsa; dibuat baru bila tidak ada.
async function kodeTersedia() {
  const c = (await DB.all('codes')).find(x => !x.dipakaiOleh && !(x.kedaluwarsa && new Date(x.kedaluwarsa) < new Date()));
  if (c) return c.code;
  const code = kodeBaru();
  await DB.put('codes', { code, dibuat: sekarang(), kedaluwarsa: null, dipakaiOleh: null });
  return code;
}

// Hapus akun Tari beserta datanya, dan kembalikan kodenya ke status tersedia, supaya langkah bisa diulang.
async function hapusTari() {
  for (const u of (await DB.all('users')).filter(x => x.email === TARI.email)) {
    const a = await DB.get('apps', u.id);
    for (const id of a?.sosmed?.fileIds || []) await DB.del('files', id);
    await DB.del('apps', u.id);
    for (const c of (await DB.all('codes')).filter(x => x.dipakaiOleh === u.id)) await DB.put('codes', { ...c, dipakaiOleh: null, dipakaiPada: null });
    await DB.del('users', u.id);
  }
}

// Tari dengan data sampai tingkat tertentu:
// 0 akun saja · 1 + persetujuan · 2 + psikotes · 3 + media sosial (IG belum dicek) · 4 + IG sudah dicek · 5 + keputusan
async function siapkanTari(tingkat) {
  let t = await cariAkun(TARI.email);
  if (!t) {
    const code = await kodeTersedia();
    const garam = idAcak();
    t = { id: idAcak(), role: 'pendaftar', nama: TARI.nama, email: TARI.email, hp: TARI.hp, lahir: TARI.lahir, kode: code, garam, sandi: await hashSandi(SANDI_DEMO, garam), dibuat: sekarang() };
    await DB.put('users', t);
    await DB.put('codes', { ...(await DB.get('codes', code)), dipakaiOleh: t.id, dipakaiPada: sekarang() });
  }
  await DB.del('apps', t.id);
  if (tingkat >= 1) {
    const a = { userId: t.id, dibuat: t.dibuat, persetujuan: sekarang() };
    if (tingkat >= 2) {
      const answers = jawabanSampel('tari', 3.7);
      a.psikotes = { answers, dikirim: sekarang(), ...hitungSkor(answers) };
      a.aiPsikotes = { waktu: sekarang(), ...analisisPsikotesSampel(a.psikotes) };
    }
    if (tingkat >= 3) {
      a.sosmed = { instagram: TARI.ig, tiktok: '', facebook: '', x: '', lainnya: '', email: TARI.email, fileIds: [], dikirim: sekarang() };
      a.aiSosmed = {
        status: 'ok', waktu: sekarang(), mode: 'ai', model: MODEL_CONTOH,
        data: { status: 'hijau', ringkasan: 'Pemeriksaan awal dari akun yang diisi pendaftar: tidak ditemukan jejak publik negatif. Isi Instagram belum dibaca.', cakupan: 'Akun yang diisi pendaftar, tanpa membuka isi Instagram (contoh).', temuan: [], keterbatasan: 'Ini data contoh untuk demo tampilan, bukan hasil pemeriksaan sungguhan.' },
      };
      a.aiAkhir = { waktu: sekarang(), ...analisisAkhirSampel('hijau', a.psikotes.total, []) };
    }
    if (tingkat >= 4) {
      a.aiSosmed = {
        status: 'ok', waktu: sekarang(), mode: 'apify', model: MODEL_CONTOH, postingan: [],
        data: { status: 'hijau', ringkasan: RINGKAS_SOSMED.hijau(32), cakupan: '32 postingan Instagram terbaru beserta komentar (contoh).', temuan: [], keterbatasan: 'Ini data contoh untuk demo tampilan, bukan hasil pemeriksaan sungguhan.' },
      };
    }
    if (tingkat >= 5) {
      a.keputusan = { status: 'disetujui', oleh: 'Admin Demo', waktu: sekarang(), catatan: 'Rekam jejak bersih, lanjut tes kesehatan.', catatanUntukPendaftar: 'Selamat, Anda lolos tahap ini. Jadwal tes berikutnya diumumkan lewat email.' };
    }
    a.diubah = sekarang();
    await DB.put('apps', a);
  }
  return t;
}

// ---------- Rute dan pita panduan ----------

async function viewDemoStep(nStr) {
  const n = Number(nStr);
  if (!(n >= 1 && n <= LANGKAH_TUR.length)) return pergi('/demo/step-1');
  if (!(await DB.get('kv', 'sampel'))) {
    const ada = (await DB.all('users')).length;
    if (ada && !confirm('Demo alur memakai data contoh. Ganti SEMUA data di browser ini dengan data contoh?')) return pergi('/');
    const tutup = sibuk('Menyiapkan data contoh...');
    try { await isiDataSampel(); } finally { tutup(); }
  }
  await DB.put('kv', n, 'tur');
  if (n < 10) await keputusanJoko(false);
  const tujuan = await LANGKAH_TUR[n - 1][3]();
  pergi(tujuan);
}

// Dipanggil render() sesudah setiap layar digambar: tampilkan pita langkah selama demo alur aktif.
async function pitaTur(path) {
  const n = await DB.get('kv', 'tur');
  // Layar /demo/step-N langsung pindah rute; render lamanya selesai belakangan dan tidak boleh menimpa pita layar baru.
  if (path !== (location.hash.replace(/^#/, '') || '/')) return;
  let pita = document.getElementById('pita-tur');
  if (!n || /^\/demo/.test(path)) {
    pita?.remove();
    document.body.classList.remove('ada-tur');
    return;
  }
  const [judul, siapa, petunjuk] = LANGKAH_TUR[n - 1];
  const total = LANGKAH_TUR.length;
  if (!pita) {
    pita = document.createElement('aside');
    pita.id = 'pita-tur';
    pita.setAttribute('aria-label', 'Panduan demo alur');
    document.body.appendChild(pita);
  }
  document.body.classList.add('ada-tur');
  pita.innerHTML = `
    <div class="tur-isi">
      <div class="tur-teks">
        <span class="label-atas">Demo alur · langkah ${n} dari ${total} · ${esc(siapa)}</span>
        <b>${esc(judul)}</b>
        <p>${petunjuk}</p>
      </div>
      <nav class="tur-nav" aria-label="Langkah demo">
        <div class="tur-titik">${LANGKAH_TUR.map((l, i) => `<a href="#/demo/step-${i + 1}" class="${i + 1 === n ? 'aktif' : i + 1 < n ? 'lewat' : ''}" title="${i + 1}. ${esc(l[0])}" aria-label="Langkah ${i + 1}: ${esc(l[0])}"${i + 1 === n ? ' aria-current="step"' : ''}>${i + 1}</a>`).join('')}</div>
        <div class="baris-tombol">
          ${n > 1 ? `<a class="tombol tombol-tipis" href="#/demo/step-${n - 1}">← Sebelumnya</a>` : ''}
          ${n < total ? `<a class="tombol" href="#/demo/step-${n + 1}">Lanjut →</a>` : '<button type="button" class="tombol" id="turSelesai">Selesai</button>'}
          <button type="button" class="tombol-ikon" id="turTutup" aria-label="Tutup panduan demo" title="Tutup panduan">×</button>
        </div>
      </nav>
    </div>`;
  const tutup = async () => { await DB.del('kv', 'tur'); pita.remove(); document.body.classList.remove('ada-tur'); };
  pita.querySelector('#turTutup').addEventListener('click', tutup);
  pita.querySelector('#turSelesai')?.addEventListener('click', async () => { await tutup(); toast('Demo alur selesai.', 'sukses'); });

  // Isian contoh di formulir yang perlu diketik pendaftar.
  const f = document.getElementById('f');
  if (n === 2 && path === '/daftar' && f && !f.kode.value) {
    f.kode.value = (await DB.get('kv', 'turKode')) || '';
    f.nama.value = TARI.nama;
    f.email.value = TARI.email;
    if (f.hp) f.hp.value = TARI.hp;
    if (f.lahir) f.lahir.value = TARI.lahir;
    if (f.sandi) f.sandi.value = SANDI_DEMO;
    if (f.sandi2) f.sandi2.value = SANDI_DEMO;
  }
  if (n === 5 && path === '/sosmed' && f?.instagram && !f.instagram.value) f.instagram.value = TARI.ig;
}
