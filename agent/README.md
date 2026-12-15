# Dashboard Agen + Desa Agen

Pantau pekerjaan Claude Code secara live dari browser: subagen yang sedang jalan, dan juga sesi utama yang mengerjakan tugas langsung tanpa agen. Ada dua tampilan:

- **Dashboard** (`/`): tabel agen dan sesi yang jalan, menunggu, diam, dan selesai. Isinya peran, durasi, estimasi, tool terakhir, laporan, tugas lengkap, dan riwayat tugas sesi utama.
- **Desa Agen** (`/desa`): desa RPG 3D bergaya diorama HD dengan kamera miring ala Ragnarok atau Harvest Moon. Tiap agen jadi karakter chibi yang bekerja di area sesuai perannya. Gerakannya mengikuti tool yang sedang ia pakai, jadi agen yang sedang mengedit kode terlihat menempa di landasan. Ada siklus siang-malam, sungai, kunang-kunang, suara ambience opsional, dan peta mini.

> **Aturan kerja antar sesi:** semua kebutuhan sesi Claude terhadap user disalurkan lewat Chat Master. Lihat [`ATURAN_DESA.md`](ATURAN_DESA.md).

> Untuk asisten AI yang memakai atau mengubah folder ini, ada panduan khusus di [`AGENTS.md`](AGENTS.md). Isinya penempatan, konvensi, peta kode, resep perubahan, jebakan yang sudah diketahui, dan cara menguji. `CLAUDE.md` otomatis mengarahkan Claude Code ke panduan itu.

Server membaca file transkrip tanpa mengubahnya, dan hanya mendengar di `127.0.0.1`. File yang ia tulis hanya catatan bersama (`~/.claude/catatan-bersama.md`) dan state Chat Master (`~/.claude/desa-master/`). Server juga **menjalankan satu proses** `claude -p` untuk Chat Master, tapi hanya kalau ada perintah POST ber-token dari halaman desa (lihat bagian Chat Master). Request dengan header `Host` selain `localhost` atau `127.0.0.1` ditolak (403), supaya situs lain tidak bisa membaca data agen lewat DNS rebinding. Akibatnya, dashboard hanya bisa dibuka lewat http://localhost:8790 atau http://127.0.0.1:8790.

## Menjalankan

```bash
python agen_dashboard.py 8790
```

Lalu buka http://localhost:8790. Di Windows cukup klik dua kali `jalankan.bat`.

Opsional: supaya katalog test case QA tampil di desa, salin `qa.contoh.json` jadi `qa.json` lalu isi path folder QA-nya. Lihat bagian Quest QA.

### Pakai di komputer lain

Tidak perlu login atau API key. Server membaca transkrip Claude Code milik siapa pun yang menjalankannya, dari folder `~/.claude/projects`. Begitu Claude Code pernah dipakai di komputer itu, agen dan sesinya langsung tampil.

- **Folder config dipindah:** kalau Claude Code dijalankan dengan `CLAUDE_CONFIG_DIR`, jalankan server dengan variabel yang sama. Server ikut membaca `$CLAUDE_CONFIG_DIR/projects` dan menulis catatan bersama ke folder itu juga.
  ```bash
  CLAUDE_CONFIG_DIR=/path/ke/config python agen_dashboard.py 8790
  ```
- **Data kosong:** kalau folder transkrip tidak ada, atau ada tapi belum berisi transkrip sesi, dashboard dan desa menampilkan peringatan berisi path yang sedang dibaca. Peringatan yang sama juga dicetak di konsol saat server mulai. Jadi tampilan kosong karena salah folder bisa dibedakan dari tampilan kosong karena memang belum ada agen yang jalan.
- **Hanya diuji di satu lingkungan:** format transkrip adalah format internal Claude Code. Kode ini diuji di Claude Code 2.1.295 lewat aplikasi desktop Windows. Versi lain atau CLI di Mac/Linux mungkin perlu penyesuaian.

Syaratnya Python 3.9 ke atas, tanpa paket tambahan. Halaman `/desa` memuat Three.js 0.160 beserta addon post-processing-nya dari CDN jsdelivr, jadi butuh internet. Semua tekstur dibuat prosedural di browser, tanpa file aset.

## Sumber data

Data dibaca langsung dari transkrip subagen yang ditulis Claude Code ke disk:

| File | Isi |
|---|---|
| `~/.claude/projects/*/<sesi>/subagents/agent-<id>.jsonl` | transkrip agen (timestamp UTC, tool yang dipakai, laporan akhir) |
| `.../agent-<id>.meta.json` | `description`, `agentType` |
| `.../<sesi>/custom-title.json` | nama sesi |

File dibaca inkremental: server menyimpan offset tiap file dan hanya membaca baris baru. Pemindaian pertama butuh kurang dari 1 detik, berikutnya sekitar 30 ms.

**Status agen:**

- `selesai`: ada pemanggilan tool `SubagentHandback`.
- `jalan`: ada aktivitas kurang dari 150 detik terakhir.
- `diam`: belum lapor dan tidak ada aktivitas lebih dari 150 detik. Biasanya macet atau terputus.

**Estimasi** dihitung sebagai rata-rata durasi agen yang sudah selesai dengan peran dan kata pertama deskripsi yang sama. Kalau tidak ada, dipakai rata-rata per peran, lalu median semua agen.

### Sesi utama (Lead)

Pekerjaan yang dikerjakan langsung di sesi, tanpa agen, juga ditampilkan. Tiap sesi muncul sebagai satu karakter peran **Lead** (Ketua Guild).

- **Sumber:** transkrip sesi `~/.claude/projects/<proyek>/<sesi>.jsonl`. File ini bisa ratusan MB, jadi server hanya membaca 8 MB terakhir (`EKOR_AWAL`), lalu lanjut secara inkremental.
- **Tugas:** tiap prompt asli dari user dihitung sebagai satu tugas. Hasil tool, pesan sistem, ringkasan compaction, dan pesan dari agen lain tidak dihitung. Teks tempelan diringkas jadi `[tempelan]`.
- **Status:**
  - `jalan`: ada aktivitas kurang dari 150 detik terakhir.
  - `menunggu`: giliran user, yaitu jawaban terakhir berakhir dengan `end_turn`.
  - `diam`: tidak ada aktivitas tapi belum `end_turn`.
  - `selesai`: sepi lebih dari 30 menit (`SESI_PULANG_MENIT`).
- **Durasi:** dihitung dari tugas yang sedang dikerjakan, bukan sejak sesi dibuat. Sesi utama tidak diberi estimasi.

## Konvensi peran

Awali `description` saat memanggil agen dengan nama perannya:

| Awalan | Peran | Area di desa | Kostum |
|---|---|---|---|
| `Dev:` | menulis atau mengubah kode | Pandai Besi (landasan + tungku) | celemek kulit, ikat kepala |
| `QA:` | merancang uji, audit, review tanpa menjalankan | Perpustakaan (mimbar) | jubah, topi runcing, kacamata |
| `Tester:` | menjalankan uji, uji ulang, regresi | Arena Tebas (boneka latihan) | helm, perisai |
| `Document:` | laporan, dokumen, catatan | Juru Tulis (meja) | baret, tas selempang |

Contoh: `Dev: Fix WES bertahan`, `Tester: QA run RUANG`. Format `[Dev] x`, `Dev - x`, `Dev | x`, dan `Doc:` juga dikenali. Agen tanpa awalan perannya ditebak dari kata kunci, dan labelnya tampil bergaris putus-putus.

Peran **Lead** tidak dipakai lewat awalan. Peran ini otomatis diberikan ke sesi utama.

