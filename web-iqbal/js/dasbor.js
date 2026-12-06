'use strict';
// Dashboard penerimaan (halaman utama admin): pita judul, empat tab, dan grafik SVG buatan sendiri (tanpa library).
// Angka yang bisa dihitung dari data di browser ini dipakai apa adanya; bagian yang belum ada datanya di prototipe
// (sebaran per Polres, wawancara elektronik, quality of hire) memakai data contoh dan selalu diberi label "ilustrasi".
// Dimuat sebelum app.js; semua helper app.js (esc, tahap, statusCekIG, ...) baru dipakai saat fungsi dipanggil.

// Tab pertama = daftar pendaftar, sesuai user guide (menu Pendaftar: ringkasan jumlah + tabel). Tab lain = dashboard.
let tabDasbor = 'daftar';

const TAB_DASBOR = [
  ['daftar', 'Daftar Pendaftar'],
  ['ringkasan', 'Ringkasan Penerimaan'],
  ['karakter', 'Karakter & Analitik AI'],
  ['qoh', 'Quality of Hire'],
];

// 12 karakter dalam 4 kelompok, urut searah jarum jam dari atas pada grafik radar.
const KELOMPOK_KARAKTER = [
  { huruf: 'A', nama: 'Integritas', warna: 'var(--grafik-navy)', kode: ['J', 'I', 'A'] },
  { huruf: 'B', nama: 'Pengabdian', warna: 'var(--emas)', kode: ['BRA', 'TA', 'DE'] },
  { huruf: 'C', nama: 'Ketangguhan Kerja', warna: 'var(--hijau)', kode: ['DI', 'KA', 'SI'] },
  { huruf: 'D', nama: 'Pelayanan', warna: 'var(--ungu)', kode: ['E', 'S', 'T'] },
];

// Data contoh untuk bagian yang belum ada di prototipe.
// 15 Polres/Polresta di wilayah Lampung; angkanya tetap ilustrasi, bukan data pendaftar sungguhan.
const ILUSTRASI_SATUAN = [
  ['Polresta Bandar Lampung', 980], ['Polres Lampung Tengah', 455], ['Polres Lampung Selatan', 420], ['Polres Lampung Timur', 380],
  ['Polres Lampung Utara', 352], ['Polres Tanggamus', 310], ['Polres Pringsewu', 270], ['Polres Pesawaran', 260],
  ['Polres Tulang Bawang', 250], ['Polres Way Kanan', 230], ['Polres Metro', 190], ['Polres Lampung Barat', 160],
  ['Polres Tulang Bawang Barat', 140], ['Polres Mesuji', 120], ['Polres Pesisir Barat', 95],
];
const ILUSTRASI_QOH = [['2024', 68.2], ['2025', 71.5], ['2026', 74.9]];
const ILUSTRASI_WAWANCARA = [['Integritas', 78, 'var(--grafik-navy)'], ['Pengabdian', 80, 'var(--emas)'], ['Ketangguhan Kerja', 77, 'var(--hijau)'], ['Pelayanan', 72, 'var(--ungu)']];

const angkaID = (n, desimal = 0) => Number(n).toLocaleString('id-ID', { minimumFractionDigits: desimal, maximumFractionDigits: desimal });
const tagIlustrasi = '<span class="tag-ilustrasi">ilustrasi</span>';

// ---------- Data ----------

function warnaAkhir(a) {
  return a?.aiAkhir?.data?.status || a?.aiSosmed?.data?.status || '';
}

function lamaPengisian(users, apps) {
  const durasi = users.map(u => apps[u.id]?.sosmed?.dikirim && u.dibuat ? Date.parse(apps[u.id].sosmed.dikirim) - Date.parse(u.dibuat) : NaN)
    .filter(d => Number.isFinite(d) && d >= 0);
  if (!durasi.length) return null;
  const jam = durasi.reduce((t, d) => t + d, 0) / durasi.length / 36e5;
  return jam < 1 ? `${angkaID(jam * 60)} mnt` : jam < 48 ? `${angkaID(jam, 1)} jam` : `${angkaID(jam / 24, 1)} hari`;
}