## Desa Agen

Tidak ada rumah warga. Tiap peran langsung punya area kerja terbuka yang hidup, dan di tengah desa berdiri Aula Guild:

| Area | Isi |
|---|---|
| Pandai Besi (Dev) | tungku menyala dengan atap peneduh, cerobong berasap, bara melayang, ubupan memompa, landasan di tunggul, palung celup, rak senjata, perkakas tergantung, gerinda berputar |
| Perpustakaan (QA) | bola sihir melayang dengan cincin dan rune bercahaya, buku terbang, mimbar melingkar, rak buku, rak gulungan, kandil, lilin, globe |
| Arena Tebas (Tester) | pasir berpagar, boneka melingkar, target panah, umbul-umbul berkibar, bendera, rak perisai, jerami |
| Juru Tulis (Document) | dek kayu, meja dengan tinta dan lilin, kertas melayang, jemuran kertas berayun, kotak surat, kandang merpati dengan burung terbang |
| Kedai | api unggun, meja dan bangku melingkar, lampu untai berkelip, dapur dengan kompor batu dan panci beruap |
| Balai Guild | papan misi beratap, bendera; singgasana Chat Master di sampingnya |
| Pasar | dua kios beratap belang, gerobak buah, bangku, pot bunga |
| Aula Guild | bangunan utama kayu-plester: serambi bertiang, spanduk, jendela yang menyala di malam hari, menara jam yang jarumnya mengikuti jam desa |
| Pinggir desa | sungai berair beranimasi dengan jembatan kayu, kolam dengan teratai, ladang sayur dengan orang-orangan sawah, pagar, lentera jalan, bukit landai |

Animasi dunianya didaftarkan di array `HIDUP` (fungsi `f(t, dt)` yang dipanggil tiap frame). Pohon, rumput, dan bunga memakai `InstancedMesh` dan bergoyang tertiup angin lewat shader. Penempatannya menjauhi area kerja, jalan, dan air (`bebas()`).

**Sesi utama (Lead)** memakai kostum khas sesuai tipenya: `komandan` (Chat Master: jubah komandan, mahkota, lencana, tombak), `pemahat` (celemek, pahat dan palu kayu), `ksatria` (zirah ringan, pedang), `juru_tulis` (jubah juru tulis, pena), `pencatat` (rompi, kacamata, papan klip), `penjelajah` (topi lebar, peta), `serba_bisa` (topi baling-baling), dan `umum` (jubah dengan warna dari nama sesi). Pemetaan nama sesi ke tipe kostum ditulis di `kostum.json` lokal di samping skrip (di-gitignore karena berisi nama sesi pribadi; salin dari `kostum.contoh.json`): `{"kostum": [{"kata": ["kata di nama sesi"], "tipe": "pemahat"}]}`. Sesi yang tidak cocok memakai `umum`. Saat bekerja, tiap sesi memakai alatnya sendiri (memahat, berlatih pedang, mencatat, membaca peta, dll.); saat menunggu balasanmu, ia bersedekap sambil mengetuk kaki dan sesekali melirik jam; saat idle sesekali menggaruk kepala. Kerangka karakter punya sendi siku dan lutut, jadi jalannya lebih luwes. Ia berpindah area mengikuti tool terakhir sesi utama:

| Tool | Area |
|---|---|
| Edit / Write | Pandai Besi; ke Juru Tulis kalau file-nya `.md` / `.txt` |
| Bash | Pandai Besi |
| Read / Grep | Perpustakaan |
| Roblox Studio / browser | Arena Tebas |
| Agent / SendMessage | papan Balai Guild ("Memberi tugas") |
| menunggu balasan | Kedai |

Supaya tidak bolak-balik, ia baru pindah setelah tool-nya stabil 5 detik (`LEAD_TAHAN`). Gelembungnya selalu menampilkan tugas dari user, dan panel detailnya berisi riwayat tugas.

- **Animasi dari tool terakhir:**
  - Edit / Write: menempa, keluar percikan api.
  - Bash / PowerShell: memompa ubupan.
  - `execute_luau`: Dev mencelup besi, Tester menebas boneka.
  - Read / Grep: membaca buku.
  - Screenshot: meneropong.
  - Diam: berbaring tidur dengan "z Z z".
- **Karakter:** chibi dengan shading halus, rim light, bayangan kontak, mata yang berkedip, napas saat diam, dan gaya jalan yang luwes.
- **Siklus hidup:** agen baru muncul di gerbang lalu berjalan ke areanya. Agen yang selesai menyerahkan laporan di papan Balai Guild, duduk di kedai selama 10 menit, lalu pulang.
- **Warga desa (hiasan):** 9 penduduk yang bukan sesi: petani berjalan dan mencangkul di ladang, dua pedagang di kios pasar, dua anak berkejaran, penjaga gerbang, nenek merajut di bangku, dan ibu membawa bakul. Yang sedang berpapasan kadang berhenti mengobrol. Mereka tidak bisa diklik dan tidak punya label atau tooltip. Malam hari mereka pulang lewat gerbang (kecuali penjaga) dan kembali pagi. Ada juga ayam yang mematuk di dekat ladang dan kucing tidur di dekat kedai.
- **Kontrol:**
  - drag untuk menggeser, scroll untuk zoom, WASD, Q/E memutar kamera 90°;
  - klik agen di daftar atau di peta untuk memindahkan kamera ke sana dan membuka panel detail;
  - arahkan kursor ke agen, slime, atau kertas Quest untuk melihat tooltip;
  - M menyembunyikan atau menampilkan peta mini;
  - grup **Arsip 24 jam** di daftar agen bisa dilipat dengan mengklik judulnya (tombol Sembunyikan / Tampilkan). Pilihannya diingat per browser;
  - H (atau tombol panah di ujung kiri bar bawah) menciutkan bar tombol bawah jadi tombol panah + Master saja. Pilihannya diingat per browser.
- **Peta mini** (kanan bawah): area, agen per warna peran, slime FAIL, dan kotak pandang kamera. Peta ikut berputar bersama kamera. Klik untuk terbang ke titik itu. Di bawahnya ada jam desa dan angka fps.
- **Waktu:** bawaannya **Nyata**: siang-malam desa mengikuti jam komputer secara realtime (tombol menampilkan misalnya "Malam 21.40"). Tombol Waktu berputar Nyata → Cepat (1 menit nyata = 1 jam desa, siklus 24 menit) → Pagi / Siang / Senja / Malam (dikunci). Pergantian mode dan waktu selalu bertransisi halus. Di malam hari lentera, jendela aula, dan lampu kedai menyala, dan kunang-kunang keluar. Pilihannya tersimpan di browser.
- **Suara:** tombol Suara (bawaan mati) memainkan ambience yang dibuat di browser: angin, burung di siang hari, jangkrik di malam hari, api berderak, denting palu pandai besi, dan ayunan pedang. Volumenya mengikuti jarak dari kamera.
- **Demo:** tombol Demo memunculkan 6 agen tiruan, berguna saat tidak ada agen yang jalan.
- **Pintasan URL:** `/desa#kam=-34,8,1.6` membuka kamera di titik x=-34, z=8 dengan zoom 1.6. Tambahkan `&waktu=malam` untuk langsung melihat malam.
- **Kualitas grafis:** tombol Grafis berputar Normal → Ultra → Hemat. Pilihannya tersimpan per browser.

  | | Hemat | Normal (bawaan) | Ultra |
  |---|---|---|---|
  | Batas fps | 60 | 60 | 60 |
  | Resolusi | 1x | 1x, otomatis turun sampai 60% kalau fps < 48 | maks 1.5x, juga otomatis |
  | Anti-aliasing (MSAA) | bawaan browser | 2x | 4x |
  | Bayangan | mati (hanya bayangan kontak) | 2048 | 4096 |
  | Bloom, tilt-shift, color grading | mati | nyala | nyala |
  | Ambient occlusion | mati | mati | nyala |
  | Rumput dan partikel | mati | nyala | nyala |

  Kalau rata-rata di bawah 40 fps selama 6 detik saat tab terlihat, desa menawarkan mode Hemat sekali.

  Kalau terasa patah-patah, cek dulu GPU yang dipakai browser. Di laptop dengan dua GPU (misalnya AMD/Intel terintegrasi + NVIDIA), browser sering memakai GPU terintegrasi. Cek di `edge://gpu` atau `chrome://gpu` (baris GL_RENDERER). Untuk memaksa GPU diskrit: Windows Settings → System → Display → Graphics → pilih browser → High performance, lalu restart browser.

  Performa belum diukur di GPU sungguhan setelah upgrade ini. Lihat angka fps di peta mini untuk mengukurnya di mesinmu sendiri. Yang sudah terukur adalah jumlah draw call per frame, yaitu beban terbesar di sisi CPU: di mode Normal turun dari sekitar 1430 menjadi sekitar 690 (detail di `AGENTS.md` bagian 7).

## Catatan bersama antar sesi

Selama server jalan, setiap 15 detik (`CATATAN_DETIK`) server menulis ulang **`~/.claude/catatan-bersama.md`**. Isinya poin penting tiap sesi utama yang sedang aktif, supaya sesi Claude lain bisa membacanya dan punya pemahaman yang sama tanpa user menjelaskan ulang.

Per sesi, catatannya memuat:

- status dan folder kerja;
- tugas sekarang;
- arah, yaitu 3 tugas sebelumnya;
- jejak kerja, yaitu 4 langkah terakhir dalam bentuk tool dan file atau perintahnya;
- kalimat terakhir sesi;
- agen yang sedang dijalankan sesi itu.

Baris pertama berisi jam update. Kalau jam itu lebih dari 2 menit lalu, berarti server mati dan isinya sudah basi.

Keputusan, larangan, atau pembagian tugas yang ditulis sendiri disimpan di `~/.claude/catatan-bersama-manual.md`. File ini tidak pernah ditimpa server, dan isinya ikut ditempel di bagian bawah catatan otomatis. Komentar HTML di dalamnya diabaikan.

Catatannya juga bisa dilihat di http://localhost:8790/catatan.

Supaya sesi benar-benar membacanya, tambahkan aturan ke memory atau CLAUDE.md, misalnya: "di awal tiap tugas, baca `~/.claude/catatan-bersama.md` kalau masih segar". Cara lain, pasang hook `UserPromptSubmit` yang mencetak isi file ini.

## Pemakaian plan Claude

Di bawah ringkasan panel kiri desa ada strip kecil berisi pemakaian plan Claude: batas **sesi 5 jam** dan **mingguan**, lengkap dengan bar dan persennya. Klik strip itu untuk membuka rincian: semua batas (termasuk mingguan per model), waktu reset, kredit ekstra, asal pemakaian mingguan (Claude Code, chat, dll.), dan umur datanya. Warna bar: hijau, kuning mulai 75%, merah mulai 90%.

Datanya dibaca dari cache yang ditulis Claude Code sendiri (`cachedUsageUtilization` di `~/.claude.json`, atau `$CLAUDE_CONFIG_DIR/.claude.json`). Server tidak memanggil API dan tidak menyentuh kredensial. Cache itu hanya diperbarui saat Claude Code sendiri mengecek pemakaian (misalnya saat halaman usage dibuka di aplikasi), bukan tiap ada aktivitas, dan menyalakan proses `claude` baru tidak memperbaruinya. Karena itu strip menampilkan umur datanya kalau lebih dari 10 menit ("data 31 m lalu"), merah dan bertanda "mungkin basi" kalau lebih dari 30 menit.

Supaya angkanya tetap segar, server menyegarkan cache itu sendiri lewat Claude Code:

- **Cek otomatis** paling sering tiap 5 menit (`PAKAI_PING_MENIT`), hanya selama halaman desa terbuka. Server menjalankan `claude -p /usage` (cwd `~/.claude/desa-master/Ping/`, tanpa MCP, tanpa menyimpan transkrip). `/usage` adalah perintah lokal Claude Code, jadi **tidak memakai model dan biayanya 0**, dan hasilnya memperbarui `cachedUsageUtilization` (semua batas, termasuk per model dan kredit ekstra). Kalau suatu saat perintah ini ternyata memakan biaya (misalnya CLI berubah), ping mati sendiri. Set `PAKAI_PING_MENIT = 0` untuk mematikannya.
- **Giliran Chat Master** (gratis): event `rate_limit_event` di output stream-json Master langsung memperbarui angka sesi 5 jam dan mingguan.

Server tidak pernah membaca token login; yang mengambil angka adalah proses `claude` milik user sendiri. Jangan menjalankan `claude -p "/usage"` dari Git Bash, karena MSYS mengubah `/usage` jadi path Windows dan perintahnya terkirim ke model sebagai prompt biasa. Kalau cache belum ada, strip disembunyikan.

## Kebun Agen (`/kebun`): versi Harvest Moon: Back to Nature

Halaman kedua dengan **data dan panel yang sama** (daftar agen, Chat Master, Perlu jawabanmu, pemakaian plan, Quest QA), tetapi petanya dibuat ulang bergaya **Harvest Moon: Back to Nature (PS1)**: gaya *soft low-poly* ala diorama mainan (semua sudut membulat, permukaan berbayang halus, AO kontak & rim light hangat, tepi tanah/petak/rumput membulat), kamera *fixed oblique / three-quarter top-down* yang terkunci diagonal (sudut tunduk 35 derajat, diputar 65 derajat, kamera dari timur-tenggara; tanpa putar; geser, zoom, dan mengikuti agen yang diklik), tanah pasir, petak 3x3, dan UI kotak krem ala BTN dengan HUD musim/tanggal/jam di pojok kanan atas.