// Peringatan dini dari data yang benar-benar ada: status merah, cek IG gagal, akun ganda, kuning, IG belum dicek.
function peringatanDini(users, apps, ig) {
  const daftar = [];
  for (const u of users) {
    const a = apps[u.id];
    if (warnaAkhir(a) === 'merah') daftar.push({ tingkat: 'tinggi', teks: `Rekam jejak Merah: ${u.nama}, perlu pendalaman panitia`, userId: u.id });
    if (ig[u.id]?.kode === 'gagal') daftar.push({ tingkat: 'tinggi', teks: `Cek IG gagal: ${u.nama} (${a.cekIGGagal?.error || 'tidak diketahui'})`, userId: u.id });
  }
  const ganda = (ambil, label) => {
    const peta = new Map();
    for (const u of users) {
      for (const v of new Set([].concat(ambil(u)).filter(Boolean))) peta.set(v, [...(peta.get(v) || []), u]);
    }
    for (const [v, us] of peta) if (us.length > 1) daftar.push({ tingkat: 'sedang', teks: `${label} sama dipakai ${us.length} pendaftar (${v}): indikasi akun ganda` });
  };
  ganda(u => akunSosmed(apps[u.id]?.sosmed, 'instagram').map(usernameIG), 'Akun Instagram');
  ganda(u => String(u.hp || '').replace(/\D/g, ''), 'Nomor HP');
  const kuning = users.filter(u => warnaAkhir(apps[u.id]) === 'kuning').length;
  if (kuning) daftar.push({ tingkat: 'sedang', teks: `${kuning} pendaftar berstatus Kuning, perlu klarifikasi` });
  const lama = users.filter(u => {
    const a = apps[u.id];
    return tahap(a) === 'selesai' && !a.keputusan && Date.now() - Date.parse(a.sosmed.dikirim) > 3 * 864e5;
  }).length;
  if (lama) daftar.push({ tingkat: 'sedang', teks: `${lama} pendaftar menunggu keputusan lebih dari 3 hari` });
  const belum = users.filter(u => ig[u.id]?.kode === 'belum').length;
  if (belum) daftar.push({ tingkat: 'rendah', teks: `${belum} akun IG belum dicek` });
  return daftar;
}

// ---------- Grafik ----------

function batangDatar(baris, { maks, warna = 'var(--grafik-biru)', satuan = '' } = {}) {
  const atas = maks ?? Math.max(1, ...baris.map(b => b[1]));
  return `<div class="grafik-batang">${baris.map(([label, nilai, w]) => `
    <div class="gb-baris"><span class="gb-label">${esc(label)}</span>
      <span class="gb-jalur"><i style="width:${Math.max(0, Math.min(100, (nilai / atas) * 100))}%;background:${w || warna}"></i></span>
      <b>${angkaID(nilai)}${satuan}</b></div>`).join('')}</div>`;
}