- **Denah** mengikuti peta buku manual BTN: rumah di pojok barat laut (Chat Master menulis buku harian di teras), kotak pos, kotak kirim di tepi barat ladang; ke selatan: kotak pakan ikan, kolam ikan, kandang ayam, kincir pakan; baris atas: rumah anjing, barn + silo, gudang kayu, kandang kuda; ladang besar di timur (petak garapan di sisi barat, sisanya masih liar: gulma, ranting, batu, tunggul); keluar ke selatan lewat jembatan sungai (ke gunung) dan ke utara lewat celah pagar di timur laut rumah (ke jalan desa). Tidak ada silo (tidak ada di ladang BTN). Kolam ladang tidak bisa dipancing, jadi memancing di sungai.
- **Kegiatan agen** (dari tool terakhirnya): Dev di ladang (mencangkul, menanam, menyiram, panen), QA di padang sapi (menyikat, memerah), Tester di halaman kuda (menyikat kuda, membelah kayu di depan gudang), Document di halaman ayam (mengambil telur, memberi makan). Sesi utama mengikuti alatnya; **menunggu balasanmu = memancing di sungai**, diam = tidur di ayunan, selesai = duduk di bangku kolam lalu pulang lewat celah pagar utara ke jalan desa. Pesan Master ke sesi = surat yang diangkat ke atas kepala lalu dilempar (ala HM); balasannya surat yang dilempar kembali.
- **Hewan**: sapi, domba, kuda (berpelana merah), ayam, anak ayam, anjing (menghampiri agen yang dipilih), kupu-kupu; hewan masuk kandang saat malam. Hati melayang saat hewan disikat/diperah. Pak Ojan si pengangkut (NPC orisinal) datang jam 17 mengambil isi kotak kirim.
- **Musim** (tombol Musim; bawaan ikut bulan): semi, panas, gugur (daun oranye), dingin (salju); **waktu** realtime seperti desa; jendela menyala malam.
- Tombol **Gaya**: HD halus (bawaan) atau PS1 240p (resolusi rendah + dither + goyang verteks, untuk nostalgia).
- **Suasana asri**: halaman berumput dengan jalan setapak, rumput tinggi dan ilalang, bunga liar berkelompok, semak berbunga, rambatan di pagar, lumut di batu, teratai dan alang-alang di kolam/sungai, pohon berbunga/berbuah; capung, kawanan burung, ikan melompat, kelopak terbang, rumput dan daun bergoyang angin; kabut tipis pagi dan berkas sinar pagi/sore. Semua elemen berulang memakai instancing; kepadatan diatur tombol **Rimbun** (rendah/sedang/tinggi).
- **UI ala UI pack HM BTN** (dibuat ulang, bukan potongan gambar): panel krem-tan bertepi coklat dengan judul di pita berpanah merah, pilihan biru muda dengan sarung tangan menunjuk, kursor sarung tangan, bar tombol bawah jadi hotbar berikon chibi (SVG buatan sendiri), HUD musim/tanggal/jam + jumlah agen bekerja, kartu notifikasi (agen mulai kerja, selesai, menunggu jawabanmu, surat baru dari Master), dan papan kayu nama lokasi saat kamera pindah area. Font game Pixelify Sans (SIL OFL 1.1, `fonts/pixelify-sans.ttf` + `fonts/OFL-PixelifySans.txt`) disematkan lokal untuk judul, HUD, tombol, dan label; isi chat tetap Nunito.

## Kantor Agen (`/kantor`): kantor 2D isometrik

Halaman ketiga dengan **data dan panel yang sama** (daftar, detail, Chat Master + mode kilat, Perlu jawabanmu, Bangunin, pemakaian plan, Quest QA). Petanya berupa kantor bergaya ilustrasi chibi isometrik: dinding krem/pink, lantai kayu, meja + laptop, kursi, rak buku, tanaman, mesin kopi, sticky note. Semua aset dibuat sendiri secara prosedural.

- **Tampilan:** kamera ortografis isometrik sejati (azimut 45 derajat, elevasi atan(1/sqrt2)), jadi garis sejajar tetap sejajar dan tampak 2D. Dinding tinggi hanya di belakang dan kiri; sekat lain setinggi pinggang supaya isi ruangan terlihat.
- **Bertingkat:** ruang CEO, ruang tim, Ruang Rapat, dan Perpustakaan ada di **lantai 2** (mezanin) dengan balkon berpagar kaca. Dari koridor lantai 1 ada dua tangga: tangga A berbelok bentuk L dengan bordes, dan tangga B lurus lebar di depan Open Space. Lorong samping berbelok ke selatan menuju **Teras Taman** (air mancur, meja payung, bangku). Pegawai benar-benar naik-turun tangga, dan kamera ikut tinggi lantai pegawai yang diikuti.
- **Tema UI kantor** (bukan tema kebun):
  - panel kartu putih dengan bilah judul navy dan logo gedung;
  - dock tombol berikon alat kantor;
  - kalender meja + jam digital di kanan atas;
  - notifikasi ala email;
  - papan nama lokasi berupa pelat pintu logam dan label ruang berupa pelat pintu navy;
  - "Perlu jawabanmu" sebagai sticky note kuning;
  - peta mini berupa denah persegi.
- **Tata ruang otomatis dari sesi live:**
  - **Ruang CEO** (lantai 2): Chat Master, sendirian.
  - **Ruang tim**: satu per sesi yang punya fork atau subagen. Sesi itu menjadi kepala tim (meja di belakang tengah), fork dan subagennya menjadi anak buah.
  - **Open Space**: sesi tunggal tanpa fork.
  - **Lobi, Pantri, Ruang QA** (papan Quest + slime FAIL), Lorong Taman, Open Space, dan Lounge di lantai 1; Ruang Rapat dan Perpustakaan sebagai pengisi lantai 2.
  - Ruangan tumbuh atau menyusut saat jumlah anggota atau sesi berubah (kapasitas 2/4/6/8, lalu kelipatan 5). Ruang QA melebar mengikuti jumlah papan Quest.
- **Perilaku:**
  - Pegawai duduk di mejanya dan menganimasikan tool terakhirnya: mengetik, membaca dokumen, menelepon (SendMessage / Agent), menunggu, atau tertidur di meja saat diam. Layar laptop menyala sesuai status.
  - Pegawai berjalan lewat pintu dengan pencarian jalur A* di grid lantai.
  - Pesan sesi ke Chat Master membuat pengirimnya berjalan ke meja CEO, membungkuk menyerahkan map, lalu kembali ke mejanya. Kalau pengirim sedang tidak duduk, surat dilempar seperti di kebun.
  - Subagen yang selesai lapor ke CEO dulu, lalu ngopi di pantri, lalu pulang lewat lobi.
- **NPC dekoratif** (bukan sesi, tidak bisa diklik), masing-masing punya rutinitas acak:
  - resepsionis: mengetik, menelepon, membaca dokumen, sesekali mengambil kopi atau menyiram tanaman lobi, melambai menyapa tamu dan kurir;
  - satpam: berjaga dengan tangan di belakang sambil menoleh, patroli beberapa titik (termasuk lantai 2 dan teras), memeriksa buku tamu;
  - OB: mengepel beberapa titik, menyiram tanaman, mengelap meja rapat/QA/pantri/perpustakaan;
  - barista: menyeduh di mesin kopi lalu mengantar kopi ke pegawai yang sedang bekerja, mengelap meja pantri, mengobrol dengan pegawai yang ngopi;
  - tamu (rupa bergantian) datang ke resepsionis, menunggu di sofa lobi sambil membaca, lalu pulang; kurir paket sesekali mengantar kardus ke resepsionis.
- **Gedung pencakar langit:** kantor adalah satu lantai tinggi di menara kaca.
  - Di bawah lantai, badan menara berfasad kaca turun ke kota berkabut. Menara-menara kota ada di bawah dan sekeliling, awan melayang di antaranya, dan kabut makin pekat ke bawah.
  - Dinding luar belakang dan kiri kaca penuh, tepi depan, kanan, dan teras berpagar kaca. Dari POV CEO, langit dan kota terlihat lewat kaca.
  - Malam hari jendela menara dan kota menyala.
  - Tamu, kurir, dan pegawai keluar-masuk lewat lift di dinding barat lobi; pintunya membuka saat ada orang di depannya.
- **Tombol Gedung** (On/Off, diingat per browser): On = latar gedung pencakar langit (menara, kota, kabut, awan); Off = ruangan saja di latar pastel seperti dulu.
- **Tombol Cuaca** (menggantikan tombol Musim): Cerah -> Hujan -> Panas -> Salju -> Gugur, diingat per browser; musim ikut cuaca.
  - Hujan: garis hujan, langit & cahaya kelabu, kilat sesekali + guntur. Panas: sorot matahari keemasan, kilau hangat melayang. Salju: kepingan salju, warna dingin, rumput taman memutih. Gugur: daun oranye beterbangan, cahaya jingga, rumput menguning.
  - Partikel hanya di luar gedung dan di taman langit; yang dari sudut kamera jatuh di atas lantai kantor disembunyikan, jadi kantor terasa beratap.
- **Tombol Suara**: Mati -> Musik -> Alam. Musik latar prosedural per cuaca (dibuat langsung di browser, tanpa file): cerah kalimba riang, hujan lo-fi rhodes, panas marimba + ukulele tropis, salju kotak musik + senar, gugur gitar petik. Suara alam: angin, hujan, guntur, tonggeret, gemerisik daun, kicau burung siang / jangkrik malam. Tidak menyala sendiri; pilihan terakhir menyala lagi pada klik pertama di halaman.
- **Gaya Render mulus** (bawaan, tombol **Gaya**: Render mulus -> HD kartun -> PS1 240p): tampilan ala render 3D diorama, yaitu material halus, lantai kayu dan ubin mengilap, kaca gedung memantul, sudut dan kaki perabot gelap lembut (ambient occlusion), bayangan lembut, warna filmis, tanpa garis tepi kartun. Gaya lama tetap ada sebagai "HD kartun". Pilihan diingat per browser; browser yang sebelumnya memakai HD dipindah ke Render mulus sekali.
- **Tanpa tabrakan:** jalur menjaga jarak dari meja, kursi, dinding, dan pagar (badan karakter tidak menempel atau menembus perabot), pejalan saling menyamping atau antre, dan titik berdiri selalu di lantai lapang. Lorong antar meja dan balkon di belakang tangga diperlebar supaya muat badan karakter.
- **Pengaturan per browser:** `localStorage` `kantorGaya`, `kantorWaktu`, `kantorMusim`, `kantorKontrol`. Tanpa font Pixelify (isi pakai Nunito yang sudah tersemat). Kunci panel chat (`desaMaster`, dll.) dipakai bersama dengan desa dan kebun.

- **Label di atas kepala:** `[JUDUL] [Nama Sesi]`, dengan judul CEO (Chat Master), Lead, Fork, atau peran subagen. Di atasnya ada gelembung satu kalimat bertag status:
  - **Kerja** (hijau): "Lagi ngerjain X sekarang", atau "Lagi ngerjain X, sebentar lagi selesai" kalau estimasi lebih dari 75% atau teks terakhir sesi menyebut selesai, beres, atau laporan;
  - **Nunggu** (kuning): "Nunggu jawabanmu soal X";
  - **Diserahkan** (teal): fork yang sudah beres, "Beres, diserahkan ke <Lead>". Fork tidak menunggu jawabanmu, hasilnya diserahkan ke Lead-nya;
  - **Tanya** (merah): Lead (bukan fork) yang ada di "Perlu jawabanmu", atau CEO yang punya blok "Perlu kamu jawab" belum dibalas. Tanda ini memunculkan lencana "! Ada pertanyaan" berdenyut dan notifikasi penting (9 detik, bergoyang) sekali per pertanyaan.

  Saat zoom jauh, tag status mini tampil di label nama.
- **Mendatangi sesi tujuan:** kalau sebuah sesi baru mengirim SendMessage ke sesi lain, karakternya berdiri, berjalan ke meja sesi tujuan (lewat tangga bila beda lantai), menyerahkan map, lalu kembali. Penerimanya diambil dari riwayat sesi (`/api/master/riwayat`, hanya baca, hanya saat tool terakhir sesi itu SendMessage). Pesan ke Chat Master = lapor ke meja CEO.
- **Ringkasan gelembung oleh Haiku:** teks gelembung sesi Lead (kerja / menunggu jawabanmu) disusun Haiku menjadi satu kalimat santai, misalnya "Lagi diskusi rancangan zona berikutnya sama tim desain". Aturannya:
  - dibuat ulang hanya kalau aktivitas sesi berubah, paling sering sekali per 90 detik per sesi, satu panggilan sekaligus;
  - hanya diminta saat halaman /kantor terbuka dan terlihat (`POST /api/ringkas` ber-token);
  - biaya terukur sekitar 0,00044 USD per panggilan;
  - kalau gagal, belum ada, atau statusnya sudah berubah, gelembung kembali ke teks aturan.
- **POV CEO** (`/kantor?pov=ceo`, tautan "pov ceo" di header /kantor): tampilan orang pertama dari kursi CEO, tanpa saklar ke isometrik.
  - Di depan ada meja CEO, kursi tamu, dan dinding kaca berpintu; kantor terlihat lewat kaca.
  - Pegawai yang lapor berdiri di depan meja dan menyerahkan map; gelembung, tag status, dan "! Ada pertanyaan" tetap tampil.
  - Seret = menengok, scroll = zoom, Reset = pandangan awal; klik pegawai = detail; peta mini menampilkan kerucut pandang.
  - Chat Master, kolom tujuan, Kilat, dan Perlu jawaban sama dengan /kantor.
  - Meja CEO memakai monitor lebar berisi dashboard mini live: jumlah pegawai kerja, nunggu, tanya, dan diserahkan, plus daftar sesi dengan gelembung ringkasnya.
  - Proporsi ruangan disesuaikan dengan tinggi karakter berdiri (sekitar 3,4): dinding 5,2, pintu ruang CEO 4,0, jendela, jam, payung, dan lampu teras lebih tinggi.
  - **Fokus layar:** tekan F, klik monitor, atau tombol Layar. Kamera meluncur ke depan monitor, sementara kantor tetap terlihat di sekelilingnya. Monitor menampilkan desktop Windows dan Chat Master terbuka menempel di layarnya, di atas taskbar. Esc atau "Kembali ke kursi" untuk keluar.
- **Jalan-jalan sesudah selesai:** sesi yang menunggu (fork yang diserahkan dan Lead yang menunggu jawabanmu; CEO tidak ikut) meninggalkan meja setelah sekitar 4 detik. Tujuannya pantri, lobi, teras taman, balkon, perpustakaan, lounge, ruang rapat, atau koridor, dipilih tersebar supaya tidak menumpuk; sesekali ia duduk ngopi di kursi pantri yang kosong. Begitu ada panggilan baru (status kembali kerja), ia langsung kembali ke meja.
- **Chat Master di /kantor:**
  - tampil seperti aplikasi Windows ala Microsoft Teams: bilah judul dengan tombol ─ □ ✕ (kecilkan, maksimalkan, tutup), rel kiri (Aktivitas, Chat, Riwayat, Daftar), daftar chat beravatar dengan titik status, kepala percakapan, gelembung pesan, dan kotak ketik ala Teams;
  - panel lebih lebar (minimal sekitar 880px, tetap muat di layar kecil);
  - daftar tujuan pindah ke kolom kiri yang vertikal: CEO, Lead saja, lalu sesi tidur. Fork disaring lewat field `induk`;
  - fork tetap bisa dihubungi lewat tombol **Kirim pesan ke sesi ini** di panel detail pegawai, lalu tampil sebagai "Fork terpilih";
  - chip saran membungkus ke baris baru, tanpa scroll horizontal.

Hubungan fork dan subagen dibaca dari field `induk` di `/api/agen` (lihat bagian API). Di semua halaman (dashboard, /desa, /kebun, /kantor), sesi fork tampil dengan lencana **Fork** (ikon cabang, warna teal), bukan Lead. Panel detailnya menulis "fork dari <sesi induk>". Peran internalnya tetap Lead, jadi penempatan dan logika lain tidak berubah.

## Chat Master (panel Master di desa)