function grafikGaris(titik) {
  const W = 520, H = 230, kiri = 44, kanan = 14, atas = 14, bawah = 30;
  const maksData = Math.max(1, ...titik.map(t => t[1]));
  const langkah = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find(s => maksData / s <= 5) || 1000;
  const puncak = Math.ceil(maksData / langkah) * langkah;
  const x = i => kiri + (i * (W - kiri - kanan)) / Math.max(1, titik.length - 1);
  const y = v => atas + (1 - v / puncak) * (H - atas - bawah);
  const garis = titik.map((t, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(t[1]).toFixed(1)}`).join('');
  const luas = `${garis}L${x(titik.length - 1).toFixed(1)} ${y(0)}L${x(0)} ${y(0)}Z`;
  const ticks = Array.from({ length: puncak / langkah + 1 }, (_, i) => i * langkah);
  return `<svg class="grafik-garis" viewBox="0 0 ${W} ${H}" role="img" aria-label="Corong kelulusan per tahap">
    ${ticks.map(v => `<line x1="${kiri}" x2="${W - kanan}" y1="${y(v)}" y2="${y(v)}" class="gg-kisi"/><text x="${kiri - 8}" y="${y(v) + 4}" text-anchor="end" class="gg-sumbu">${angkaID(v)}</text>`).join('')}
    <path d="${luas}" class="gg-luas"/>
    <path d="${garis}" class="gg-garis" pathLength="1"/>
    ${titik.map((t, i) => `<circle cx="${x(i)}" cy="${y(t[1])}" r="4.5" class="gg-titik"><title>${esc(t[0])}: ${t[1]}</title></circle>
      <text x="${x(i)}" y="${H - 8}" text-anchor="middle" class="gg-sumbu">${esc(t[0])}</text>`).join('')}
  </svg>`;
}

function grafikRadar(nilai) {
  const urutan = KELOMPOK_KARAKTER.flatMap(k => k.kode.map(kode => ({ kode, warna: k.warna })));
  const S = 440, c = S / 2, r = 128;
  const sudut = i => -Math.PI / 2 + (i * 2 * Math.PI) / urutan.length;
  const titik = (i, v) => [c + Math.cos(sudut(i)) * r * (v / 100), c + Math.sin(sudut(i)) * r * (v / 100)];
  const poligon = v => urutan.map((_, i) => titik(i, v).map(n => n.toFixed(1)).join(',')).join(' ');
  const ada = Object.keys(nilai).length > 0;
  const data = urutan.map((d, i) => titik(i, nilai[d.kode] ?? 0));
  return `<svg class="grafik-radar" viewBox="0 0 ${S} ${S}" role="img" aria-label="Rata-rata skor 12 karakter">
    ${[20, 40, 60, 80, 100].map(v => `<polygon points="${poligon(v)}" class="gr-kisi"/>`).join('')}
    ${urutan.map((_, i) => `<line x1="${c}" y1="${c}" x2="${titik(i, 100)[0]}" y2="${titik(i, 100)[1]}" class="gr-kisi"/>`).join('')}
    ${ada ? `<polygon points="${data.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')}" class="gr-data"/>
      ${data.map(([px, py], i) => `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${urutan[i].warna}"/>`).join('')}` : ''}
    ${urutan.map((d, i) => {
      const [lx, ly] = titik(i, 122);
      const anchor = Math.abs(lx - c) < 8 ? 'middle' : lx > c ? 'start' : 'end';
      const nama = DIMENSI.find(x => x.kode === d.kode)?.nama || d.kode;
      return `<text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="${anchor}" class="gr-label" style="fill:${d.warna}">${esc(nama)}</text>
        <text x="${lx.toFixed(1)}" y="${(ly + 14).toFixed(1)}" text-anchor="${anchor}" class="gr-nilai">${ada ? angkaID(nilai[d.kode] ?? 0) : '-'}</text>`;
    }).join('')}
  </svg>`;
}

// ---------- Tampilan ----------

async function viewAdmin() {
  const users = (await DB.all('users')).filter(u => u.role === 'pendaftar');
  const apps = Object.fromEntries((await DB.all('apps')).map(a => [a.userId, a]));
  const kode = await DB.all('codes');
  const st = await AI.pengaturan();
  let ig = Object.fromEntries(users.map(u => [u.id, statusCekIG(u.id, apps[u.id])]));
  // Cek otomatis: pendaftar yang belum pernah dicek langsung masuk antrean (yang gagal tetap menunggu tombol manual).
  const otomatis = st.apifyOtomatis && st.apifyToken
    ? users.filter(u => ig[u.id].kode === 'belum').map(u => ({ userId: u.id, instagram: akunSosmed(apps[u.id].sosmed, 'instagram') }))
    : [];
  if (otomatis.length && await antrekanCekIG(otomatis, true)) {
    ig = Object.fromEntries(users.map(u => [u.id, statusCekIG(u.id, apps[u.id])]));
  }
  const ctx = { users, apps, kode, st, ig, ews: peringatanDini(users, apps, ig) };
  const isi = { ringkasan: tabRingkasan, karakter: tabKarakter, qoh: tabQoH, daftar: tabDaftar }[tabDasbor](ctx);

  app.innerHTML = `
    <section class="dasbor-pita">
      <div class="pita-judul">
        <b>Dashboard Penerimaan</b><span class="pita-pemisah" aria-hidden="true"></span><b>Peta Talenta Bhayangkara – ${esc(st.namaSatuan)}</b>
        <span class="pil-live"><i aria-hidden="true"></i>LIVE · data browser ini</span>
      </div>
      <div class="pita-kanan">Periode: ${esc(st.periode)}<span class="pita-pemisah" aria-hidden="true"></span>Pembaruan: ${esc(tgl(sekarang()))}</div>
    </section>
    <div class="dasbor-tab" role="tablist" aria-label="Bagian dashboard">
      ${TAB_DASBOR.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === tabDasbor}" class="${k === tabDasbor ? 'aktif' : ''}">${l}${k === 'daftar' ? ` <span class="jumlah">${users.length}</span>` : ''}</button>`).join('')}
    </div>
    <div class="dasbor-isi" role="tabpanel">${isi}</div>
    <p class="dasbor-catatan">Ilustrasi tampilan. Bagian bertanda <span class="tag-ilustrasi">ilustrasi</span> memakai data contoh; angka lain dihitung dari data di browser ini.</p>`;

  app.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tabDasbor = b.dataset.tab; viewAdmin(); }));
  app.querySelectorAll('[data-buka]').forEach(el => {
    el.addEventListener('click', () => pergi(`/admin/p/${el.dataset.buka}`));
    el.addEventListener('keydown', e => { if (e.key === 'Enter') pergi(`/admin/p/${el.dataset.buka}`); });
  });
  if (tabDasbor === 'daftar') pasangDaftar(ctx);
}

function kartuKpi(label, nilai, ket, warna, ketKelas = '') {
  return `<div class="kpi kpi-${warna}"><span>${label}</span><b>${nilai}</b><small class="${ketKelas}">${ket}</small></div>`;
}

function tabRingkasan({ users, apps, kode, st, ig, ews }) {
  const n = users.length;
  const persen = x => (n ? `${angkaID((x / n) * 100, 1)}%` : '0%');
  const psikotes = users.filter(u => apps[u.id]?.psikotes?.dikirim).length;
  const sudahIG = users.filter(u => ig[u.id].kode === 'sudah').length;
  const tinggi = ews.filter(e => e.tingkat === 'tinggi').length;
  const baru = users.filter(u => Date.now() - Date.parse(u.dibuat) < 7 * 864e5).length;
  const kodeSisa = kode.filter(c => !c.dipakaiOleh && !(c.kedaluwarsa && new Date(c.kedaluwarsa) < new Date())).length;
  const kuota = Number(st.kuota) || 0;
  const lama = lamaPengisian(users, apps);

  const ada = f => users.filter(u => f(apps[u.id])).length;
  const corong = [
    ['Daftar', n],
    ['Setuju', ada(a => a?.persetujuan)],
    ['PPIK', psikotes],
    ['Medsos', ada(a => a?.sosmed?.dikirim)],
    ['Cek IG', sudahIG],
    ['Rangkum', ada(a => a?.aiAkhir?.status === 'ok')],
    ['Putus', ada(a => a?.keputusan)],
    ['Lolos', ada(a => a?.keputusan?.status === 'disetujui')],
  ];

  return `
    <div class="kpi-baris">
      ${kartuKpi('Pendaftar', angkaID(n), `${baru} baru 7 hari terakhir`, 'biru', 'naik')}
      ${kartuKpi('Selesai PPIK', angkaID(psikotes), persen(psikotes), 'hijau', 'naik')}
      ${kartuKpi('Rata-rata pengisian', lama || '-', 'daftar sampai kirim medsos', 'hijau')}
      ${kartuKpi('IG sudah dicek', angkaID(sudahIG), `${users.filter(u => ['belum', 'gagal'].includes(ig[u.id].kode)).length} belum / gagal`, 'hijau')}
      ${kartuKpi('Peringatan EWS', angkaID(ews.length), `${tinggi} perlu tindak lanjut`, 'merah', tinggi ? 'turun' : '')}
      ${kartuKpi('Kuota', kuota ? angkaID(kuota) : '-', kuota ? `rasio 1 : ${angkaID(n / kuota, 1)} · ${kodeSisa} kode tersisa` : `${kodeSisa} kode tersisa`, 'navy')}
    </div>
    <div class="dasbor-grid grid-ringkasan">
      <section class="kartu-dasbor area-satuan">
        <h2>Pendaftar per Polres/Polresta ${tagIlustrasi}</h2>
        ${batangDatar(ILUSTRASI_SATUAN.map(([l, v], i) => [l, v, i >= ILUSTRASI_SATUAN.length - 2 ? 'var(--merah)' : '']))}
        <p class="redup kecil">Merah: di bawah target pendaftar. Prototipe belum mencatat asal satuan pendaftar.</p>
      </section>
      <section class="kartu-dasbor area-corong">
        <h2>Corong kelulusan per tahap</h2>
        ${grafikGaris(corong)}
      </section>
      <section class="kartu-dasbor area-qoh">
        <h2>Indeks <i>quality of hire</i> per angkatan ${tagIlustrasi}</h2>
        ${batangTegak(ILUSTRASI_QOH)}
      </section>
      <section class="kartu-dasbor area-ews kartu-ews">
        <h2>Peringatan dini (EWS)</h2>
        ${ews.length ? `<ul class="daftar-ews">${ews.slice(0, 7).map(e => `
          <li class="ews-${e.tingkat}"${e.userId ? ` data-buka="${esc(e.userId)}" tabindex="0" role="link"` : ''}><b>${e.tingkat.toUpperCase()}</b><span>${esc(e.teks)}</span></li>`).join('')}</ul>
          ${ews.length > 7 ? `<p class="redup kecil">+${ews.length - 7} peringatan lain</p>` : ''}`
          : '<p class="redup">Tidak ada peringatan. Semua data pendaftar wajar.</p>'}
        <p class="redup kecil">Dihitung dari data: status Merah, cek IG gagal, akun atau nomor HP ganda, status Kuning, keputusan tertunda, IG belum dicek.</p>
      </section>
    </div>`;
}

function batangTegak(baris) {
  const maks = Math.max(...baris.map(b => b[1]));
  return `<div class="grafik-tegak">${baris.map(([label, nilai], i) => `
    <div class="gt-kolom"><div class="gt-tiang"><b>${angkaID(nilai, 1)}</b><i style="height:${(nilai / maks) * 85}%;background:${i === baris.length - 1 ? 'var(--grafik-navy)' : 'var(--emas)'}"></i></div><span>${esc(label)}</span></div>`).join('')}</div>`;
}

function tabKarakter({ users, apps }) {
  const kirim = users.filter(u => apps[u.id]?.psikotes?.dikirim);
  const rata = {};
  if (kirim.length) for (const d of DIMENSI) rata[d.kode] = Math.round(kirim.reduce((t, u) => t + (apps[u.id].psikotes.skor?.[d.kode]?.pct || 0), 0) / kirim.length);
  const jumlahStatus = s => users.filter(u => apps[u.id]?.aiSosmed?.status === 'ok' && apps[u.id].aiSosmed.data.status === s).length;
  const selisih = users.filter(u => {
    const a = apps[u.id];
    const ai = a?.aiAkhir?.data?.status;
    return a?.keputusan && ai && ((a.keputusan.status === 'disetujui' && ai === 'merah') || (a.keputusan.status === 'ditolak' && ai === 'hijau'));
  }).length;
  const contoh = users.filter(u => warnaAkhir(apps[u.id])).slice(0, 5);
  const alasan = a => {
    const t = a?.aiAkhir?.data?.ringkasan || a?.aiSosmed?.data?.ringkasan || '';
    const k = t.split(/(?<=\.)\s/)[0];
    return k.length > 90 ? `${k.slice(0, 88)}…` : k;
  };

  return `
    <div class="dasbor-grid grid-karakter">
      <section class="kartu-dasbor">
        <h2>Profil Karakter Kebhayangkaraan</h2>
        <p class="sub-emas">12 karakter dari PPIK</p>
        ${grafikRadar(rata)}
        <p class="redup kecil tengah">${kirim.length ? `Rata-rata skor ${kirim.length} kandidat yang sudah mengirim PPIK (skala 0–100)` : 'Belum ada kandidat yang mengirim PPIK.'}</p>
        <div class="kelompok-karakter">${KELOMPOK_KARAKTER.map(k => {
          const v = kirim.length ? Math.round(k.kode.reduce((t, c) => t + rata[c], 0) / k.kode.length) : null;
          return `<div style="--warna:${k.warna}"><b>${k.huruf}. ${k.nama}</b><span>${v == null ? 'belum ada data' : `rata-rata ${v}`}</span></div>`;
        }).join('')}</div>
      </section>
      <section class="kartu-dasbor">
        <div class="kepala-shadow">
          <span class="lencana-shadow"><i aria-hidden="true"></i>SHADOW MODE</span>
          <p>Analitik kecerdasan artifisial berjalan paralel, <b>tidak menentukan kelulusan</b>.</p>
        </div>
        <div class="sub-kartu">
          <h3>Penelusuran Rekam Jejak Media Sosial</h3>
          <span class="chip chip-setuju">✓ Persetujuan kandidat di awal · UU PDP</span>
          <div class="tiga-status">
            <div class="st-hijau"><span><i></i>HIJAU</span><b>${jumlahStatus('hijau')}</b><small>tidak ada temuan</small></div>
            <div class="st-kuning"><span><i></i>KUNING</span><b>${jumlahStatus('kuning')}</b><small>perlu klarifikasi</small></div>
            <div class="st-merah"><span><i></i>MERAH</span><b>${jumlahStatus('merah')}</b><small>pendalaman panitia</small></div>
          </div>
          <p class="redup kecil">Indikator <b>bahan pertimbangan</b> rekam jejak dan karakter, diverifikasi panitia, bukan penentu kelulusan.</p>
        </div>
        <div class="sub-kartu">
          <h3>Analisis Wawancara Elektronik ${tagIlustrasi}</h3>
          <p class="kecil">Transkrip wawancara terstruktur diolah AI untuk menggali indikator karakter. Belum ada di prototipe.</p>
          ${batangDatar(ILUSTRASI_WAWANCARA.map(([l, v, w]) => [l, v, w]), { maks: 100 })}
        </div>
        <h3 class="judul-contoh">Contoh status kandidat <span class="redup kecil">(ID dipseudonimkan)</span></h3>
        ${contoh.length ? `<ul class="contoh-kandidat">${contoh.map(u => {
          const s = warnaAkhir(apps[u.id]);
          return `<li data-buka="${esc(u.id)}" tabindex="0" role="link"><code>T-${esc(u.id.slice(0, 4).toUpperCase())}</code>${lencana(s)}<span>${esc(alasan(apps[u.id]))}</span></li>`;
        }).join('')}</ul>` : '<p class="redup kecil">Belum ada kandidat yang dinilai.</p>'}
      </section>
      <section class="kartu-dasbor">
        <h2>Human-in-the-loop</h2>
        <ol class="hitl">
          <li><b>AI memberi <u>tanda</u></b><span>medsos, PPIK, dan pola seleksi</span></li>
          <li><b>Panitia memeriksa &amp; memutuskan</b><span>setiap tanda wajib diperiksa manusia</span></li>
          <li><b>Log selisih AI–panitia</b><span>${selisih ? `${selisih} keputusan berbeda dari saran AI` : 'belum ada keputusan yang berbeda dari saran AI'}</span></li>
          <li><b>Audit bias berkala</b><span>oleh pihak independen</span></li>
        </ol>
        <h3>Gerbang lanjut dari shadow mode</h3>
        <ul class="gerbang">
          <li>Sensitivitas &amp; spesifisitas setara keputusan panitia</li>
          <li>Probabilitas prediksi terkalibrasi</li>
        </ul>
      </section>
    </div>`;
}

function tabQoH() {
  const komponen = [['Kinerja tahun pertama', 72], ['Retensi 2 tahun', 88], ['Bebas pelanggaran disiplin', 94], ['Penilaian atasan', 69]];
  return `
    <div class="dasbor-grid grid-qoh">
      <section class="kartu-dasbor">
        <h2>Indeks <i>quality of hire</i> per angkatan ${tagIlustrasi}</h2>
        ${batangTegak(ILUSTRASI_QOH)}
      </section>
      <section class="kartu-dasbor">
        <h2>Komponen indeks angkatan 2026 ${tagIlustrasi}</h2>
        ${batangDatar(komponen.map(([l, v], i) => [l, v, ['var(--grafik-navy)', 'var(--emas)', 'var(--hijau)', 'var(--ungu)'][i]]), { maks: 100 })}
        <p class="redup kecil">Quality of hire mengukur mutu lulusan setelah bertugas. Datanya baru ada setelah penempatan, jadi di prototipe ini hanya contoh.</p>
      </section>
    </div>`;
}

function tabDaftar({ users, apps, st, ig }) {
  const belumIG = users.filter(u => ['belum', 'gagal'].includes(ig[u.id].kode));
  const menunggu = a => tahap(a) === 'selesai' && !a?.keputusan;
  const kelasTahap = a => (a?.keputusan ? (a.keputusan.status === 'disetujui' ? 'chip-setuju' : 'chip-tolak') : menunggu(a) ? 'chip-tunggu' : '');
  const baris = [...users].sort((x, y) => (y.dibuat || '').localeCompare(x.dibuat || '')).map(u => {
    const a = apps[u.id];
    const w = warnaAkhir(a);
    const s = ig[u.id];
    return `<tr data-warna="${esc(w)}" data-menunggu="${menunggu(a) ? 1 : 0}" data-ig="${s.kode}" data-ambigu="${s.ambigu ? 1 : 0}">
      <td><a href="#/admin/p/${u.id}"><strong>${esc(u.nama)}</strong></a><div class="redup kecil">${esc(u.email)}${a?.sosmed?.instagram ? ` · ${akunSosmed(a.sosmed, 'instagram').map(esc).join(', ')}` : ''}</div></td>
      <td data-label="Tahap"><span class="chip ${kelasTahap(a)}">${esc(teksTahap(a))}</span></td>
      <td data-label="PPIK">${a?.psikotes?.dikirim ? `<b>${a.psikotes.total}%</b>` : '<span class="redup">-</span>'}</td>
      <td data-label="Sosmed">${lencana(a?.aiSosmed?.data?.status)}</td>
      <td data-label="Cek IG"><span class="chip ${s.kelas}">${esc(s.teks)}</span>${['tanpa', 'jalan', 'sudah'].includes(s.kode) ? '' : ` <button type="button" class="tombol tombol-tipis tombol-scan" data-scan="${u.id}">Scan</button>`}</td>
      <td data-label="Akhir">${lencana(a?.aiAkhir?.data?.status)}</td>
    </tr>`;
  }).join('');
  const hitung = f => users.filter(u => f(apps[u.id])).length;
  const jumlah = `
    <div class="kpi-baris kpi-lima">
      ${kartuKpi('Total pendaftar', angkaID(users.length), 'semua akun pendaftar', 'navy')}
      ${kartuKpi('Menunggu keputusan', angkaID(hitung(menunggu)), 'sudah lengkap, belum diputuskan', 'emas')}
      ${kartuKpi('Hijau · aman', angkaID(hitung(a => warnaAkhir(a) === 'hijau')), 'tidak ada temuan', 'hijau')}
      ${kartuKpi('Kuning · perlu dicek', angkaID(hitung(a => warnaAkhir(a) === 'kuning')), 'perlu klarifikasi', 'kuning')}
      ${kartuKpi('Merah · indikasi berat', angkaID(hitung(a => warnaAkhir(a) === 'merah')), 'pendalaman panitia', 'merah')}
    </div>`;
  if (!users.length) return `${jumlah}<div class="kartu keadaan-kosong"><p>Belum ada pendaftar. Bagikan kode undangan dari menu <a href="#/admin/kode">Kode Undangan</a>.</p></div>`;
  return `${jumlah}
    <div class="baris-tombol cek-semua">
      <label class="saklar"><input type="checkbox" id="otoIG" ${st.apifyOtomatis ? 'checked' : ''}> Cek IG otomatis via Apify</label>
      ${belumIG.length ? `<button type="button" class="tombol" id="cekSemuaIG">Cek IG ${belumIG.length} pendaftar yang belum</button>` : ''}
      <span class="redup kecil">${st.apifyOtomatis
        ? (st.apifyToken ? 'Aktif: pendaftar baru langsung dicek di latar tanpa Chrome.' : 'Aktif, tetapi token Apify belum diisi di Pengaturan.')
        : 'Nonaktif: cek IG hanya lewat tombol.'}</span>
    </div>
    <div class="saring" role="group" aria-label="Saring pendaftar">
      <button type="button" data-saring="" class="aktif">Semua</button>
      <button type="button" data-saring="menunggu">Menunggu keputusan</button>
      <button type="button" data-saring="merah">Merah</button>
      <button type="button" data-saring="kuning">Kuning</button>
      <button type="button" data-saring="hijau">Hijau</button>
      <button type="button" data-saring="ig-belum">IG belum dicek</button>
      <button type="button" data-saring="ambigu">Ada postingan ambigu</button>
    </div>
    <div class="tabel-bungkus tabel-kartu tabel-pendaftar"><table>
    <thead><tr><th>Nama</th><th>Tahap</th><th>PPIK</th><th>Sosmed</th><th>Cek IG</th><th>Akhir</th></tr></thead>
    <tbody>${baris}</tbody></table></div>
    <p class="redup kecil" id="kosongSaring" hidden>Tidak ada pendaftar untuk saringan ini.</p>`;
}

function pasangDaftar({ users, apps, ig }) {
  if (!users.length) return;
  const belumIG = users.filter(u => ['belum', 'gagal'].includes(ig[u.id].kode));
  app.querySelectorAll('[data-saring]').forEach(b => b.addEventListener('click', () => {
    const s = b.dataset.saring;
    app.querySelectorAll('[data-saring]').forEach(x => x.classList.toggle('aktif', x === b));
    let tampil = 0;
    app.querySelectorAll('.tabel-pendaftar tbody tr').forEach(tr => {
      const cocok = !s
        || (s === 'menunggu' ? tr.dataset.menunggu === '1'
          : s === 'ig-belum' ? ['belum', 'gagal'].includes(tr.dataset.ig)
            : s === 'ambigu' ? tr.dataset.ambigu === '1'
              : tr.dataset.warna === s);
      tr.hidden = !cocok;
      tampil += cocok;
    });
    document.getElementById('kosongSaring').hidden = tampil > 0;
  }));
  document.getElementById('cekSemuaIG')?.addEventListener('click', async e => {
    e.currentTarget.disabled = true;
    const jalan = await antrekanCekIG(belumIG.map(u => ({ userId: u.id, instagram: akunSosmed(apps[u.id].sosmed, 'instagram') })));
    if (jalan) toast(`${jalan} akun IG masuk antrean Apify.`, 'sukses');
    viewAdmin();
  });
  app.querySelectorAll('[data-scan]').forEach(b => b.addEventListener('click', () => bukaPindai(b.dataset.scan)));
  document.getElementById('otoIG').addEventListener('change', async e => {
    const nyala = e.target.checked;
    await DB.put('kv', { ...(await AI.pengaturan()), apifyOtomatis: nyala }, 'settings');
    toast(nyala ? 'Cek IG otomatis aktif.' : 'Cek IG otomatis nonaktif.', 'sukses');
    viewAdmin();
  });
}