Tombol **Master** di bar bawah desa membuka jendela chat terpisah. Jendela itu bisa diseret lewat judulnya, diubah ukurannya dari tepi kiri, kanan, bawah, atau sudut bawah, dan ditutup dengan X. Posisi, ukuran, dan status buka/tutupnya diingat per browser. Di layar sempit, jendelanya menempel di bawah selebar layar. Chat ini terhubung ke satu sesi Claude yang bertugas sebagai **koordinator**. Ia melihat sesi Claude lain yang sedang aktif (`ListAgents`), membaca catatan bersama, meneruskan tugas ke sesi yang cocok (`SendMessage`), menunggu balasannya, lalu merangkum hasilnya di panel yang sama. Master tidak mengerjakan tugas sendiri.

- **Syarat:** CLI `claude` (Claude Code) terpasang dan sudah login, ada di `PATH` atau di `~/.local/bin`. Tanpa itu, panel Master menampilkan galat saat mengirim; bagian desa lain tetap jalan.
- **Proses:** `claude -p --input-format stream-json --output-format stream-json --verbose`, dijalankan saat pesan pertama dikirim dengan stdin dibiarkan terbuka. Balasan dari sesi lain otomatis memicu giliran baru Master.
- **Panel:** tampil seperti aplikasi chat. Gelembungmu di kanan (jam dan sesi tujuan di bawahnya); jawaban Master di kiri, dengan segel merah "CM", nama, dan jam. Balasan Master yang diawali `[dari X]` tampil sebagai pesan dari X: segel inisial X dan chip nama berwarna, plus keterangan "diteruskan Master". Pesan beruntun dari pengirim yang sama digabung, dan ada pemisah waktu kalau ganti hari atau jeda lama. Saat Master memproses, muncul gelembung "Master sedang mengetik". Markdown dirender: daftar bertingkat, judul, tebal/miring, tabel, kutipan, blok kode dengan tombol **salin**; jalur file di `kode` bisa diklik untuk disalin. Pesan panjang menampilkan paragraf pembuka dan blok pertanyaan, sementara rinciannya dilipat di balik tombol **Tampilkan rincian**. Font chat: Nunito, disimpan lokal di `fonts/` (lisensi SIL OFL 1.1, `fonts/OFL.txt`) dan disematkan ke halaman, jadi tidak ada request ke Google Fonts. Baris kecil "→ <sesi>: ..." muncul tiap kali Master mengirim pesan (klik untuk membuka isinya). Enter mengirim, Shift+Enter baris baru. **Mulai ulang** menghentikan proses (kiriman berikutnya melanjutkan percakapan lewat `--resume`), **Percakapan baru** melupakan konteks lama. Kalau ada balasan saat panel Master tertutup, tombol Master diberi titik merah.
- **Pilih sesi tujuan:** di atas kotak ketik ada chip sesi Claude yang sedang hidup (titik kuning = sedang kerja, hijau = siap). Klik satu chip, dan pesan berikutnya dikirim dengan baris `[Tujuan: <sesi>]`, sehingga Master langsung meneruskannya ke sesi itu tanpa menebak. Pilihannya menetap sampai diklik lagi atau dibatalkan (× batal). Tanpa pilihan, Master menentukan tujuan sendiri. Daftarnya dibaca dari registry sesi Claude Code (`~/.claude/sessions/<pid>.json`: nama dan status saja; file token di sebelahnya tidak dibuka), dan sesi yang prosesnya sudah mati dilewati.
- **Mode kilat** (tombol ⚡ **Kilat** di baris tujuan, muncul saat chip sesi dipilih, diingat per browser): pesanmu dikirim **apa adanya** langsung ke sesi itu oleh kurir kecil (Haiku), tanpa dirapikan Master, jadi jauh lebih cepat (sekitar 3 detik; pesan pertama sekitar 9 detik) dan murah (sekitar 0,001 USD per pesan). Sesi membalas ke Master dengan awalan `[kilat]`, dan balasannya langsung tampil di panel sebagai "balasan kilat"; Master cukup mencatat tanpa merangkum. Lampiran gambar ikut sebagai jalur file. Persetujuan tindakan berisiko tetap kamu berikan langsung di sesi tujuan.
- **Bangunin:** sesi Claude yang sudah mati (bukan Chat Master) diberi tombol **Bangunin** di daftar kiri, di panel detail, dan sebagai chip "zz nama" di baris tujuan Chat Master. Klik = Claude Desktop membuka lagi sesi itu (jendela Desktop pindah ke sana); dalam beberapa detik sesi itu hidup dan bisa dipanggil Master. Belum ada pesan yang dikirim, jadi tidak memakai kuota; izin alat tetap kamu jawab di jendela sesi itu.
- **Riwayat sesi:** memilih chip sesi juga membuka tab **Riwayat <sesi>** di panel: 80 pesan terakhir sesi itu (pesan user, jawaban Claude, pesan masuk dari sesi lain, pesan keluar, dan ringkasan alat), diperbarui tiap 4 detik. Riwayatnya hanya dibaca dari transkrip sesi, tidak pernah ditulis. Tab **Chat Master** kembali ke percakapan dengan Master, dan diberi titik merah kalau Master membalas saat kamu sedang melihat riwayat. Sesudah mengirim pesan, panel otomatis kembali ke tab Chat Master.
- **Perlu jawabanmu / Butuh jawabanmu:** bagian di atas daftar panel kiri muncul kalau ada sesi yang menunggu kamu. Judul tab browser ikut diberi angka, misalnya "(1) Desa Agen". Ada tiga jenis:
  - **dialog** (merah, paling atas, judul panel jadi **Butuh jawabanmu**): sesi itu **sedang** membuka dialog untukmu, misalnya AskUserQuestion, izin alat, persetujuan rencana, atau permintaan input MCP. Ini bukan tebakan: Claude Code menulis status `waiting` di registry sesi (`~/.claude/sessions/<pid>.json`) saat dialog muncul dan menggantinya begitu dialog dijawab. Kartu menampilkan isi pertanyaan beserta pilihannya (untuk AskUserQuestion) atau nama alat yang minta izin, dibaca dari transkrip sesi. Tombol **Buka sesi** memindahkan Claude Desktop ke sesi itu dengan sekali klik, lalu dialognya kamu jawab di sana. Kartu hilang sendiri 5–10 detik setelah dijawab. Dialog baru juga otomatis membuka lipatan panel; di /kantor pegawainya mendapat tanda "!" dan notifikasi penting, termasuk sesi fork.
  - Dua jenis lainnya dideteksi dengan aturan sederhana tanpa model (gratis):
  - **tanya:** sesi sedang idle dan jawaban terakhir Claude berupa pertanyaan atau permintaan keputusan (diakhiri `?`, "bilang restart", "pilih A/B", "setuju", dan sejenisnya).
  - **izin?:** sesi sibuk tapi alat terakhirnya belum selesai lebih dari 90 detik. Kemungkinan menunggu izin alat, tapi bisa juga perintah yang memang lama.

  Klik item untuk membuka Chat Master dengan sesi itu sebagai tujuan, lengkap dengan riwayat dan sarannya. Tombol × menyembunyikan item sampai ada pertanyaan baru, dan klik judul panel untuk melipatnya. Item hilang sendiri setelah sesi itu dijawab. Panel ini **hanya menampilkan dan membuka sesi**: dialog dan izin alat tetap dijawab langsung di sesi tujuan, desa tidak bisa menyetujui apa pun atas namamu.
- **Saran pesan:** di atas kotak ketik muncul sampai 4 saran balasan. Klik saran untuk mengisi kotak ketik; pesannya tidak langsung terkirim.
  - **Saran AI** (bawaan nyala, tombol **AI** di baris saran untuk mematikan): Haiku membaca pesan terakhir panel Master, ditambah riwayat sesi tujuan kalau ada yang dipilih, lalu menulis saran balasan. Hanya dijalankan saat konteks berubah (sesi dipilih atau ada balasan baru) dan saat lawan bicara sedang tidak bekerja; tidak polling. Hasilnya di-cache per konteks, hanya satu permintaan berjalan sekaligus, dan konteks yang pernah gagal tidak diulang. Biaya terukur sekitar 0,0002–0,0006 USD per saran (konteks yang sama: 0), sekitar 9 detik. Tooltip tombol AI menampilkan biaya saran itu dan total sejak server menyala. Haiku dijalankan tanpa alat, tanpa MCP, dan tanpa transkrip. Matikan untuk semua orang dengan `SARAN_MODEL = False` di `agen_dashboard.py`.
  - **Saran aturan** (gratis): dipakai selama saran AI dimuat, kalau gagal, atau kalau dimatikan. Disusun dari paragraf penutup pesan terbaru tentang sesi itu (riwayat sesi atau ringkasan Master "[dari X]", mana yang lebih baru): kata yang diminta dikutip (`bilang "restart"`), pilihan A–D dan aksi (restart / commit / push) hanya kalau ada pertanyaan atau ajakan, dan saran yang sudah kamu kirim tidak diulang.
- **Pertanyaan Master disorot:** kalau Master perlu bertanya sebelum meneruskan, pertanyaannya ditulis di bawah baris `**Perlu kamu jawab:**` sebagai daftar bernomor, dan panel menampilkannya sebagai kotak kuning. Di blok terbaru yang belum dijawab, tiap poin diberi tombol jawaban (diambil dari pilihan bertulisan tebal atau pola `(x / y)`). Klik tombol untuk memilih; kotak ketik terisi rapi (`1. A`, `2. ya`) tanpa langsung terkirim, dan teks tambahanmu tetap dipertahankan. Kalau Master menulis rekomendasi `Saran: **X**` di poin itu, tombol X ditandai bintang dan border emas, dan tombol **pakai semua saran** di pojok blok mengisi semua rekomendasi sekaligus (juga belum terkirim). Blok yang sudah dijawab ditandai "sudah dijawab" dan tombolnya hilang.
- **Ukuran jendela:** lebar bawaan 420 px. Tarik tepi kiri, tepi kanan, tepi bawah, atau sudut bawah (sudut kanan bawah bergaris) untuk mengubah ukuran. Ukurannya diingat per browser.
- **Tempel gambar:** Ctrl+V di kotak ketik menempelkan gambar dari clipboard (PNG, JPEG, GIF, WebP; maksimal 4 gambar per pesan, masing-masing 8 MB). Gambar tampil sebagai pratinjau kecil yang bisa dibatalkan dengan ×, dan boleh dikirim tanpa teks. Saat dikirim, gambar disimpan ke `~/.claude/desa-master/lampiran/` dan jalur absolutnya disisipkan ke pesan untuk Master. Karena `SendMessage` antar-sesi hanya bisa teks, Master meneruskan **jalur file** itu ke sesi tujuan, lalu sesi tujuan membukanya dengan Read. Lampiran yang lebih tua dari 7 hari dihapus otomatis.
- **Di daftar agen:** Chat Master yang sedang dipakai panel selalu dipin paling atas (grup "Chat Master"), lengkap dengan statusnya. Sesi Master sebelumnya (sesudah "Percakapan baru") tampil sebagai "Chat Master (lama)" di grup biasa.
- **Di peta:** tiap pesan Master ke sebuah sesi tampil sebagai **lemparan tombak**: karakter Chat Master menghadap sesi tujuan, ancang-ancang, lalu melempar tombak yang terbang melengkung dan menancap di tanah dekat kaki sesi itu (tidak mengenai badan); sesinya melompat kaget, lalu tombak memudar. Balasan sesi ke Master tampil sebagai **anak panah** dari sesi itu ke dekat kaki Master. Paling banyak 2 lemparan sekaligus, sisanya diantre. Master sendiri tampil sebagai Lead bernama "Chat Master" yang duduk di singgasananya (karpet merah, kursi bersandaran tinggi, meja tulis dengan gulungan, tinta, pena bulu, dan lilin) di samping Balai Guild: menulis saat bekerja, membaca gulungan saat menunggu balasanmu, terlelap saat diam, dan berdiri sebentar untuk melempar tombak.
- **Biaya:** tiap giliran Master memakai kuota Claude Code akun yang login (giliran pendek sekitar 0,26 USD).
- **State** (di luar repo): `~/.claude/desa-master/sesi.json` (id sesi untuk `--resume`), `riwayat.jsonl` (riwayat chat), `lampiran/` (gambar tempelan), dan folder kerja proses `Master/`.

**Pengaman:**

- Alat Master dibatasi ke `ListAgents`, `SendMessage`, `ToolSearch`, `Read`, `Glob`, `Grep`. Bash, PowerShell, Edit, Write, WebFetch, Agent, dan sejenisnya dilarang. MCP tidak dimuat (`--strict-mcp-config`).
- Lampiran dicek dari isinya (magic bytes PNG/JPEG/GIF/WebP), bukan dari header, dan nama filenya dibuat server. `/api/master/kirim` hanya menerima nama lampiran yang memang ada di folder lampiran.
- Semua POST wajib membawa header `X-Token`. Token dibuat baru tiap server menyala dan hanya disisipkan ke HTML `/desa`, jadi halaman yang dibuka sebelum server restart perlu dimuat ulang.
- POST dengan `Origin` selain `http://localhost:<port>` / `http://127.0.0.1:<port>` ditolak 403, begitu juga `Host` asing. Body hanya JSON, maksimal 20 KB, teks maksimal 8000 karakter.
- Pesan Master ke sesi lain **bukan izin user**. Sesi penerima memperlakukannya sebagai permintaan rekan kerja, dan tindakan berisiko (upload, publish, hapus, kirim keluar, push) tetap harus kamu konfirmasi langsung di sesi tujuan.

## Quest QA (katalog test case)

Test case QA ikut tampil di desa, sebagai **Papan Quest** di belakang Balai Guild.

- **Sumber:** folder QA berisi `TestPlan_<GRUP>.md` (ID test case permanen) dan `Hasil_<GRUP>_<yyyy-mm-dd[x]>.md` (status per putaran). Formatnya sama dengan `QA\_BRIEF.md`. Baris tabel diawali `| <ID> |`, dan sel status diawali PASS / FAIL / JANGGAL / BLOCKED / TIDAK BISA DIUJI.
- **Lokasi folder** ditulis di `qa.json` di samping skrip. File ini lokal dan di-gitignore karena berisi path pribadi. Salin dari `qa.contoh.json`:
  ```json
  {"katalog": [{"nama": "Nama proyek", "folder": "C:\\path\\ke\\folder\\QA"}]}
  ```
  Satu entri = satu proyek. Isi beberapa entri kalau QA-nya dari beberapa proyek, misalnya:
  ```json
  {"katalog": [{"nama": "Game A", "folder": "C:\...\GameA\QA"}, {"nama": "Game B", "folder": "C:\...\GameB\QA"}]}
  ```
- **Daftar proyek:** di atas tab Quest QA ada daftar semua proyek dari `qa.json`, masing-masing dengan jumlah test case dan FAIL. Desa hanya menampilkan papan, kertas, dan slime milik proyek yang dipilih; proyek lain disembunyikan. Pilihan proyek diingat per browser. Proyek yang belum punya test case tetap muncul di daftar, dengan papan kosong.
- **Status terkini:** status dari putaran terakhir yang benar-benar menguji test case itu, karena putaran uji ulang biasanya hanya sebagian.

**Di desa:**

- **Papan:** satu papan per grup, menghadap kamera. Tiap test case jadi satu kertas kecil dengan warna sesuai status:

  | Warna | Status |
  |---|---|
  | hijau | PASS |
  | merah berkedip | FAIL |
  | kuning | JANGGAL |
  | ungu | BLOCKED |
  | abu-abu | TBD |
  | putih | belum diuji |

  Judul papan menampilkan jumlah lulus dan jumlah FAIL.
- **Slime:** tiap FAIL terkini jadi slime merah yang melompat-lompat di halaman papan. Slime untuk FAIL P1 lebih besar. Begitu diuji ulang dan PASS, slime-nya hilang. Label ID slime hanya muncul saat kamera di-zoom dekat.
- **Klik:** klik kertas atau slime untuk membuka detail test case di panel kanan. Isinya status per putaran, prasyarat, langkah, hasil yang diharapkan, cara verifikasi, serta hasil aktual dan catatan tiap putaran. Klik papan untuk membuka daftar grupnya.
- **Tab Quest QA:** tab di panel kiri berisi ringkasan per grup, filter status, pencarian, dan pilihan putaran. FAIL tampil paling atas. Klik satu test case untuk memindahkan kamera ke kertasnya, yang langsung tersorot.

Data QA dimuat ulang tiap 30 detik. Papan dan slime hanya dibangun ulang kalau ada status yang berubah.

## API

| Endpoint | Isi |
|---|---|
| `GET /` | dashboard |
| `GET /desa` | Desa Agen |
| `GET /kebun` | Kebun Agen (peta versi Harvest Moon: Back to Nature, panel & data sama) |
| `GET /kantor` | Kantor Agen (kantor 2D isometrik: ruang CEO, ruang tim per fork, open space, NPC; panel & data sama) |
| `POST /api/ringkas` | (ber-token) ringkasan gelembung /kantor oleh Haiku: `{ringkas: {id: {teks, status, w}}, antre, biaya, jumlah, gagal}`; memicu pembaruan di latar untuk sesi yang aktivitasnya berubah |
| `GET /api/agen?jam=24` | daftar agen dalam N jam terakhir, lengkap; juga `akar` (folder yang dibaca) dan `peringatan`. Tiap entri punya `induk`: sessionId sesi asal (fork: dari baris pertama transkripnya; subagen: folder sesi pemiliknya), atau `null` |
| `GET /api/agen?jam=24&ringkas=1` | daftar tanpa `prompt` / `laporan` / `tugas` (dipakai desa) |
| `GET /api/agen/detail?id=<id>` | satu agen, lengkap |
| `GET /catatan` | isi catatan bersama terakhir (teks markdown) |
| `GET /api/qa?k=0` | katalog QA ke-k: putaran, ringkasan grup, daftar test case + status per putaran + `kini`; `proyek` = ringkasan semua katalog (nama, total, fail, ada) untuk daftar proyek |
| `GET /api/qa/tc?k=0&id=GUA-011` | satu test case: rincian dari TestPlan + hasil tiap putaran |
| `GET /api/pakai` | pemakaian plan dari cache Claude Code: `batas` (label, persen, reset, severity, aktif), `ekstra` (kredit ekstra), `rincian` (asal pemakaian mingguan), `diambil` (waktu cache) |
| `GET /api/master?sejak=N` | Chat Master: `status` (`mati` / `siap` / `sibuk`), `sesi`, `galat`, `akhir` (id event terakhir), dan event dengan id > N |
| `POST /api/master/kirim` | body `{"teks": "...", "lampiran": ["<nama>", ...], "tujuan": "<sesi>"}`: kirim pesan ke Master (`tujuan` opsional, harus ada di `/api/master/sesi`) (menyalakan prosesnya kalau mati). Wajib `X-Token`. |
| `GET /api/master/riwayat?nama=<sesi>` | riwayat chat satu sesi yang hidup (baca saja): `item` = `user` / `claude` / `masuk` / `kirim` / `alat`, maksimal 80 terakhir |
| `POST /api/master/saran` | body `{"nama": "<sesi>"}` (opsional): saran balasan Haiku dari konteks yang dibangun server. `{saran[], biaya, cache?, total, jumlah}`, atau `{mati}` / `{sibuk}` / `{galat}`. Wajib `X-Token` (memakai kuota, jadi tidak boleh lewat GET). |
| `GET /api/master/perlu` | sesi yang menunggu user: `item` = `{nama, jenis: dialog / tanya / izin, teks, w}`; `dialog` juga membawa `sid`, `tunggu` (waitingFor registry), `buka`, `alat`, `pertanyaan: [{q, judul, multi, pilihan}]` |
| `POST /api/sesi/buka` | body `{"id": "<sessionId>"}` (ber-token): pindahkan Claude Desktop ke sesi HIDUP itu (tombol **Buka sesi**) |
| `GET /api/master/sesi` | sesi Claude yang hidup untuk dipilih sebagai tujuan: `nama` (= nama di ListAgents), `status` (`sibuk` / `siap`) |
| `POST /api/master/lampiran` | body = byte gambar mentah (maks 8 MB) → `{"nama": "..."}`. Wajib `X-Token`. Nama ini dikirim lewat `lampiran` di `/api/master/kirim`. |
| `GET /api/master/lampiran/<nama>` | gambar lampiran (untuk pratinjau di panel chat) |
| `POST /api/master/ulang` | hentikan proses Master; kiriman berikutnya melanjutkan percakapan (`--resume`). Wajib `X-Token`. |
| `POST /api/master/baru` | hentikan Master dan mulai percakapan baru. Wajib `X-Token`. |

## Menambah peran atau animasi

- **Peran baru:** tambahkan `PERAN`, `ALIAS`, dan `TEBAK` di `agen_dashboard.py`. Di `desa.html`, tambahkan `WARNA` dan `STASIUN` (area kerja), kostumnya di `buatKarakter()`, dan kelas `.p-<Peran>` di CSS kedua halaman.
- **Animasi baru:** petakan tool ke nama animasi di `animDari()`, lalu tulis posenya di `switch` dalam `pose()`. Kerangka karakternya: `pinggul`, `leher`, `bahuK`/`bahuKi`, `pahaK`/`pahaKi`, plus alat di tangan kanan (`s.al`). Teks gelembungnya di `AKTIVITAS`.

## Batasan dan catatan

- Yang tampil hanya subagen dan sesi utama di komputer ini. Perintah background Bash tidak ikut. Sesi cloud (claude.ai/code) juga tidak bisa terbaca, karena transkripnya ada di container jarak jauh, bukan di disk lokal.
- Riwayat tugas sesi utama hanya mencakup 8 MB terakhir transkrip.
- Chat Master hanya bisa menjangkau sesi yang terlihat oleh `ListAgents` di komputer ini. Kurir di peta hanya terbang kalau sesi tujuannya sedang tampil sebagai Lead (nama sesi sama dengan nama di `ListAgents`).
- Kalau tab browser tidak sedang dibuka, animasi diperlambat browser dan berjalan normal lagi saat tab dibuka.
- Mode Ultra (ambient occlusion dan bayangan 4096) cukup berat. Pakai Normal kalau fps di peta mini turun di bawah 50.
- Respons HTTP sengaja ditulis per 16 KB, plus `TCP_NODELAY` dan `Connection: close`. Di Windows, satu write lebih dari ~60 KB pernah macet sekitar 19 detik. Jangan digabung lagi jadi satu write.
- Karakter berdiri di samping propertinya supaya gerakannya terlihat dari profil. Kalau berdiri di belakang, gerakannya tertutup properti.
