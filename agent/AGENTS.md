# AGENTS.md: panduan untuk AI yang bekerja di `agent/`

> **Aturan user untuk semua sesi:** baca [`ATURAN_DESA.md`](ATURAN_DESA.md). Semua pertanyaan, laporan, dan pilihan untuk user dikirim **lewat Chat Master**, bukan langsung; pengecualiannya urgent dan persetujuan tindakan berisiko. File itu juga dimuat ke prompt sistem Chat Master (`sistem_master()`).

Dokumen ini untuk asisten AI (Claude Code, sesi cloud, atau agen lain) yang akan memakai, memasang, atau mengubah Dashboard Agen dan Desa Agen. Baca sampai habis sebelum mengubah kode. Penjelasan untuk manusia ada di `README.md`.

---

## 1. Apa ini, singkatnya

Dashboard Agen adalah server Python stdlib kecil yang **membaca transkrip Claude Code dari disk**. Hasilnya disajikan dalam tiga bentuk:

| URL | Isi |
|---|---|
| `/` | tabel dashboard: subagen dan sesi utama, status, durasi, estimasi, tool terakhir, laporan |
| `/kebun` | Kebun Agen: panel, data, dan Chat Master yang sama, tetapi peta 3D dibuat ulang bergaya Harvest Moon: Back to Nature (lihat bagian 4, `kebun.html`) |
| `/kantor` | Kantor Agen: panel, data, dan Chat Master yang sama, peta berupa kantor 2D isometrik dengan ruang CEO (Chat Master), ruang tim per sesi yang punya fork/subagen, open space, dan NPC (bagian 4, `kantor.html`) |
| `/desa` | Desa Agen: desa RPG 3D bergaya diorama HD (Three.js + post-processing). Tiap agen jadi karakter chibi yang bekerja di area sesuai perannya, dan animasinya mengikuti tool yang sedang ia pakai. Ada juga Papan Quest QA (test case), slime FAIL, siklus siang-malam, dan peta mini. |
| `/catatan` | catatan bersama antar sesi Claude (teks markdown) |

Di `/desa` ada juga panel **Chat Master** (tombol Master di bar bawah): jendela chat terpisah ke satu proses `claude -p` yang menjadi koordinator sesi-sesi Claude lain (lihat **Chat Master** di bagian 4).

Yang dibaca:

- **Subagen:** `<CLAUDE_DIR>/projects/<proyek>/<sesi>/subagents/agent-<id>.jsonl`, plus `.meta.json` di sebelahnya.
- **Sesi utama:** `<CLAUDE_DIR>/projects/<proyek>/<sesi>.jsonl`, ditampilkan sebagai peran **Lead**.
- **Katalog QA:** opsional, folder yang disebut di `qa.json`.

`CLAUDE_DIR` = `$CLAUDE_CONFIG_DIR`, atau `~/.claude` kalau variabel itu tidak diset.

Pemakaian plan Claude (sesi 5 jam, mingguan) dibaca dari cache Claude Code di `~/.claude.json` (`cachedUsageUtilization`), tanpa memanggil API.

File yang **ditulis** server hanya `<CLAUDE_DIR>/catatan-bersama.md` (tiap 15 detik) dan state Chat Master di `<CLAUDE_DIR>/desa-master/`. Server juga **menjalankan proses** `claude -p` (Chat Master) dan **menerima POST**, tapi hanya untuk Chat Master dan hanya dengan token (bagian 6, jebakan 17-20). Server hanya mendengar di `127.0.0.1`.

Tidak ada build step, tidak ada dependensi pip, tidak ada npm. Chat Master butuh CLI `claude` (Claude Code) yang sudah login, di `PATH` atau `~/.local/bin`; tanpa itu hanya panel Master yang tidak berfungsi. Three.js 0.160.0 (plus addon `examples/jsm`: postprocessing dan `BufferGeometryUtils`) dimuat lewat importmap dari jsdelivr, jadi halaman desa butuh internet. Semua tekstur dibuat prosedural di canvas, tanpa file aset. Font panel chat Nunito (SIL OFL 1.1) disimpan lokal di `fonts/` (`nunito-latin.woff2` + `OFL.txt`) dan disematkan ke `desa.html` sebagai data URI `@font-face`, jadi tanpa request ke luar dan tanpa route server. Kalau file font diganti, sematkan ulang (base64) di `<style>` paling atas `desa.html`. `kebun.html` juga menyematkan font game Pixelify Sans (SIL OFL 1.1, `fonts/pixelify-sans.ttf` + `fonts/OFL-PixelifySans.txt`) sebagai data URI `@font-face` saat dirakit.

---

## 2. Penempatan dan cara memasang

### Isi folder

```
agent/
├─ agen_dashboard.py   server (port default 8790), semua logika baca data + API
├─ index.html          dashboard tabel (dilayani di /)
├─ desa.html           Desa Agen 3D (dilayani di /desa); satu file: CSS + importmap + <script type="module">
├─ kebun.html          Kebun Agen (dilayani di /kebun): peta versi Harvest Moon BTN; bagian panel/chat/data disalin dari desa.html
├─ kantor.html         Kantor Agen (dilayani di /kantor): kantor 2D isometrik; panel/chat/data dari desa.html, mesin & karakter dari kebun
├─ jalankan.bat        Windows: klik 2x -> buka browser + jalankan server
├─ qa.contoh.json      contoh konfigurasi katalog QA
├─ kostum.contoh.json  contoh pemetaan nama sesi -> tipe kostum karakter (salin ke kostum.json lokal, di-gitignore)
├─ README.md           dokumentasi untuk manusia
├─ AGENTS.md           dokumen ini
├─ ATURAN_DESA.md      aturan user untuk semua sesi (komunikasi lewat Chat Master); dimuat ke prompt Master
├─ CLAUDE.md           mengimpor AGENTS.md (dibaca otomatis oleh Claude Code)
├─ fonts/             nunito-latin.woff2 (font chat, disematkan ke desa.html) + OFL.txt (lisensi SIL OFL 1.1);
│                     pixelify-sans.ttf (font game kebun.html) + OFL-PixelifySans.txt
└─ .gitignore          qa.json, *.jsonl, __pycache__
```

Folder ini boleh disalin ke mana saja. Server tidak bergantung pada lokasinya sendiri, karena ia selalu membaca dari `CLAUDE_DIR`. Satu-satunya file yang dicari di samping skrip adalah `qa.json`, dan itu opsional.

### Menjalankan

| OS | Perintah |
|---|---|
| Windows | klik 2x `jalankan.bat` (butuh `python` di PATH) |
| Windows (manual) | `python agen_dashboard.py 8790` |
| Mac/Linux | `python3 agen_dashboard.py 8790` |
| Folder config custom | `CLAUDE_CONFIG_DIR=/path python3 agen_dashboard.py 8790` (samakan dengan Claude Code) |

Lalu buka **http://localhost:8790** atau **http://127.0.0.1:8790**. Nama host lain ditolak 403 (lihat bagian 6). Butuh Python 3.9 ke atas.

Kalau kamu AI di dalam Claude Code dengan tool preview, jalankan server lewat konfigurasi `launch.json`, jangan lewat Bash. Contoh entri:

```json
{"name": "agen-dashboard", "runtimeExecutable": "python", "runtimeArgs": ["<path>/agent/agen_dashboard.py", "8790"], "port": 8790}
```

### Katalog QA (opsional)

1. Salin `qa.contoh.json` menjadi `qa.json` di folder yang sama.
2. Isi `{"katalog": [{"nama": "...", "folder": "C:\\path\\QA"}]}`.

`qa.json` berisi path pribadi. File ini sudah di-gitignore, jadi **jangan pernah meng-commit-nya**. Tanpa `qa.json`, `/api/qa` hanya mengembalikan pesan, bukan error.

Format folder QA yang bisa dibaca:

- `TestPlan_<GRUP>.md`: tabel markdown dengan header `| ID | Fitur | Test case | ... | Prioritas |`. Baris data diawali `| GRUP-nnn |`.
- `Hasil_<GRUP>_<yyyy-mm-dd>[huruf].md`: satu file per putaran, misalnya `Hasil_GUA_2026-10-12b.md`. Baris diawali `| ID | Test case | Status | Hasil aktual | Catatan |`. Sel status diawali **kata utuh** PASS / FAIL / JANGGAL / BLOCKED / TIDAK BISA DIUJI. "FAILSAFE" tidak dihitung sebagai FAIL, dan kolom ke-2 (nama test case) tidak dipindai sebagai status.

### Kalau datanya kosong

- `/api/agen` mengembalikan `akar` (folder yang sedang dibaca) dan `peringatan`, yang terisi kalau folder itu tidak ada atau belum berisi transkrip sesi.
- UI menampilkan peringatan itu sebagai banner, dan server juga mencetaknya ke konsol saat mulai.
- Kosong **tanpa** peringatan berarti memang tidak ada agen yang aktif dalam rentang waktunya.

---

## 3. Konvensi yang harus diikuti AI pengguna

### Awalan peran saat memanggil subagen

Parameter `description` di tool Agent **diawali peran**. Dashboard memakainya untuk label, warna, area di desa, dan estimasi:

| Awalan | Peran | Area desa |
|---|---|---|
| `Dev:` | menulis atau mengubah kode | Pandai Besi |
| `QA:` | merancang uji, audit, review tanpa menjalankan | Perpustakaan |
| `Tester:` | menjalankan uji, uji ulang, regresi | Arena Tebas |
| `Document:` | laporan, dokumen, catatan | Juru Tulis |

Contoh: `Dev: Fix login timeout`, `Tester: Regresi modul toko`.

Format `[Dev] x`, `Dev - x`, `Dev | x`, dan `Doc:` juga dikenali. Tanpa awalan, peran hanya ditebak dari kata kunci (`TEBAK` di `.py`), dan labelnya tampil bergaris putus-putus.

Peran **Lead** tidak dipakai lewat awalan. Peran ini otomatis diberikan ke sesi utama (pekerjaan langsung tanpa agen).

### Catatan bersama antar sesi

Selama server jalan, `<CLAUDE_DIR>/catatan-bersama.md` berisi poin penting tiap sesi utama yang aktif:

- status dan folder;
- tugas sekarang;
- arah, yaitu 3 tugas sebelumnya;
- jejak kerja, yaitu 4 langkah terakhir;
- kalimat terakhir;
- agen yang sedang dijalankan.

Aturan untuk AI:

1. **Di awal tiap tugas baru**, baca file itu kalau ada **dan** baris pertamanya (jam update) kurang dari 2 menit lalu. Kalau lebih lama, server mati dan isinya basi. Abaikan bagian tentang sesimu sendiri.
2. Jangan mengerjakan ulang atau menimpa pekerjaan yang sedang dipegang sesi lain. Kalau tugasmu bersinggungan dengan sesi lain (file, repo, atau aplikasi yang sama), sampaikan ke user.
3. Keputusan, larangan, atau pembagian tugas yang harus diketahui semua sesi ditulis ke `<CLAUDE_DIR>/catatan-bersama-manual.md`, singkat, dengan tanggal dan nama sesi. Server tidak pernah menimpa file ini, dan isinya ditempel di bawah catatan otomatis. Komentar HTML di dalamnya diabaikan.
4. **Jangan** menulis langsung ke `catatan-bersama.md`, karena file itu ditimpa tiap 15 detik.

---

## 4. Peta kode

Semua nama variabel dan fungsi berbahasa Indonesia. Ikuti gaya itu.

### `agen_dashboard.py`

| Bagian / fungsi | Tugas |
|---|---|
| `CLAUDE_DIR`, `AKAR`, `DIAM_DETIK=150` | sumber data dan ambang status "diam" |
| `baca_baru(path)` | parse **inkremental** transkrip subagen (cache offset per file di `_cache`); subagen dianggap selesai bila `SubagentHandback`, giliran terakhirnya berakhir (`end_turn` / `toolEndsTurn` keluaran terstruktur workflow) lalu sepi `GILIRAN_TENANG_DETIK` = 20, sesi induknya (`registry_hidup`) sudah mati, atau sepi lebih dari `SUBAGEN_HABIS_MENIT` = 10; jadi "jalan"/"diam" = hanya yang masih hidup |
| `PERAN`, `ALIAS`, `TEBAK`, `peran_dari()` | peran dari awalan deskripsi, atau tebakan dari kata kunci |
| `baca_sesi(path)` (pesan antar-sesi) | baris user dengan `origin.kind == 'peer'` (mis. tugas yang diteruskan Chat Master) juga dicatat sebagai tugas: baris pertama isinya, diawali `[via <pengirim>]`, sehingga tooltip, daftar, dan catatan bersama ikut berubah. Untuk Chat Master sendiri dilewati, karena pesan sesi lain adalah balasan. Prompt dari panel Master diringkas: `[Tujuan: X]` jadi `(ke X)`, lampiran jadi `[gambar]`. |
| `baca_sesi(path)` | transkrip sesi utama: baca **ekor** `EKOR_AWAL` = 8 MB saja (file bisa ratusan MB), lalu inkremental. Prompt user asli = tugas. Yang dilewati: `tool_result`, `isMeta`, `isCompactSummary`, teks diawali `<`, dan `AWALAN_BUKAN_PROMPT`. `<pasted_content>` diganti `[tempelan]`. `jejak` = 6 langkah tool terakhir. |
| `induk_fork(path, sid)` | sessionId INDUK sebuah fork: baris pertama transkrip fork membawa `sessionId` sesi asalnya (berbeda dari nama file); cache `_induk_fork`. Subagen mendapat `induk` dari folder sesinya (`<proyek>/<sesi>/subagents/...`). Field `induk` dipakai /kantor untuk ruang tim. |
| `kumpulkan_sesi()` | sesi utama jadi entri peran Lead. Status: `jalan` / `menunggu` (stop_reason `end_turn`) / `diam` / `selesai` = prosesnya tidak hidup menurut `registry_hidup()` (sesi hidup tidak pernah `selesai` walau lama sepi), jadi daftar Lead sama dengan `ListAgents`; tanpa registry kembali ke aturan lama (sepi lebih dari `SESI_PULANG_MENIT` = 30). `mulai` = mulai tugas terakhir. |
| `kumpulkan(jam)` | gabung subagen + sesi utama, hitung estimasi (peran + kata pertama, lalu per peran, lalu median; Lead tidak diestimasi), urutkan, tambahkan `akar` dan `peringatan` |
| `peringatan_sumber()` | pesan kalau folder transkrip tidak ada atau masih kosong |
| `baca_qa`, `api_qa`, `api_qa_tc` | katalog QA. Cache memakai mtime file. `kini` = status dari putaran terakhir yang benar-benar menguji TC itu (putaran uji ulang biasanya parsial). |
| `status_kini`, `ringkas_katalog` | status terkini satu TC; ringkasan semua katalog (`proyek`: nama, total, fail, ada folder) untuk daftar proyek di panel Quest |
| `susun_catatan`, `penulis_catatan` | catatan bersama; thread daemon tiap `CATATAN_DETIK` = 15, ditulis atomik lewat `.tmp` + `os.replace` |
| `PAKAI_LIVE`, `catat_rate_limit`, `ping_pakai`, `pemantau_pakai` | penyegaran pemakaian. `ping_pakai` menjalankan `claude -p /usage --strict-mcp-config --no-session-persistence --output-format json` (cwd `desa-master/Ping`): perintah lokal, biaya 0, memperbarui `cachedUsageUtilization`; kalau `total_cost_usd` > 0, `PAKAI_PING_MENIT` diset 0 (pengaman). Thread `pemantau_pakai` hanya melakukan ping kalau `/api/pakai` diminta kurang dari 2 menit lalu (halaman desa terbuka), paling sering tiap `PAKAI_PING_MENIT` = 5 (0 = mati); waktu percobaan dicatat sebelum jalan, jadi kalau gagal tidak diulang terus. `PAKAI_LIVE` diisi gratis dari event `rate_limit_event` giliran Master (`unifiedWindows.five_hour` / `seven_day`, `utilization` 0..1). **Jangan** pakai `--bare` (tidak membaca login), jangan membaca `.credentials.json`, dan jangan menguji `/usage` lewat Git Bash (MSYS mengubahnya jadi path, lalu terkirim ke model). |
| `file_config_claude`, `api_pakai` | pemakaian plan: baca `cachedUsageUtilization` dari `~/.claude.json` (atau `$CLAUDE_CONFIG_DIR/.claude.json`; kalau dua-duanya ada, ambil `fetchedAtMs` terbaru), cache per mtime (`api_pakai_cache`). `api_pakai` menimpa batas `session` / `weekly_all` dengan `PAKAI_LIVE` kalau lebih baru dari `fetchedAtMs`, lalu menambah `sumber` (`master` / `ping`). Hanya meneruskan persen, waktu reset, kredit ekstra, dan rincian asal pemakaian; `accountUuid` dan field lain tidak dikirim. `LABEL_BATAS` = label per `kind`. |
| `MASTER_*`, `cari_claude()` | Chat Master: path state (`MASTER_DIR` = cwd proses, `MASTER_STATE` = `sesi.json`, `MASTER_RIWAYAT` = `riwayat.jsonl`, semua di `<CLAUDE_DIR>/desa-master/`), `MASTER_TOKEN` (baru tiap server menyala), `MASTER_ALAT` / `MASTER_LARANG`, batas teks/body, prompt sistem `MASTER_SISTEM` |
| `MASTER_LAMPIRAN`, `jenis_gambar`, `simpan_lampiran`, `bersihkan_lampiran` | lampiran gambar Chat Master: `<CLAUDE_DIR>/desa-master/lampiran/<yyyymmdd-hhmmss>-<hex8>.<ext>` (`RE_LAMPIRAN`), jenis dari magic bytes, maks `LAMPIRAN_MAKS` = 8 MB, `LAMPIRAN_PER_PESAN` = 4, dihapus setelah `LAMPIRAN_SIMPAN_HARI` = 7 (saat server menyala dan tiap ada lampiran baru) |
| `RIWAYAT_*`, `baca_riwayat`, `api_riwayat_sesi` | riwayat chat sesi tujuan: nama dari registry (proses hidup, bukan Master) ke `sessionId` ke `<AKAR>/*/<sessionId>.jsonl`; baca ekor 3 MB (`RIWAYAT_EKOR`), cache per ukuran file, maks 80 item. `user` (prompt asli, aturan saring sama dengan `baca_sesi`), `claude` (teks), `masuk` (`origin.kind == 'peer'`), `kirim` (SendMessage), `alat` (tool berurutan digabung jadi satu item). Hanya baca. |
| `SARAN_MODEL`, `konteks_saran`, `api_saran` | saran balasan Haiku. Konteks dibangun **server** (6 event terakhir panel Master + 6 item terakhir riwayat sesi tujuan, tiap baris diberi jam), jadi klien tidak bisa menyuntikkan teks. `claude -p --model haiku --tools "" --strict-mcp-config --no-session-persistence --disable-slash-commands --system-prompt SARAN_SISTEM --output-format json`, prompt lewat stdin, timeout 25 dtk, cwd `desa-master/Saran`. Cache per (nama, konteks), `threading.Lock` non-blocking (`{sibuk}` kalau sedang jalan), akumulasi biaya di `_saran`. Endpoint POST ber-token: GET bisa dipicu situs lain lewat `<img>` dan menguras kuota. |
| `dialog_tertunda`, `isi_dialog`, `TUNGGU_LABEL` | **DIALOG MENUNGGU** (pasti, bukan heuristik): `registry_hidup()` kini membawa `tunggu` (= `waitingFor` kalau status registry `waiting`, mis. `dialog open` / `input needed`), `tunggu_sejak` (`statusUpdatedAt`), `host` (`hostSessionId` pola `local_<uuid>`, id sesi di Desktop; bisa beda dari sessionId transkrip), `desktop` (entrypoint claude-desktop). Uji 14-11: CLI mengganti `waiting` -> `busy` 16 md sebelum tool_result jawaban tertulis. `dialog_tertunda(path)` = tool_use terakhir (bukan sidechain, hanya baris `assistant`/`user`; `api-request-blob` diabaikan) di 1 MB ekor transkrip yang belum punya tool_result, AskUserQuestion diutamakan; cache per ukuran. `isi_dialog` menyusun teks: AskUserQuestion -> pertanyaan + pilihan (maks 4 x 6), ExitPlanMode -> persetujuan rencana, alat lain -> "Izin alat X: detail"; tool_use lebih tua 15 mnt dari `tunggu_sejak` dianggap yatim (pakai `TUNGGU_LABEL`). Di `api_perlu` sesi `tunggu` menjadi item `jenis: 'dialog'` (diurutkan paling atas) dan heuristik tanya/izin dilewati untuk sesi itu. |
| `POLA_TANYA`, `cuplik_tanya`, `api_perlu` | "Perlu jawaban" (heuristik, tanpa model): per proses hidup (bukan Master), item terakhir `baca_riwayat`. `tanya` = registry `siap` + item `claude` yang cocok `POLA_TANYA` di `teks_tanya()` (`PERLU_EKOR` = 400 karakter terakhir, tautan markdown / URL / kode inline dibuang dulu). Pola hanya frasa yang meminta jawaban (`?`, "bilang/kabari saja", "pilih opsi/A-D", setuju, konfirmasi, "mau aku", "should I", dll); kata instruksi seperti "pilih salah satu:" sengaja tidak dihitung. `izin` = registry `sibuk` + item `alat` lebih tua dari `PERLU_IZIN_DETIK` = 90. Hanya menampilkan; **jangan** menambah aksi yang menyetujui izin atas nama user. |
| `SESI_REG`, `proses_hidup`, `registry_hidup`, `sesi_tujuan` | sesi tujuan Chat Master dari registry `<CLAUDE_DIR>/sessions/<pid>.json` (hanya `name`, `status`, `cwd`, `pid`, `procStart`; file `.key` berisi token peer **jangan pernah dibuka**). Proses mati dilewati: di Windows lewat `OpenProcess` + `GetExitCodeProcess` + waktu mulai (`GetProcessTimes` vs `procStart`, cegah PID dipakai ulang). **Jangan** pakai `os.kill(pid, 0)` di Windows, karena itu = TerminateProcess. `registry_hidup()` = semua proses hidup (cache 5 dtk, field `master` menandai proses Master, `kurir` menandai proses `claude -p` pembantu desa lewat `proses_pembantu(cwd)`: cwd di bawah `<CLAUDE_DIR>/desa-master/` selain folder Master, yaitu kurir kilat, ringkasan Haiku, saran, ping pemakaian). `sesi_tujuan()` (dan `api_perlu`) membuang Master sendiri dan kurir; nama ganda diambil yang `updatedAt` terbaru. |
| `class Master` / `MASTER` | `mulai` (Popen `claude -p` stream-json, stdin tetap terbuka, `--resume` kalau ada `sesi`), `baca` (thread: stdout jadi event), `cek_masuk` (pesan masuk dari transkrip), `kirim(teks, gambar, tujuan)` (`tujuan` jadi baris pertama `[Tujuan: X]` dan field `ke` di event `kamu`; jalur absolut lampiran disisipkan ke pesan untuk Master sebagai baris `[Lampiran gambar: ...]`; event `kamu` menyimpan nama file di `gambar`), `henti(lupakan)`, `data(sejak)`. Event: `kamu`, `master`, `kirim` (`ke`), `masuk` (`dari`, `mid`), `alat`, `sistem`, `galat`. Status: `mati` / `siap` / `sibuk`. |
| `KURIR_*`, `nama_master`, `class Kurir` / `KURIR` | **mode kilat**: pesan user diteruskan apa adanya ke sesi tujuan tanpa giliran Master. Proses `claude -p --model haiku` **menetap** (stream-json, cwd `<CLAUDE_DIR>/desa-master/kurir`, `--tools SendMessage` saja, `--no-session-persistence`, `KURIR_SISTEM`), dimulai ulang tiap `KURIR_ULANG` = 30 pesan. `kirim()` mencatat event `kamu` (`kilat: true`) lalu mengantre; thread `kerja` mengantar satu per satu (`antar`): server memberi JSON `{to, message}`, kurir memanggil SendMessage, isi `tool_use` dicocokkan dengan pesan asli (beda = event `sistem` peringatan), sukses = event `kirim` (`kilat: true`), gagal / timeout `KURIR_TUNGGU` = 120 dtk = event `galat`. Pesan diberi awalan `[via Desa, kilat]` dan ekor aturan: balas ke nama Master (`nama_master()`: dari registry, menyalakan Master kalau mati) dengan awalan `[kilat]`, persetujuan berisiko tetap di sesi. Balasan masuk ke Master (event `masuk` seperti biasa); Master menjawab `[kilat dicatat]` (aturan di `ATURAN_DESA.md`). Terukur: pesan pertama ~9 dtk (kurir menyala), berikutnya ~3 dtk, ~0,001 USD per pesan. **Jangan** mengganti kurir dengan menulis langsung ke pipe sesi: itu butuh file `.key` yang dilarang dibaca. |
| `kumpulkan_sesi` (Chat Master) | sesi yang `cwd`-nya `MASTER_DIR` diberi judul `Chat Master` dan field `master`: `aktif` untuk `MASTER.sesi` (atau yang terbaru kalau belum ada), sisanya `lama` dengan judul `Chat Master (lama)` |
| `class H` / `kirim()` | HTTP: tulis per 16 KB, `TCP_NODELAY`, `Connection: close`, `host_ok()` (cek `Host`). `do_POST` hanya untuk `/api/master/*`. |

**API:**

| Endpoint | Isi |
|---|---|
| `/api/agen?jam=24[&ringkas=1]` | daftar lengkap. `ringkas=1` membuang `prompt`, `laporan`, `tugas`, `jejak`. |
| `/api/agen/detail?id=` | satu agen atau sesi (id sesi = `sesi-<uuid>`) |
| `/api/qa?k=` | katalog QA ke-k, plus `proyek` (ringkasan semua katalog) |
| `/api/qa/tc?k=&id=GUA-011` | satu test case |
| `/catatan` | isi catatan bersama |
| `/api/kostum` | pemetaan nama sesi -> tipe kostum dari `kostum.json` lokal (`{"kostum": [{"kata", "tipe"}]}`; kosong kalau file tak ada) |
| `/api/pakai` | pemakaian plan: `ada`, `diambil`, `batas[]` (`jenis`, `grup`, `label`, `persen`, `reset`, `parah`, `aktif`), `ekstra`, `rincian`; atau `ada: false` + `pesan` |
| `GET /api/master?sejak=N` | Chat Master: `status`, `sesi`, `galat`, `kurir` (status kurir kilat), `kurirAntre`, `akhir` (id event terakhir; kalau lebih kecil dari `sejak`, riwayat direset dan klien memuat ulang), event dengan id > N. Cukup cek `Host`. |
| `POST /api/master/kirim` | body `{"teks": "...", "lampiran": [nama, ...], "tujuan": "...", "kilat": true?}` (`kilat: true` + `tujuan` wajib = lewat `KURIR`, tanpa Master; tanpa tujuan 400) ke `MASTER.kirim()` (`tujuan` harus salah satu nama dari `sesi_tujuan()`, jadi tidak bisa menyisipkan baris lain) (menyalakan proses kalau mati). Teks boleh kosong kalau ada lampiran; nama lampiran harus cocok `RE_LAMPIRAN` dan filenya ada. |
| `GET /api/master/sesi` | `{"sesi": [{"nama", "status", "update"}]}` dari `sesi_tujuan()` |
| `GET /api/master/perlu` | `{"item": api_perlu()}` |
| `GET /api/master/riwayat?nama=` | `api_riwayat_sesi(nama)`: `{nama, status, item[]}`, atau 404 kalau sesi tidak hidup. Jalur ini harus dicek **sebelum** `startswith('/api/master')` yang umum. |
| `POST /api/master/lampiran` | body = byte gambar mentah (batas `LAMPIRAN_MAKS`, bukan 20 KB) → `{"nama"}` |
| `GET /api/master/lampiran/<nama>` | file lampiran (nama dicek `RE_LAMPIRAN`, jadi tak bisa keluar folder) |
| `POST /api/ringkas` | (ber-token) ringkasan gelembung /kantor. `api_ringkas()` membaca `kumpulkan_sesi`. Sesi yang diproses: Lead yang `jalan`, atau `menunggu` dan bukan fork; Chat Master dikecualikan. `tanda_ringkas` = hash status + tugas + tool + detail + teks akhir. Kalau tanda berubah dan sudah lewat `RINGKAS_JEDA` = 90 dtk sejak panggilan terakhir sesi itu, sesi masuk antrean `_ringkas['antre']`. Satu thread `pekerja_ringkas` memproses antrean lewat `panggil_ringkas`, yaitu `claude -p --model haiku --tools "" --strict-mcp-config --no-session-persistence --disable-slash-commands --system-prompt RINGKAS_SISTEM` (cwd `desa-master/Ringkas`, timeout 25 dtk). Hasilnya dibersihkan `bersih_ringkas` (satu baris, tanpa kutip/emoji, maks 90 karakter). Balasan endpoint = cache aktif + `antre`/`biaya`/`jumlah`/`gagal`. Terukur sekitar 0,00044 USD per panggilan. Klien (`ambilRingkas` di `k_kabar.js`, tiap 15 dtk, hanya saat `!document.hidden`) memakai teks hanya kalau `status` sama dengan status sekarang; kalau tidak, teks aturan. |
| `POST /api/sesi/bangun` | body `{"id": "<sessionId>"}` (ber-token seperti POST lain): buka lagi sesi Lead yang MATI di Claude Desktop lewat tautan `claude://claude.ai/epitaxy/local_<sessionId>` (`os.startfile`; macOS `open`, Linux `xdg-open`). Hanya sessionId pola UUID dari `sesi_bisa_bangun()` (transkrip 24 jam, bukan Chat Master, nama tidak sedang hidup, per nama transkrip terbaru), jeda `BANGUN_JEDA` = 30 dtk per sesi (429), lalu thread `_pantau_bangun` memeriksa registry tiap 2 dtk sampai `BANGUN_TUNGGU` = 60 dtk. `claude --desktop --resume` tidak dipakai: ia menolak jalan tanpa terminal. Uji 15-10: sesi uji muncul di registry/ListAgents 7 dtk sesudah dibuka, tanpa pesan pertama. Catatan: Desktop bisa menutup lagi sesi yang lama idle. |
| `POST /api/sesi/buka` | body `{"id": "<sessionId>"}` (ber-token): `buka_sesi` memindahkan Claude Desktop ke sesi HIDUP (registry, bukan Master/kurir; 409 kalau tidak) lewat `claude://claude.ai/epitaxy/<hostSessionId>` (`_buka_desktop(sid, host)`, fallback `local_<sid>`), jeda `BUKA_JEDA` = 3 dtk (429). Tombol **Buka sesi** di kartu dialog. Tidak menjawab apa pun. |
| `GET /api/sesi/bangun` | `{sesi: {sid: {nama, status (membangunkan/hidup/gagal), pesan, mulai}}}` 10 menit terakhir |
| `POST /api/master/ulang` | `MASTER.henti()`: kiriman berikutnya melanjutkan lewat `--resume` |
| `POST /api/master/baru` | `MASTER.henti(lupakan=True)`: hapus `sesi.json`, percakapan baru |

Semua POST: cek `Host`, lalu `Origin` (kalau ada, harus `http://localhost:<PORT>` / `http://127.0.0.1:<PORT>`), lalu `X-Token` (`secrets.compare_digest`), `Content-Length` paling besar 20000, JSON objek, dan `teks` (str, di-strip, tidak kosong, paling panjang 8000). Tidak ada `do_OPTIONS`, jadi preflight CORS lintas situs gagal (501).

### `desa.html` (urutan bagian di `<script type="module">`)

Di `<head>`: favicon logo SC (SpeedCahya Studio) hitam-putih 16 dan 32 px sebagai data URI PNG (bagian SC + pisang dari logo putih, di atas kotak hitam membulat, supaya terbaca di tab terang maupun gelap). Tidak ada file ikon terpisah dan tidak ada route server untuknya.

| Penanda `// ═════` | Isi |
|---|---|
| KONFIG | `SIMPAN_MENIT` (agen selesai duduk di kedai), `POLL_MS`, `LAJU`, `SKALA_ORANG`, `WARNA` per peran, `LEAD_TAHAN`, `AKTIVITAS` (teks gelembung), `IKON` + `pil()` (ikon SVG per peran) |
| RENDERER, SCENE, KAMERA | renderer ACES + sRGB + PCFSoft, `hemi`, `matahari` (+ `ARAH_MATAHARI`), kamera ortografis miring (`kam.az` / `el` / `zoom`, `VIEW`, jarak 260, near 1), `aturKamera`, `aturBayangan` (frustum bayangan ketat mengikuti kamera, di-snap ke grid texel) |
| POST-PROCESSING | `FX` = EffectComposer: RenderPass (MSAA 4x) → GTAO (Ultra saja) → UnrealBloom (setengah resolusi) → tilt-shift H/V → OutputPass (tone mapping) → `GRADE` (tint, saturasi, kontras, vinyet). `ukuran()` mengatur ukuran semuanya. |
| TEKSTUR PROSEDURAL | `derau()` (value noise tileable), `TEX.*`: rumput, tanah, batu, pasir, kayu, butir, awan, perkamen, blob. `WAKTU` = uniform waktu bersama. |
| MATERIAL & HELPER | `mat()` (cache, semua diberi peta `TEX.butir`), `kotak`, `silinder`, `labelDunia`, `pasangAngin()` (shader angin utk pohon, rumput, bunga) |
| DUNIA | `HIDUP[]` = animasi dunia `f(t, dt)` per frame. `SUASANA` (lampu, malam, jam). Tanah: `tinggi(x,z)`, `sungaiZ`, `KOLAM`, mask canvas `kMask` (R = jalan, G = tepi air) yang dibaca shader tanah dan `bacaMask()`. Helper: `alas` (bertekstur), `jalan` (kurva S dilukis ke mask), `api`, `asapDari`, `baraLayang`, `lentera`, `bendera` / `benderaDi`, `umbul`, `tong`, `peti`, `pagar`, dll. `PARTIKEL[]` + `grupPartikel()`. `AREA` + `RADIUS` = pusat dan jari-jari tiap area. Pembangun area per peran, Aula Guild, sungai/kolam/jembatan/ladang. `bangunTanah()`, `bebas()`, `bangunPohon()` (InstancedMesh), rumput & bunga instanced. |
| SINGGASANA, PASAR, HEWAN | (di DUNIA, sebelum Aula Guild) karpet + kursi bersandaran tinggi + meja tulis (gulungan, buku, tinta, pena bulu, lilin emisif berkedip, tanpa PointLight) di `AREA.Takhta`, grup diputar `π/4` menghadap kamera bawaan; `TAKHTA.pos` / `yaw` = kursi Master. Pasar di `AREA.Pasar`: `kios()` (atap belang setinggi 3,55, di atas kepala penjual; `userData.penjual` = titik berdiri penjual), `KIOS`, gerobak, `BANGKU_NENEK`, pot bunga. `HEWAN` (ayam mematuk di dekat ladang) dan kucing tidur di dekat kedai; semua mesh bergerak `userData.dinamis`. |
| ATMOSFER | `KUNCI_JAM` (warna dan kekuatan cahaya per jam), `atmosfer(dt)`, `LAMPU_MALAM` (5 PointLight tetap), kunang-kunang, daun gugur, burung, `SUARA` (WebAudio prosedural) |
| STASIUN KERJA | `buatStasiun(props, pembangunProp)`: agen berdiri di **samping** properti (`kananLayar`), bukan di belakang. Properti yang dibuat pembangun ditandai `userData.dinamis`. `STASIUN[peran]` + `STASIUN.Lead_<Area>`, `areaLead()`, `ambilSlot` / `lepasSlot` |
| QUEST QA | `QUEST` (state; `katalog` = proyek terpilih, diingat di `localStorage.desaQuestProyek`), `bangunQuest` (papan berbingkai per grup + kertas perkamen `InstancedMesh` + slime FAIL; hanya proyek terpilih), `soroti`, `ambilQuest` (tiap 30 detik), `gambarQuest` (tab panel kiri: daftar proyek `.qpr`, grup, filter, daftar TC), `pilihTC` (detail TC) |
| CHAT MASTER | (setelah `gantiTab`) jendela `#master` terpisah (bukan tab), dibuka tombol `#bMaster` di bar bawah. `TOKEN_MASTER` (placeholder `__TOKEN_MASTER__`, diganti server saat `/desa` dilayani; harus muncul **sekali** saja di file), `MCHAT` (state), tampilan ala aplikasi chat: `itemChat` / `itemRiwayat` (event jadi `{p: pengirim, w, id, html}`; `p = null` = baris sistem di tengah, misal kartu penerusan dan alat) lalu `susunChat` (baris `.mrow` kiri/kanan: avatar `avatarChat` (segel merah `CM` untuk Master, inisial berwarna `hueChat` untuk sesi), nama + jam di `.mkep`, jam + chip tujuan di `.mkaki` untuk pesanmu; pesan beruntun dari pengirim yang sama dalam 5 menit digabung (`.lanjut`); pemisah `.mtgl` kalau ganti hari atau jeda lebih dari 30 menit). Mode kilat: saklar `.mkilat` di baris tujuan (hanya saat chip dipilih; `MCHAT.kilat`, `localStorage.desaKilat`), kirim dengan `kilat: true` (status Master tidak diset sibuk); pesan kilat diberi chip `⚡ X` di `.mkaki`, kartu kirim berikon kilat, baris `.mx.mantar` "mengantar pesan kilat" selama `MCHAT.kurir === 'sibuk'` / antre, balasan sesi berawalan `[kilat]` diberi label "balasan kilat" (awalan dibuang), dan balasan Master persis `[kilat dicatat]` disembunyikan (`itemChat` mengembalikan `null`). Balasan Master berawalan `[dari X]` (`RE_DARI`) ditampilkan sebagai pesan dari X (chip `.mnama.chip` berwarna sesi + "diteruskan Master"), awalannya dibuang. Saat Master `sibuk` ada gelembung "Master sedang mengetik". Markdown: `mdInline` (`` `kode` `` dengan jalur file bisa diklik untuk disalin `.mcopy`, `**tebal**`, `*miring*`, `[teks](url)`) dan `mdChat` (paragraf, judul `#`, daftar `-` / `1.` bertingkat lewat `mdDaftar`, blok ``` dengan tombol salin `.msalin`, tabel, kutipan `>`, `---`). Font chat `--chat` = Nunito (lokal, disematkan) dengan cadangan Segoe UI / system-ui, 14px / 1.55. `barisChat` / `gambarChat`, `ambilChat` (polling 1,5 dtk saat panel terbuka, 5 dtk saat tidak; satu permintaan sekaligus lewat `MCHAT.sedang`; titik `#bMaster.baru` untuk balasan belum dibaca), `postMaster` (header `X-Token`). Sesi tujuan: `MCHAT.sesi` / `MCHAT.tujuan`, `ambilSesi` (saat panel dibuka + tiap 10 dtk), chip di `#mSesi` (`gambarSesi`; pilihan menetap, klik lagi / batal untuk melepas). Memilih chip juga membuka tab riwayat: `MCHAT.lihat` (`master` / `riwayat`), `#mTab` (`gambarTab`; titik `baru` di tab Chat Master lewat `MCHAT.belumTab`), `ambilRiwayat` (tiap 4 dtk saat dilihat), `barisRiwayat`; `gambarChat` punya cabang riwayat. Riwayat diambil selama ada tujuan (bukan hanya saat tab riwayat dilihat), karena juga dipakai saran: `saranDari(riw)` (aturan dari jawaban `claude` terakhir: opsi A–D, restart / commit / push / upload, pertanyaan, error; maks 4) lalu `gambarSaran` ke `#mSaran`; klik saran mengisi `#mTeks`, tidak mengirim. Sesudah kirim, atau saat galat, tampilan kembali ke `master`. Saran AI: `kunciSaran` (tujuan + jam item terakhir riwayatnya; tanpa tujuan: jam balasan Master terakhir), `siapSaranAI` (lawan bicara tidak sibuk), `mintaSaranAI` (satu sekaligus, lalu memanggil `gambarSaran` lagi kalau konteks berubah), cache `MCHAT.saranAI`, `MCHAT.saranGagal` (tidak diulang), saklar `.msr-ai` (`localStorage.desaSaranAI`), `gambarSaranUI` (AI, atau hasil AI terakhir untuk tujuan yang sama selama memuat, atau aturan). Aturan: `konteksSaran` / `ekorSaran` / `saranDari`. Blok `**Perlu kamu jawab:**` + daftar bernomor dirender `teksJawab(teks, ctx)` jadi `.mtanya` (balasan Master dan riwayat). Judul grup di sela poin (baris miring/tebal utuh, misalnya `*Sesi A (/kantor)*`, atau `### X`, yang diikuti poin bernomor; `RE_GRUP`/`grupSah`) dicatat sebagai `li.mgrup` dan tidak memutus daftar. Nomor poin (`data-p`, `li value`) = nomor tulisan Master kalau semuanya unik, selain itu 1..n. Butir `-` di bawah poin bernomor dirender sebagai sub-daftar (`.msub`) dan jadi pilihan poin itu (`opsiPoinLengkap`: teks tebal di awal sub-butir atau teks sebelum `:`). Baris kosong di antara poin tidak memutus daftar. Untuk blok aktif (`hitungTanyaAktif`: balasan Master terakhir yang berblok dan belum diikuti pesan `kamu`), `opsiPoin` mengambil pilihan tiap poin (2 atau lebih teks tebal, atau pola `(x / y)`; nilai = huruf A-D kalau label diawali huruf itu) dan membuat tombol `.mop`. Klik mengisi `#mTeks` lewat `MCHAT.jawab` (hanya mengganti bagian yang tadi diisi otomatis) dan tidak mengirim. Rekomendasi Master per poin: `Saran: **X**` (`RE_SARAN`, dicabut dari teks poin / sub-butir oleh `cabutSaran` sebelum pilihan diurai, jadi tidak jadi tombol). Tombol yang cocok (`cocokSaran`: nilai, label, atau huruf A-D) diberi kelas `.mop.rek` (bintang + border emas); kalau tak ada tombol yang cocok (blok lama, riwayat), tampil label `.msaran`. Tombol `.mpakai` ("pakai semua saran") di judul blok aktif mengisi semua poin yang punya saran sekaligus lewat `isiJawab(n)`, juga tanpa mengirim. Blok lama mendapat kelas `lama` dan label "sudah dijawab". Lampiran: `MCHAT.lamp` (blob + object URL), paste di `#mTeks` (teks biasa tetap tertempel; `preventDefault` hanya kalau clipboard tanpa teks), pratinjau `#mLamp` (× = `buangLamp`), saat kirim `unggahLamp` per gambar lalu `kirim` dengan `lampiran`. Jendela: `bukaChat`, seret lewat `#mJudul`, ukuran lewat pegangan `.mrz` (`w` / `e` / `s` / `sw` / `se`; pointer capture, `body.ukurPanel` mencegah seleksi teks; min 280×260, dijepit ke layar), `lepasJangkarM` (dari jangkar kanan-bawah ke left/top saat pertama dibuka), `jepitPanelM` (tetap di layar), simpan ke `localStorage.desaMaster` (`buka`, `x`, `y`, `w`, `h`). Ukur posisi pakai `offset*`, bukan `getBoundingClientRect` (animasi `muncul` memakai `scale`), dan jangan ukur saat panel tertutup atau viewport 0. Lemparan (pengganti kurir surat): event `kirim` = `lempar('tombak', leadMaster(), cariLead(ke))`, event `masuk` = `lempar('panah', cariLead(dari), leadMaster())`. Pelempar menghadap sasaran (`o.yawPaksa`, dibaca `langkah()`), ancang-ancang 0,6 dtk (`o.aksi` + `poseAksi()` di akhir `pose()`; tombak dipegang di atas bahu, busur untuk panah), proyektil terbang parabola dan menghadap arah gerak (quaternion dari sumbu +Y), lalu menancap miring di tanah sekitar 1,2 unit di depan kaki sasaran (tidak mengenai badan). Sasaran kaget (`o.reaksiT`), dan proyektil memudar setelah sekitar 3 dtk. Paling banyak `LEMPAR_MAKS` = 2 aktif, antre `ANTRE_LEMPAR` maks 6. Sasaran yang tak ada di peta dilewati; tanpa Master di peta, lemparan berasal dari `AREA.Aula`. Mesh `userData.dinamis`, tanpa lampu baru. `areaLead()` menaruh Lead `Chat Master` selalu di singgasananya (`AREA.Takhta`, `STASIUN.Lead_Takhta`, kursi dari `TAKHTA.pos`). Di sana `animLead` memberi pose duduk: `tulisDuduk` (kerja/idle singkat: menulis dengan pena, sesekali menengadah dan mencelup tinta), `bacaDuduk` (menunggu: membaca gulungan), `tidurDuduk` (diam). Saat melempar, `poseAksi` meluruskan kaki dulu (berdiri), lalu pose duduk kembali di frame berikutnya; tombak di tangan disembunyikan selama duduk (ada tombak bersandar di singgasana). |
| UI PANEL (tema) | blok CSS `PENYEMPURNAAN UI PANEL` di akhir `<style>` (menimpa aturan lama): warna status satu sistem (`--st-kerja` hijau, `--st-tunggu` biru, `--st-diam` kuning, `--st-mati` abu) untuk titik daftar, chip tujuan, dan status Master. Ringkasan panel kiri = legenda (angka 0 disembunyikan), lencana peran hanya untuk subagen (bukan Lead), `dur()` memakai satuan jelas (dtk / mnt / j / hr), dan panel kiri setinggi isinya. Panel Chat: status di `.mjudul`, aksi berisiko di menu `#mMenu`, `.mkomposer` (chip tujuan dan saran masing-masing satu baris geser, roda mouse menggeser horizontal), kartu penerusan `.mk`, dan pesan panjang dilipat secara pintar (`isiPesan`: kalau pembuka lebih dari `LIPAT_MIN` = 1400 karakter, paragraf pertama dan blok "Perlu kamu jawab" tetap tampil, rinciannya masuk `.mlipat` dengan tombol "Tampilkan rincian (n baris)"; status buka per kunci di `MCHAT.lengkap`). `#perlu` menyatu di bagian atas `#kiri` (di antara header dan `#daftar`, bukan panel melayang), jadi tak pernah tertimpa; teks item dipotong 2 baris (`-webkit-line-clamp`), teks lengkap di tooltip. |
| PERLU JAWABAN | (di dalam blok Chat Master, sebelum handler `#mSaran`) `PERLU` (item, `tutup` = kunci `nama|w|jenis` yang disembunyikan di `localStorage.desaPerluTutup`, `ciut` di `desaPerluCiut`), `ambilPerlu` (tiap 5 dtk; dialog baru = `PERLU.ciut = false`), `gambarPerlu` (panel `#perlu` di atas tengah + angka di `document.title`; ada dialog -> kelas `ada-dialog`, judul "Butuh jawabanmu"), `pitDialog(x)` (kartu dialog: pertanyaan, chip pilihan, tombol `.pbuka` -> `postMaster('/api/sesi/buka')`). CSS kartu dialog = blok `<style>` terakhir sebelum `</head>` (sama di desa/kebun/kantor). Di kantor `cekTanya` juga memberi "!" ke fork untuk jenis dialog. Klik item: `bukaChat`, set `MCHAT.tujuan` + `lihat = 'riwayat'`, `ambilRiwayat`. |
| PEMAKAIAN PLAN | (setelah kurir) `PAKAI`, `ambilPakai` (tiap 30 dtk), `gambarPakai` (strip `#pakai` di header panel kiri: batas sesi + mingguan semua model), `gambarRinciPakai` (panel `#pakaiRinci`: semua batas, reset, kredit ekstra, umur data; lebih dari 30 menit = basi). Warna bar `warnaPakai`: hijau, kuning mulai 75%, merah mulai 90% (atau `severity` dari cache). |
| KARAKTER CHIBI | `matK()` (shading halus + rim light), `gabungAnak()` (gabung mesh per tulang), `buatKarakter(peran, id, nama)`: kerangka `pinggul` → `leher` / `bahuK` / `bahuKi` (+ `sikuK` / `sikuKi`) / `pahaK` / `pahaKi` (+ `lututK` / `lututKi`). Sesi utama (Lead) memakai kostum per sesi (`kostumSesi`): tipe generik `TIPE_KOSTUM` (komandan / pemahat / ksatria / juru_tulis / pencatat / penjelajah / serba_bisa / umum; warna `WARNA_KOSTUM`, `umum` berwarna dari hash nama). Chat Master selalu `komandan`; pemetaan nama sesi ke tipe dibaca dari `kostum.json` LOKAL lewat `GET /api/kostum` (`api_kostum`, divalidasi; `ambil()` menunggu `KOSTUM_SIAP` sebelum karakter pertama dibuat). Jangan menulis nama sesi pribadi di kode atau dokumen (repo publik) dengan alat khas (`s.al` tangan kanan, `s.alKi` tangan kiri: pahat, papan, peta, tombak) dan animasi kerja `KERJA_KOSTUM` (pahat, uji, tulis, catat, peta, utak, perintah). Lead `menunggu` = `tunggu` (bersedekap, ketuk kaki, lirik jam); idle sesekali garuk kepala; jalan menekuk lutut dan siku. Lainnya: `mata` (kedip), `bayang` (bayangan kontak), alat di tangan kanan (`s.al`), kostum per peran, warna kulit dan rambut dari `hashTeks(id)` |
| AGEN DI DUNIA | `animDari` (tool ke animasi), `buatAgenDunia`, `tempatkan` (tujuan menurut status, alur lapor → kedai → pulang), `sinkron` (data ke dunia; jeda pindah area untuk Lead), `tulisLabel` |
| ANIMASI | `pose(o, dt)` dengan `switch` per animasi (`tempa`, `panas`, `celup`, `baca`, `uji`, `teropong`, `tulis`, `tidur`, `santai`, `lapor`, `perintah`, `jalan`), napas, kedip, `animLead`, `langkah` |
| WARGA DESA | (sebelum DATA) NPC penghias, **bukan** sesi: tidak masuk `AGEN`, jadi tidak bisa diklik, tanpa tooltip, label, daftar, atau chip tujuan. `buatWarga(tipe, perilaku, pos, ekstra)` memakai `buatKarakter('Warga', id, tipe)` (kostum cabang `peran === 'Warga'`, warna `WARNA_WARGA`; tipe: petani, pedagang, anak (skala 0,78), penjaga, nenek, ibu). Perilaku: `jalan` (antar `TITIK_JALAN`, ngobrol berdua kalau berpapasan), `ladang` (mencangkul), `kios` (berdagang, melambai), `main` (anak berkejaran memutar), `jaga` (penjaga gerbang mondar-mandir), `duduk` (nenek merajut). Malam (`SUASANA.malam` > 0,6) semua kecuali penjaga berjalan ke gerbang lalu disembunyikan; muncul lagi saat < 0,35. Pose sendiri di `poseWarga`; mesh `dinamis`, tanpa cast shadow (cukup `bayang`). |
| DATA | `buatDemo` / `majuDemo` (tombol Demo), `semuaAgen`, `ambil` (polling `/api/agen?ringkas=1`) |
| BANGUNIN (UI) | (di bagian UI, sebelum `pilih`) `bisaBangun(a)` (Lead `selesai`, bukan Master, tidak ada sesi hidup / transkrip lebih baru bernama sama), `tombolBangun(a)` (tombol `.bangunin` di kartu daftar dan panel detail Lead), chip `.msc.mati` "zz nama" di baris tujuan Chat Master (maks 6 terbaru), `bangunin(sid)` (konfirmasi lalu `postMaster('/api/sesi/bangun')`), `ambilBangun` (polling 2 dtk selama ada yang membangunkan; selesai -> `ambil()` + `ambilSesi()`; di kebun juga `notif`). `BANGUN` sengaja `var` (dibaca `gambarSesi`). |
| UI | `gambarDaftar` (entri `master === 'aktif'` dipin paling atas di grup "Chat Master"; teks statusnya dari `statusPin` = status proses panel `MCHAT.status` (sibuk = sedang kerja, mati = tidur, selain itu siap/menunggu), karena server menandai sesi yang sepi >30 mnt "selesai" padahal Master memang idle di antara pesan, `.item.pin`; subagen (bukan Lead) yang `diam` masuk grup terlipat "Subagen diam (N)" (`grp.sub`, `subSembunyi`, `localStorage.desaSubDiam`, `.grpLipat[data-lipat=sub]`) dan di ringkasan atas dihitung terpisah sebagai "subagen diam", bukan "diam"; grup Arsip 24 jam bisa dilipat: `arsipSembunyi`, `localStorage.desaArsip`, klik `.grpLipat[data-lipat=arsip]`), `detailDari` (ambil detail per agen), `gambarDetail` / `gambarDetailLead`, `pilih` |
| KONTROL KAMERA | drag, scroll, WASD, Q/E, `pick()` (agen, slime, kertas TC lewat `instanceId`, papan); `aturKontrol(ciut)` menciutkan bar tombol bawah (`#kontrol.ciut`, tombol `#bKontrol` / H, `localStorage.desaKontrol`), tombol `#bMaster` tetap tampil |
| STATIC BATCHING | `gabungStatis()`: mesh dunia yang tidak digerakkan `HIDUP` digabung per material (sekali, sebelum data pertama) |
| KUALITAS GRAFIS / LOOP | `kualitas` (`hemat` / `normal` / `ultra`), `terapkanKualitas`, saran hemat saat fps di bawah 40, lalu loop: kamera, bayangan, agen, partikel, `atmosfer`, `HIDUP`, render (composer atau langsung), peta mini |
| TOOLTIP / PETA MINI | tooltip hover (`pick` tiap 70 ms), `PETA` (dasar dari mask, diputar sesuai `kam.az`, klik = terbang), fps, tombol M; parser hash `#kam=` / `waktu=` |

#### Arsitektur render desa

- **Jalur render.** Mode Normal dan Ultra memakai `FX.c.render()` (composer). Mode Hemat memanggil `renderer.render()` langsung, jadi tanpa bloom, tilt-shift, dan grading; tone mapping ACES tetap jalan karena dikerjakan renderer.
- **Cahaya.** Satu `DirectionalLight` (matahari siang, bulan malam) yang menghasilkan bayangan, satu `HemisphereLight`, dan PointLight dalam jumlah **tetap**: api tungku, api kedai, bola sihir, plus 5 `LAMPU_MALAM`. Yang berubah hanya intensitasnya.
- **Emisif + bloom.** Api, lentera, jendela, kunang-kunang, dan bara memakai `emissiveIntensity` di atas 1, sehingga melewati ambang bloom (1.05, linear HDR). Benda biasa di bawah ambang, jadi tidak ikut bersinar.
- **Draw call.** Dunia statis digabung oleh `gabungStatis()`. Pohon, rumput, bunga, daun, dan kertas Quest memakai `InstancedMesh`, dan karakter digabung per tulang oleh `gabungAnak()`. Hasil ukur ada di bagian 7.
- **Shader kustom** lewat `onBeforeCompile`: tanah (splat rumput/tanah dari mask, bayangan awan), air (normal bergelombang, garis arus), angin (`pasangAngin`), rim light karakter (`matK`). Semuanya memakai uniform `WAKTU`.

#### Setelan kualitas (tombol "Grafis", disimpan di `localStorage.desaKualitas`)

| | Hemat | Normal (bawaan) | Ultra |
|---|---|---|---|
| Batas fps | 60 (di monitor >60 Hz) | 60 (di monitor >60 Hz) | 60 (di monitor >60 Hz) |
| Resolusi | 1x | 1x, dinamis 60–100% | maks 1.5x, dinamis 60–100% |
| MSAA (di composer) | - (antialias bawaan) | 2x | 4x |
| Bayangan matahari | mati | 2048 | 4096 |
| Bloom, tilt-shift, grading | mati | nyala | nyala |
| Ambient occlusion (GTAO) | mati | mati | nyala |
| Rumput, partikel (asap, bara, kunang-kunang, daun, burung, kertas melayang, rune) | mati | nyala | nyala |
| Bayangan kontak karakter | nyala | nyala | nyala |

**Resolusi dinamis** (`resolusiDinamis()`): di Normal dan Ultra, fps diukur tiap 1,5 detik. Di bawah 48 fps, resolusi render turun 10% (minimal 60%); di atas 57 fps, naik lagi 10%. Ada jeda 2 detik setelah setiap perubahan supaya tidak naik-turun terus. Frame yang lebih lama dari 0,25 detik (misalnya tab sempat tersembunyi) diabaikan. Skala yang sedang aktif tampil di kaki peta mini (misalnya `45 fps · 80%`).

`localStorage.desaHemat` lama tetap dibaca (nilai `1` berarti Hemat) dan ikut ditulis supaya kompatibel. Siklus tombolnya: Normal → Ultra → Hemat → Normal.

### `kebun.html` (Kebun Agen, versi Harvest Moon: Back to Nature)

Dibangun dari `desa.html`: bagian **KONFIG, QUEST QA, CHAT MASTER, PERLU JAWABAN, PEMAKAIAN PLAN, PARTIKEL, AGEN DI DUNIA, DATA, UI, STATIC BATCHING, TOOLTIP** sama persis (hanya `animDari`, proyektil surat, `poseAksi`, `KANAN_Q`, dan ukuran papan Quest yang berbeda). Bagian dunia 3D diganti seluruhnya. Kalau mengubah panel/chat di `desa.html`, salin perubahannya ke `kebun.html` juga (atau sebaliknya). Pengamanan dan API server tidak berbeda; `/kebun` hanya route tambahan yang menyisipkan `MASTER_TOKEN` seperti `/desa`.

| Penanda `// ═════` | Isi |
|---|---|
| RENDERER, SCENE, KAMERA | gaya bawaan HD: resolusi penuh, antialias, PCFSoft shadow dari `matahari` (frustum mengikuti kamera, `aturBayangan`), Lambert, tanpa tone mapping. Kamera **fixed oblique / three-quarter top-down** ala BTN: `PerspectiveCamera(32)`, `kam.el` = 0.611 rad (~35 derajat, landai), `kam.az` = `AZ_KAM` = 65 derajat (kamera dari timur-tenggara sehingga kebun tampak diagonal; tetap, pemain tidak bisa memutar). Karena landai, pandangan menjangkau jauh ke barat laut: `TANAH_LUAR` (bidang rumput 900x900 di bawah tilemap, warna ikut musim), sabuk hutan luar di barat & utara, dan `scene.fog` berwarna langit yang jaraknya diatur `atmosfer()` relatif jarak kamera (`near` = 1,25 d, `far` = 3 d). `geser()` memproyeksikan arah layar dengan `kam.az`; `HADAP` = `AZ_KAM` (agen menghadap kamera); peta mini diputar `kam.az`, `VIEW` = 24, zoom 0.55-2.2, geser dibatasi `BATAS_KAM`, mengikuti `kam.fokus`. Tidak ada rotasi (tombol Q/E dihapus). |
| MODE PS1 (opsional) | `PS1.aktif` (tombol Gaya): render ke `RT` 240 baris (nearest) lalu shader `LAYAR` (kuantisasi 15-bit + dither Bayer 4x4 + tint); `ps1(material)` menambal shader semua material: snap verteks ke grid piksel (`uGoyang`) dan tekstur afin (`uAffin`); di mode HD kedua uniform 0. Jebakan: `onBeforeCompile` menerima shader **sebelum** `#include` diurai, jadi yang diganti adalah chunk `#include <map_fragment>` / `<project_vertex>`, bukan isinya. |
| TEKSTUR PROSEDURAL HALUS | `derau()` value noise, `tileDerau`, `tileRumput(palet, varian)`; `TEX.*` 32-64 px linear + mipmap: tanah, jalan, ladang, ladangBasah, pakan, batu, air, salju, kayu, kayuTua, genteng, gentengAbu, jerami, plester, bataPutih, batuCerobong, pagarKayu, perkamen, blob, daun. `PALET` per musim (rumput, daun, bunga, langit). |
| GEOMETRI LEMBUT | gaya "soft low-poly" (tanpa sudut tajam): `geoKotak` (`RoundedBoxGeometry`, diimpor dari addons; radius <= 0.14 / 24% sisi terpendek; grup 6 sisi tetap untuk multi-material), `geoSilinder` (lathe dengan tepi atas/bawah membulat), `geoBola` (sphere halus), `geoGumpal` (sphere sedikit tak beraturan: batu, semak, kanopi, daun tanaman). Semua `BoxGeometry` di karakter/dunia memakai `geoKotak`. |
| MATERIAL & HELPER | `mat()` (cache MeshLambert + `ps1`), `matTex`, `emisif`, `kotak` / `silinder` / `bola` (cast+receive shadow, geometri lembut), `kotakTex` (tekstur per sisi diulang per `tile` unit), `atap` (prisma pelana bertekstur genteng + bubungan & lis bulat), `labelDunia`, `blob` (bayangan kontak tipis). `ps1()` juga menambah AO kontak palsu (`vTinggi`: makin dekat tanah makin gelap lembut) dan rim light hangat; material dengan kunci `tanah`/`air` mendapat define `TANPA_AO`. |
| DUNIA | tile `TILE` = 2 unit, kebun `W` x `D` = 40x30 tile, pinggiran `PINGGIR` 12 tile. `DENAH` = posisi semua bangunan dalam tile (dari riset manual BTN; lihat komentar di atasnya). Tilemap `peta` (kode `T_*`) digambar ke satu kanvas `kTanah` (`PXT` = 32 px/tile) -> `TEX.tilemap` di satu plane; `gambarTilemap()` (dipanggil ulang saat ganti musim) melukis per LAPISAN (`lapisan`): pola tekstur jenis itu dipotong topeng tile yang diblur lalu diambang (`topengJenis`) sehingga tepi rumput/jalan/petak/air membulat dan mulus; petak ladang diberi bayangan dalam (cekung). Kolam ikan = bidang air elips. Air (`bidangAir`: kolam ikan + sungai, tekstur bergeser). Pembangun: `rumahPetani` (plester + `balok` half-timber, genteng, cerobong, kanopi pintu, teras + meja tulis Master -> `DENAH.rumah.duduk`), `kandang` (ayam/sapi/kuda; `R.pintu`, `R.pusat`), `gudangKayu`, `kincirAir` (roda berputar), `ayunan`, `dermagaSungai`, `jembatan`, `pagar`/`pagarKotak`, `pohon`/`bangunPohon` (material daun sendiri, diganti warnanya per musim), puing (`tunggul`, `batu`, `ranting`, `rumputLiar`), `bunga`, `bangkuTaman` -> `KURSI`. `PETAK_LADANG` (petak 3x3: kering/basah/rumput, tanaman, tahap) -> `bangunTanaman()` InstancedMesh per tahap. `AREA`/`RADIUS`/`TITIK` (gerbang = celah pagar utara ke jalan desa, papan = depan kotak kirim). `percik()` partikel debu/air/pakan. `terapkanMusim()`. |
| ATMOSFER | sama dengan desa (realtime, `KUNCI_JAM`) tanpa post-processing: warna lampu, langit (`PALET[musim].langit` siang), jendela menyala (`JENDELA`), `SUARA` sederhana. |
| STASIUN KERJA | Dev = tepi barat petak garapan menghadap timur (`slotLadang`, yaw pi/2); QA = padang sapi; Tester = halaman kuda; Document = halaman ayam; `Lain` = `KURSI` bangku kolam. Lead: `Lead_Ladang`, `Lead_Sapi`, `Lead_Kuda`, `Lead_Ayam`, `Lead_Kayu` (barat tunggul, menghadap timur), `Lead_Kotak` (kotak kirim), `Lead_Rumah` (kursi teras, Chat Master), `Lead_Ayunan` (tidur; slot `ayunan: true`), `Lead_Kolam` (memancing di tepi sungai, yaw 0). `areaLead`: Chat Master -> Rumah; diam -> Ayunan; menunggu -> Kolam; Agent/SendMessage -> Kotak; edit (.md) -> Ayam, edit lain -> Ladang; bash -> Kayu; roblox/browser -> Kuda; selain itu Sapi. |
| KEBUN ASRI | (`k_asri` sesudah DUNIA) halaman dalam pagar = rumput (`T_RUMPUT`), tanah hanya di lahan garapan (18 kolom barat ladang), bangunan, dan halaman kandang; jalan setapak tambahan 1 tile (`jalanTile(..., 1)`). Vegetasi `InstancedMesh` (satu draw call per jenis, `ASRI.im`): rumput tinggi, ilalang + bulu, tangkai + bunga liar berkelompok (`WARNA_BUNGA` per musim), semak + bunga semak, rambatan di tiang pagar (`TIANG_PAGAR`, dicatat `pagar()`), lumut di batu (`BATU_LIST`, dicatat `batu()`), teratai + bunganya, capung, kawanan burung, kelopak/daun/salju terbang (`WARNA_TERBANG`), berkas sinar pagi/sore (aditif), ikan melompat (satu mesh). `LARANG`/`bebas()` = titik tanpa tumbuhan (bangunan, perabot, bangku, pohon, semak). Goyang angin `angin(material, kuat, dasar)`: tambal vertex shader (fase dari posisi instance, uniform `WAKTU` diisi lewat `HIDUP`). Kepadatan `RIMBUN` (tombol `#bRimbun`, `localStorage.kebunRimbun` rendah/sedang/tinggi = 0,4/0,7/1, muat ulang). Warna musim: `asriMusim(m)` dari `terapkanMusim` (dijaga `ASRI_SIAP`, sengaja `var`). Pohon (`bangunPohon`) kini InstancedMesh per bagian (batang 6 sisi terbuka, kanopi `geoGumpal` 9x7, kerucut 8), jenis tambahan `bunga` (kanopi `mBunga`: merah muda di semi), `buah` (jeruk), `tinggi`, plus 16 pohon di rumput lapang dalam kebun. Kabut: lebih tipis (1,6 d sampai 4 d), lebih rapat sekitar jam 6.8 (`_kabutPagi`). Suara: aliran air (derau pita 1,1 kHz berdenyut) bersama angin & burung saat Suara aktif. |
| STATIC BATCHING (kebun) | `k_statis.js` menggantikan `gabungStatis` desa: mesh multi-material (`kotakTex`) dipecah per grup material; semua material `MAT_POLOS` (dari `mat(c)` tanpa opsi) jadi satu mesh berwarna verteks `MAT_VC_STATIS` per kombinasi bayangan; sisanya per material. Hewan juga digabung per tulang lewat `gabungAnak(o, MAT_POLOS, MAT_VC_STATIS)` (ekor `ek` dijaga). Material yang warnanya diubah saat jalan JANGAN dibuat lewat `mat(c)` polos (pakai material sendiri). |
| RENGGANG SLOT | (k_stasiun, sekali saat mulai) pasangan slot stasiun yang berdekatan tapi hampir segaris dengan arah pandang kamera (selisih horizontal layar < 1.3 dan vertikal < 2.6) digeser tegak lurus arah pandang supaya badan tidak menyatu di layar; kursi dan ayunan tidak digeser. |
| KERUMUNAN & LABEL | (k_stasiun + UI PACK) `hitungKerumunan(now)` dipanggil di awal `sinkron()`: subagen (bukan Lead) yang `diam` atau baru `selesai` diurutkan dari `akhir` terbaru; hanya `MAKS_SANTAI` = 5 (plus yang dipilih) yang tampil di peta, sisanya masuk `SANTAI_SEMBUNYI` (pulang lewat gerbang, tetap ada di daftar) dan dihitung di penanda CSS2D `.kerumunan` "+N santai" di tepi kolam (tooltip = nama; klik = gulir daftar ke grup diam). Slot tambahan saat stasiun penuh (`ambilSlot`) memakai spiral sudut emas dengan jarak minimal 1,6 dan tidak di tile air (dulu `n*2.1` rad: tiap 3 slot kembali ke titik yang sama sehingga agen bertumpuk). `rapikanLabel` (tiap 150 ms): label agen diurutkan prioritas (dipilih, Lead, jalan, menunggu, diam; lalu yang dekat kamera), label yang menimpa label lebih penting atau penanda kerumunan diberi kelas `sesak` (`visibility:hidden`, tetap di tata letak supaya bisa diukur). |
| KARAKTER | chibi ala HM: kepala bola besar bertekstur wajah (`teksturWajah`, kanvas 192x96 halus, ekspresi buka/kedip/senang/kaget/tidur lewat `s.wajah.set()`), badan segi 8 pendek, kostum per peran (Dev: topi bisbol + overall denim; QA: topi jerami + celemek; Tester: topi koboi + rompi; Document: kerudung + rok) dan per kostum Lead (komandan = walikota: jas merah + topi tinggi; dll.). Alat di tangan kanan `s.al` (cangkul, penyiram, sabit, kapak, palu, pancing, ember, sikat, keranjang, lobak, telur, surat, pena, ikan, ...) dan kiri `s.alKi`. Semua mesh `castShadow`. Rig: `pinggul` (tinggi, kaki) > `pinggang` (y 0.25: badan, kerah, leher+kepala, bahu, pakaian atas; dipindah otomatis dari bagian pinggul dengan y >= 0.2) sehingga membungkuk/memutar lewat `s.pinggang` tanpa memiringkan kaki. Tampilan: `MeshToonMaterial` 3 tingkat (`GRAD_TOON`, cache `MATK_C`) + garis tepi gelap `MAT_GARIS` (sisi belakang yang digembungkan 0.021 di vertex shader; `pasangGaris` menggabung semua mesh anak satu objek induk = tulang / grup alat jadi SATU mesh garis). `gabungAnak`: bagian toon berwarna polos (`MATK_POLOS`) dalam satu tulang digabung jadi satu mesh berwarna verteks dengan material bersama `MATK_VC` (sekitar 27 draw call per agen, dulu 52), mata anime (iris bergradasi, dua kilau, bulu mata, alis tebal, rona), rambut tanpa topi bervariasi (`gaya` dari hash: jabrik / belah samping + ahoge / kuncir), poni turun ke bawah topi (`bawahTopi`, `bertopi`), kancing, saku overall, sol sepatu. Chat Master di /kebun memakai kostum `petani` (orisinal, terinspirasi petani HM BTN tapi bukan salinan): topi biru + lidah oranye diputar ke belakang-kiri + lis oranye depan + lambang tunas daun, rambut cokelat mencuat, kaus oranye-merah dengan lipatan lengan, syal kuning, celana kodok biru (`celana`), sepatu cokelat; `kostumSesi('Chat Master')` = 'petani' (lama: komandan). |
| ANIMASI | `pose()` dengan pose kebun: cangkul/kapak (angkat pelan, hantam cepat + debu), tanam (jongkok menabur), siram (gembor miring + tetes air), panen (bungkuk, angkat ke atas kepala, senang), sabit, perah, sikat/sikatKuda, pakan, ambilTelur, tebarPakan, tulis, mancing (lempar, tunggu, gigit, tarik, dapat ikan diangkat; tali `taliPancing`), santai, catatDuduk/bacaDuduk/tidurDuduk (teras), tidur (ayunan = rebah, tanah = duduk terkantuk), angkat (membawa hasil di atas kepala sambil jalan), lapor (melempar hasil ke kotak kirim), teropong, perintah, tunggu. `animLead` per `faseLead`. Lemparan surat: `poseAksi` (angkat dengan dua tangan lalu lempar ke depan). Sesudah `switch`: menguap sesekali (tunggu/diam/memancing), `lirik` kepala acak, napas di pinggang, lalu perhalusan eksponensial sendi badan atas (`o.sendi`, k 15/dtk; leher 7/dtk = kepala sedikit tertinggal) dan tinggi pinggul, lalu IK kaki dua tulang `ikKaki` (paha 0.38, kering+sepatu 0.547) ke titik telapak `o.kaki = [zKanan, zKiri]` (bawaan menapak; `null` untuk jalan/duduk/rebah). Tempo per agen `o.laju` (hash). Cangkul/kapak: tiap siklus ke-6 jeda menyeka keringat. Memancing: elevasi joran dunia `o.joran` dikompensasi rantai pinggang+bahu+siku (dulu ujung joran ke belakang bahu), tali dipasang sesudahnya. |
| HEWAN & WARGA | `HEWAN`: `buatSapi`, `buatDomba`, `buatKuda` (pelana merah), `buatAyam`, `buatAnakAyam`, `buatAnjing` (mengikuti agen terpilih). `taruhHewan(h, jenis, kandang(rect tile), pos, pintu)`: berkeliaran di kandangnya, makan/mematuk, malam masuk kandang lewat `pintu`, pagi keluar. Hati (`hati()`) di atas hewan saat agen di dekatnya menyikat/memerah. Kupu-kupu. `OJAN` (Pak Ojan si pengangkut, NPC orisinal, topi caping + rompi oranye) jam 17 (buatKarakter 'Warga','ojan'). |
| KONTROL / LOOP / TAMPILAN | geser (drag/WASD), zoom roda, klik agen = `pilih` (kamera mengikuti), tanpa rotasi. `terapkanKualitas`: `kualitas` 'hd' / 'ps1' (`localStorage.kebunGaya`). `tulisTombolWaktu` juga mengisi HUD `#hud` (ikon musim SVG `IKON_MUSIM`, "15 Kam", "PM 12:30"). Tombol Musim (`localStorage.kebunMusim`). |
| PETA MINI | dasar = `kTanah` diperkecil + kotak bangunan; diputar `kam.az` (atas peta = atas layar), klik dikonversi balik. |
| UI (CSS) | blok `TEMA UI ala Harvest Moon` lalu blok `UI PACK` di akhir `<style>` (meniru UI pack HM BTN, dibuat ulang tanpa potongan gambar): panel krem-tan bergradasi (`--ui-a`/`--ui-b`), tepi `--ui-tepi` + garis luar `--ui-luar` + garis terang dalam, judul di pita `--ui-pita` dengan panah merah, pilihan biru muda `--ui-pilih` + sarung tangan menunjuk (`--sarung`, `.item.kartu.pilih::before`), slot `--ui-slot`, scrollbar tan. Font game `--px` = Pixelify Sans untuk judul, HUD, tombol, label, papan; isi teks panjang tetap Nunito. Kursor sarung tangan (`--kursor`, kecuali kolom ketik). |
| UI PACK (JS) | (paling akhir) `IKON_UI` = ikon chibi SVG buatan sendiri (surat, rumah, gelembung, benih, jam, bunga, lonceng, palet, tomat, tanya, seru, cangkul); `HOTBAR` memasang ikon ke tombol bar bawah lewat `::before` (jadi `textContent` tombol yang diubah kode lain tidak menghapusnya), tombol jadi slot berikon + label. `tulisHUD` (dipanggil `tulisTombolWaktu` setelah `UI_SIAP`, juga tiap 1,5 dtk): kotak langit + ikon musim, "Semi 15 Kam", "AM 7:01", baris jumlah agen kerja/tunggu. `notif(ikon, judul, teks)`: kartu notifikasi atas tengah (maks 3, hilang 4,2 dtk) dari `cekNotif` (agen baru jalan = benih, selesai = tomat, menunggu = tanya) dan `#bMaster.baru` (surat). `cekPapan`: papan kayu nama lokasi (`NAMA_AREA`, area terdekat `kam.target`) muncul saat kamera pindah area lalu memudar. `UI_SIAP` sengaja `var`, karena dibaca sebelum blok ini dijalankan. |

Hash URL: `/kebun#kam=x,z[,zoom]&waktu=...&musim=semi|panas|gugur|dingin`.

### `kantor.html` (Kantor Agen, 2D isometrik)

Dirakit oleh skrip perakit di luar repo (pola sama dengan kebun): bagian **KONFIG, QUEST QA, CHAT MASTER, PERLU JAWABAN, PEMAKAIAN PLAN, PARTIKEL, AGEN DI DUNIA, DATA, UI, STATIC BATCHING, TOOLTIP** diambil dari `desa.html` lalu ditambal. Mesin render, karakter toon, dan kontrol diambil dari kebun; tema UI kantor sendiri (lihat **Tema UI kantor** di bawah). Modul dunia diganti modul kantor. Kalau mengubah panel atau chat di `desa.html`, rakit ulang kantor juga.

| Bagian | Isi |
|---|---|
| RENDERER, SCENE, KAMERA | `OrthographicCamera`, `AZ_KAM` = pi/4, `kam.el` = atan(1/sqrt2) (isometrik sejati), `VIEW` = 22, zoom 0.32-2.2, `BATAS_KAM` diatur `bangunKantor` |
| DUNIA: KANTOR AGEN | Denah: koridor z 0..`KOR` (4,5), baris utara z -DN..0 (Ruang CEO, ruang tim, Ruang Rapat, Perpustakaan), baris selatan z KOR..KOR+DS (Lobi, Pantri, Ruang QA, Open Space, Lounge). Kantor = satu lantai tinggi di gedung pencakar langit: dinding luar utara dan barat = kaca penuh (`dindingKaca(x0, z0, x1, z1, H, padat)`: kaca di `KACA_DINDING` digabung satu mesh `MAT_KACA_DINDING`, kusen tegak tiap ~1,8, garis lantai 2, `padat` = rentang batu, dipakai inti lift), tepi timur, depan, dan teras = `pagarKaca`, sekat dalam tetap `sekat` setinggi pinggang dengan celah pintu. Keluar-masuk gedung lewat lift di dinding barat lobi (`liftLobi`, `KANTOR.lift`, `TITIK.gerbang` = depan lift; pintu depan lobi sudah tidak ada). `blokirLuar()` menandai semua sel grid di luar tapak gedung (dan teras) sebagai keras, karena itu udara. Perabot: `meja`, `kursiKantor`, `laptop` (engsel: layar ke pemilik, punggung + logo emisif ke kamera, kecerahan = status pemilik), `rakBuku` (terbuka), `mesinKopi`, `tanaman`, `stickyNote`, `jendela` (warna kaca ikut siang/malam), jam dinding CEO. `mejaKerja` = satu slot `{pos, yaw: 0, meja: true, layar, ruang}` di `KANTOR.meja`. Grid jalan `GRID` 0,5 unit (titik awal sejajar kelipatan 0,5) + `blokir()` (keras = 1: dinding, meja, rak, sofa) dan `blokirLunak()` (lunak = 2: semua `kursiKantor`, dihindari tapi boleh jadi tujuan); `cariJalur()` = A* 8 arah + string-pull (dipakai `rute()`). Lihat **Jalur tanpa tabrakan** di bawah. Perabot digabung `gabungGrupKantor` (MAT_POLOS -> warna verteks) + garis tepi `pasangGaris`. |
| Tata ruang | `rencanaDari(xs)`: CEO = Lead `master === 'aktif'`; tim = Lead yang punya fork (Lead lain dengan `induk` = sessionId-nya) atau subagen (`induk` sama), dirantai ke akar yang masih hidup (bukan CEO); sisanya `solo` (Open Space). `kapasitas(n)` 2/4/6/8 lalu kelipatan 5. `aturKantor()` (dari `hitungKerumunan` di awal `sinkron`) membangun ulang gedung **hanya** kalau tanda (`KANTOR.sig`: CEO, tim + kapasitas, kapasitas open space, jumlah papan Quest) berubah, lalu memetakan kursi per id (`KANTOR.kursiId`). Agen yang kursinya berganti dilepas (`slot = null`, `faseLead = null`) sehingga `tempatkan()` mengirimnya ke kursi baru. `areaLead()` selalu `'Meja'`; slot `'Lain'` = kursi pantri (`KURSI`). |
| Lapor CEO | `laporKeCEO(o)`: pegawai yang sedang duduk berjalan ke `TITIK.papan` (depan meja CEO), `animPaksa = 'laporCEO'` 2,8 dtk menghadap CEO, lalu kembali. Dipanggil dari event chat `masuk` (kalau gagal, surat dilempar). Subagen selesai: `tempatkan` -> lapor -> pantri -> pulang lewat `TITIK.gerbang` (luar pintu lobi). |
| ANIMASI | pose duduk kantor: `ketik` (sesekali meregang dan menyeruput kopi), `bacaMeja` (map), `telepon` (HP), `tidurMeja`, `tungguMeja`, `kopi` (pantri), `lapor`/`laporCEO`, `pel`. `animLead` dan `animDari` versi kantor: diam -> tidurMeja, SendMessage/Agent -> telepon, Read/Grep/... -> bacaMeja, lainnya ketik. Slot cadangan tanpa kursi (`slot.lebih`) = berdiri. |
| NPC KANTOR | `NPC[]` (bukan `AGEN`): `buatNPC(tipe)` dengan `buatKarakter('Warga', id, tipe)`. `rencanaNPC` (saat menganggur, dari `HIDUP`) memanggil `rutinResepsionis` (ketik/telepon/baca, sesekali ambil kopi atau siram tanaman lobi, `sapaDuduk` saat `panggilResepsionis`), `rutinSatpam` (`jaga`, patroli 2-4 titik `o.patroli`, `tulis`, `hp`), `rutinOB` (pel 2-3 titik `o.antre`, `siram` di `KANTOR.tanaman`, `lap` di `KANTOR.mejaUmum`), `rutinBarista` (`seduh` lalu antar kopi dengan `o.bawa = 'kopi'`, lap meja pantri, `ngobrol` dengan pegawai di pantri), `rutinTamu` (3 rupa bergantian `o.rupa`; lapor ke resepsionis, duduk di sofa lobi `T.sofa` lewat `luncurKe`, pulang), `rutinKurir` (paket `s.al.kardus`, `o.bawa = 'paket'`). Tamu/kurir disembunyikan di antara kunjungan (`sembunyikan`/`munculNPC`, timer `o.sembunyi`). Pose baru di `k_anim.js`: `lap`, `seduh`, `jaga`, `hp`, `sapa`, `ngobrol`, `sapaDuduk`. Titik `KANTOR.titikNPC`: `resepsionis`, `satpam`, `kopi` (depan konter, bukan di dalamnya), `sofa`, `depanResepsionis`, `tanamanLobi`. |
| GEDUNG PENCAKAR LANGIT | `k_gedung.js` (sesudah dunia kantor). `bangunGedung({lebar, zUtara, zDepan, teras})` dipanggil di akhir `bangunKantor`, grup sendiri `GEDUNG.grup` (`userData.dinamis`). Badan menara (`TINGGI_MENARA` 168) di bawah lantai, slab tepi lantai, dan ~80 menara kota = SATU mesh `GEDUNG.mat` (tekstur fasad kaca `TEX.fasad` 4 panel x 4 tingkat per ulangan `ULANG_X` 8 x `ULANG_Y` 16,8; `TEX.fasadNyala` = jendela menyala acak, `emissiveIntensity` = `SUASANA.lampu`; warna lewat warna verteks; atap/slab memakai titik UV spandrel polos lewat `balokFasad(..., polos)`). Kabut = 5 bidang datar (-175 padat, -120, -80, -48, -22 transparan; `renderOrder` naik dari dalam), awan = 70 sprite `TEX.awan` di y -28..-40 melayang ke timur. `warnaGedung(langit)` (dari `atmosfer`) mewarnai kabut dan awan; latar scene = warna langit. Aturan aman: semua kabut/awan dan menara di sisi kamera berada di bawah y = 0, jadi tidak pernah menutupi kantor (sinar pandang isometrik selalu turun); menara yang lebih tinggi dari lantai kantor hanya di belakang (utara/barat) dan jauh. Pintu lift (`KANTOR.lift`) membuka kalau ada orang dalam 2 unit. |
| RENDER MULUS | `k_mulus.js` (sesudah GEDUNG). Gaya bawaan `kualitas = 'mulus'` (`LAYAR_PILIH` mulus/hd/ps1; `kantorGayaMulus` = penanda migrasi sekali dari 'hd'). `aturMulus(on)`: `siapkanKomposer()` (EffectComposer MSAA HalfFloat: RenderPass -> GTAOPass radius 2 unit, ortografis: define `PERSPECTIVE_CAMERA` = 0 manual -> OutputPass), `scene.environment` = PMREM `RoomEnvironment`, ACES (exposure 0,95), bayangan VSM (radius 7). Material Lambert/Toon diganti salinan `MeshStandardMaterial` lewat `keMulus` (cache `MULUS.peta`, salinan menyimpan `userData.asli`); material ASLI tetap yang diubah kode lain, `sinkronMulus()` menyalin warna/emisi/opasitas/peta tiap frame; `sapuMulus()` tiap 0,6 dtk menangkap mesh baru dan menyembunyikan garis tepi (`userData.garis`). Override per material `userData.mulus = {roughness, metalness, env}` (lantai kayu 0,34, ubin 0,32, karpet 0,92; kaca menara 0,2/0,35). `cahayaMulus()` (akhir `atmosfer`) mengurangi hemisphere & ambient (malam lebih sedikit). Kaca/kabut/awan (transparan) disembunyikan dari peta normal AO lewat `ao.overrideVisibility`. `renderPS1()` memakai komposer saat `MULUS.aktif`. Jebakan: slab tepi lantai di `k_gedung.js` harus berpuncak di bawah y 0,01 (lantai), kalau tidak lantai dasar tertutup abu-abu. |
| LAMPU KANTOR | `lampuPlafon` (k_atmosfer.js) = DirectionalLight lurus ke bawah tanpa bayangan, intensitas `SUASANA.malam*1.05` (+0,75 hujan, +0,35 salju di `cuacaCahaya`); hemisphere/ambient diberi batas bawah naik di malam hari. Tujuannya ruangan tetap terang saat matahari hilang, sementara langit/kota di luar gelap. Tint malam PS1 diperlunak (lerp 0,65 ke putih). Jangan menurunkan ini tanpa cek malam di ketiga gaya (user pernah protes semua ruangan gelap). |
| CUACA & GEDUNG | `k_cuaca.js` (sesudah RENDER MULUS). `CUACA.jenis` (cerah/hujan/panas/salju/gugur, `kantorCuaca`, hash `cuaca=`), `CUACA.f` = faktor halus 0..1 per jenis. `terapkanCuaca(j)` juga `terapkanMusim(MUSIM_CUACA[j])` dan `suaraCuaca(j)`. Partikel (`CUACA.p`): hujan `LineSegments` 3000, salju/gugur/panas `InstancedMesh` papan menghadap kamera (matriks per frame); wilayah = kotak di sekitar `kam.target` (`wilayahPartikel`), tidak lahir di dalam tapak gedung (`GEDUNG.tapak`, `diDalamGedung`), dan disembunyikan bila `menutupiGedung(x, y, z)` (titik lantai yang tertutup = (x, z) digeser y/tan(el) menjauhi kamera; tidak berlaku di POV). `cuacaCahaya()` dipanggil di akhir `atmosfer` (matahari, hemisphere, latar, kabut, awan, kilat `CUACA.kilat`, rumput taman `KANTOR.matRumputTeras`: warna gugur, emisi salju). `LAPIS_CUACA` = 4 div CSS di `#dunia` (di atas kanvas, di bawah label) dengan opacity = faktor cuaca. `aturGedung(on)` (`GEDUNG.tampil`, `kantorGedung`, hash `gedung=off`) menyembunyikan `GEDUNG.grup` dan mengembalikan latar pastel (`atmosfer`). |
| SUARA KANTOR | `k_suara.js`. `AUDIO.mode` mati/musik/alam (`kantorSuara`; dinyalakan lagi pada pointerdown/keydown pertama, kecuali klik di #bSuara). `siapkanAudio(ctxUji)` membangun master -> kompresor, `busMusik`, `busAlam`, gema konvolusi, buffer derau, lapisan alam (`bangunAlam`: angin, hujan, gemuruh, tonggeret ber-AM, daun). Musik: `LAGU[jenis]` (bpm, akar MIDI, tangga nada, akor per birama, instrumen mel/iring/bass/perk, rapat, ayun, vol), `jadwalMusik` tiap 60 ms (lookahead 0,3 dtk; tab tersembunyi 1,6 dtk), `mainkanLangkah` per 1/16, motif 2 birama + variasi (baru tiap 4 birama), `suaraNada` (kalimba, marimba, rhodes, kotak, gitar, ukulele, pad/senar, bulat, petik), `perkusi`. `gantiLagu` = silang-pudar. `guntur(tunda)` dipanggil kilat. Uji level tanpa speaker: `OfflineAudioContext` lewat `siapkanAudio(off)` + `mainkanLangkah` manual, ukur RMS (musik ~0,03-0,04, alam 0,01-0,05). |
| PETA MINI | denah persegi gaya blueprint dari `KANTOR.ruang` (warna per `jenis`), tangga dari `ZONA` (garis anak tangga), tepi lantai 2 putus-putus; pusat dan jari-jari mengikuti ukuran gedung; titik pegawai + NPC + slime; dibangun ulang tiap tata ruang berubah. |

**Bertingkat.** `HU` = 2 (tinggi lantai 2), `GAL` = 4,2 (balkon z -GAL..0; lorong di belakang lubang tangga sekitar 2 unit, muat badan chibi), `TAMAN` = 5,5, `LEBAR_LORONG` = 3,2. Jarak antar meja kerja `JARAK_KOL` = 3,9 dan `JARAK_BARIS` = 3,8 (celah sekitar 2 unit; `lebarTim`, `lebarOpen`, `DN`, `DS` ikut).

**Jalur tanpa tabrakan** (badan chibi sekitar ±0,6 unit, jadi pusat badan perlu 2 sel dari perabot):

- `hitungJarak()` = medan jarak (BFS 8 arah, maks 6) dari sel keras/lunak; `jarakSel(i, j)` menghitung ulang bila `GRID.kotor` (diset `blokirSel`). 0 = halangan, 1 = menempel, 2 = aman.
- A* menambah biaya masuk sel menurut `BIAYA_DEKAT` = [12, 6, 0,8, 0,15] (kursi, menempel, 2, 3 sel): jalur memilih tengah lorong, menempel hanya di tempat yang memang sempit (pintu, tangga A selebar 1 sel).
- `garisBebas` (string-pull) hanya memotong lewat sel dengan jarak >= min(3, jarak ujung + jarak sel ke ujung itu): dekat pintu boleh sempit, menjauh dari pintu syaratnya naik lagi. Jangan dilonggarkan, karena dulu syarat diambil dari ujung tersempit untuk seluruh garis, sehingga jalur menyerempet pot/rel tangga.
- Titik berdiri: `titikLapang(p, minD)` (BFS lewat lantai ke sel lapang terdekat), `titikDekat(pusat, pilih, rMin, rMaks, minD, kecuali)` (sekitar meja/tanaman/orang, terjangkau lewat lantai dari dekat pusat, tidak menimpa orang lain), `titikAcakLantai(jenis, minD)`. Dipakai NPC, `datangiSesi`, antar kopi, lapor CEO/subagen, tempat cadangan pantri.
- `jagaJarak(o, dt, arah)` (dipanggil `langkah` saat berjalan): didorong menjauh dari orang dalam 1,25 unit, menyamping ke kanan bila ada orang di depan, menahan langkah di belakang pejalan searah; hanya ke sel lapang.
- Pose duduk (`POSE_DUDUK` di `k_anim.js`: ketik, bacaMeja, telepon, tidurMeja, tungguMeja, kopi, sapaDuduk, santai, catatDuduk, bacaDuduk, tidurDuduk) hanya tampil kalau `diTempatDuduk(pos)` (kursi pantri non-cadangan, slot `KANTOR.meja`, kursi resepsionis, sofa tamu); di tempat lain diganti berdiri. Jebakan: setiap `bangunKantor` membuat objek slot meja baru, jadi `aturKantor` melepas slot semua pegawai sampai `tempatkan` berikutnya; tanpa pengaman, pegawai yang sedang jalan-jalan duduk mengetik di lantai. `santaiTik` juga mengembalikan pegawai yang diam jauh dari mejanya tanpa sedang santai.
- `rutekanUlang()` dipanggil `aturKantor` sesudah `bangunKantor`: jalur yang sedang ditempuh dihitung ulang (denah bisa bergeser saat data Quest/sesi berubah), yang terlanjur berdiri di sel keras digeser ke lantai lapang (kecuali di tempat duduk sah), dan kursi pantri yang dibuat ulang dipasangkan lagi ke pegawai yang memakainya.
- Perabot yang dulu tanpa blokir kini diblokir: flipchart rapat, papan arah taman, lampu taman, daun pintu kaca CEO (POV). Meja bundar pantri diblokir ±0,5 (kursi diagonal tidak ikut tertutup).
- Uji (build `--uji`): hook berisi `GRID`, `jarakSel`, `selDari`, `titikDekat`, `titikLapang`, `aturKantor`, `rutekanUlang`. Cara uji: ratusan pasangan titik acak lewat `cariJalur`, sampel tiap 0,05 unit tidak boleh masuk sel keras; lalu simulasi frame dipercepat (HIDUP + langkah/pose agen) sambil menghitung frame di sel keras.

- **Peta tinggi:** `tinggi(x,z)` mencari di zona `ZONA.tangga` (miring berundak: naik cepat di awal tiap anak tangga, lalu datar), lalu `ZONA.bordes`; di luar itu `z < 0` = HU, sisanya 0. Dipakai `langkah()` untuk posisi y pegawai. A* tetap 2D: tepi lantai 2 dan sisi tangga diblokir, kecuali celah tangga (`LUBANG`).
- **Sub-grup lantai atas:** `diLantai(dy, dz, fn)` membangun ke sub-grup yang digeser. `OFS` ikut menggeser `blokir`, slot `mejaKerja`, kursi CEO, `TITIK.papan`, dan `AREA.CEO`. Ruang lantai 2 tetap dibangun dengan koordinat lama (z -DN..0) di sub-grup (0, HU, -GAL).
- **Tangga:** `anakTangga()` membuat tangga padat dan mencatat zonanya. Tangga A naik ke barat di x 4,5..6,5, lalu bordes x 3..4,5, lalu belok ke utara di x 3..4,5, z -2..0. Tangga B selebar 2,4 di depan Open Space, z 2..-2.
- **Pagar kaca:** `pagarKaca()` mengumpulkan geometri kaca di `KACA`, lalu menggabungkannya jadi satu mesh transparan. Pegangan miring dibuat `rel()`.
- **Dekor:** `dekorTepiMezanin()` mengisi muka depan mezanin (panel kayu, poster, pot panjang, papan pengumuman). `terasTaman()` membangun teras di ujung Lorong Taman.
- **Kamera:** mengikuti `kam.target.y`, jadi fokus pada pegawai di lantai 2 tetap tepat.

**Tema UI kantor.** `k_tema_kantor.css` menimpa tema perkamen desa; bukan UI pack kebun, tanpa Pixelify. Pasangannya `k_ui_kantor.js`:

- `IKON_UI`: ikon alat kantor (amplop, gedung, balon, layar, jam, kalender, speaker, monitor, laptop, map centang, tanya, tas) untuk dock lewat `::before` (`HOTBAR`), dan logo gedung `--ikon-gedung` di bilah judul.
- `tulisHUD`: kalender meja + jam digital + jumlah pegawai kerja/menunggu.
- `notif`: kartu ala email di kanan atas, warna per jenis (`WARNA_NOTIF`).
- `cekPapan`: pelat pintu logam berisi nama area: Tangga, Koridor Lantai 1, Balkon Lantai 2, atau nama ruang.
- `rapikanLabel`: label anti-tumpuk.

**Label & kabar kantor** (`k_kabar.js` + `k_label_kantor.js`, yang menggantikan `tulisLabel` desa saat dirakit):

- `judulTampil`: CEO / Lead / Fork / peran subagen.
- `ringkasTugas`: fork dan subagen memakai judul tanpa awalan peran; sesi utama memakai prompt terakhir kecuali balasan singkat (`BALASAN`), dengan cadangan "proyek <judul>".
- `statusTampil`: kerja / tunggu / serah (fork menunggu) / tanya / diam.
- `kalimatGelembung`: satu kalimat ringkas.
- `cekTanya` (tiap 2 dtk): `PERLU.item` (Lead bukan fork) + `MCHAT.tanyaAktif` (CEO) menjadi `TANYA.per`, lalu lencana `.seru` + `notif(..., penting)`.
- `cekKabar` (tiap 2,5 dtk): sesi yang `tool_akhir`-nya SendMessage diambil riwayatnya sekali; item `kirim` baru (kurang dari 90 dtk) memicu `datangiSesi(o, cariLead(ke))`. Kalau tujuannya Master, yang dipanggil `laporKeCEO`.
- `sedangLapor`: penanda perjalanan kedaluwarsa setelah 45 dtk, dan dilepas `aturKantor` saat kursi berganti.

- `santaiTik` (tiap 0,7 dtk): sesi Lead `menunggu` (bukan CEO) diberi `o.santai` lalu `jalanSantai` memilih tujuan (`AREA_SANTAI`, `titikAcakLantai`, `SANTAI.tujuan` supaya tersebar) atau kursi pantri kosong (`kursi.pakai = 'santai:<id>'`). Saat status bukan menunggu lagi, ia kembali ke `o.slot.pos`. `pose` memakai 'diam' selama jauh dari meja. Layar laptop hanya menyala kalau pemiliknya benar-benar di kursinya.

Ambang `.jauh` kantor = zoom 0,5.

**Chat Master kantor** (`k_chat_kantor.js` + `k_sesi_kantor.js`):

- DOM panel disusun ulang menjadi `.mbadan` = `.mkiri` (`#mSesi`) + `.mkanan` (`#mTab`, `#mLog`, `.mkomposer`). Id dan event tetap.
- `gambarSesi` versi kantor: daftar vertikal "Kirim ke" (tombol CEO = `.batal`), Kilat, "Fork terpilih" (kalau tujuan sekarang fork), "Lead (n)", lalu "Sesi tidur". Fork disaring dengan `peranTampil` (field `induk`).
- `tombolKirimKe(a)` di panel detail Lead/Fork yang hidup membuka chat dengan tujuan sesi itu.
- CSS: `#master` minimal `min(880px, 100vw - 24px)` (lihat jendela Teams di bawah); chip saran membungkus.

**Label Fork (semua halaman):** `peranTampil(a)` = 'Fork' bila `peran === 'Lead' && induk && !master`. Fungsi ini dipakai di label dunia, tooltip, kartu daftar, dan panel detail ("fork dari <induk>" lewat `namaInduk`). Dashboard memakai `pt(a)` untuk lencana dan chip filter. Ikon `IKON.Fork` dan kelas `.p-Fork`. Peran internal TETAP 'Lead' (`STASIUN`, `areaLead`, `animLead`, Bangunin, ruang tim).

**POV CEO** (`/kantor?pov=ceo`; `MODE_POV` di `k_inti.js`):

- `camera` = `PerspectiveCamera` (fov 68).
- `aturKameraPOV()`: mata = kursi CEO + (0; 1,78; 0,06), arah dari `POV.yaw`/`POV.pitch`. `kam.target` ditaruh 9 unit di depan, untuk bayangan dan papan lokasi.
- `geser` = menengok (yaw ±2,3, pitch −0,85..0,4); roda = `POV.fov` (32-78); WASD mati.
- Peta mini: kerucut pandang; klik peta = menengok ke titik itu.
- `bangunKantor` hanya di POV: `dindingKacaCEO` (kaca tinggi + kusen + daun pintu terbuka), laptop CEO di sisi kanan meja, `TITIK.papan` lebih jauh (z0 + 7,2).
- `k_kabar.js`: karakter CEO disembunyikan ("kita"); label pegawai lebih dari 30 unit dan label ruang lebih dari 24 unit disembunyikan.
- Isometrik tidak berubah (semua cabang dijaga `MODE_POV`).
- Monitor CEO (`monitorBesar`, iso & POV) menggantikan laptop CEO, miring menghadap kursi. Layarnya `emissiveMap` = `TEX_MONITOR` (`KANVAS_MONITOR` 640x360), digambar ulang `gambarMonitorCEO` di `k_kabar.js` tiap 2 dtk. Slot CEO `layar: null`, jadi tidak ikut redup per status.
- Proporsi: karakter berdiri setinggi sekitar 3,4 unit, jadi `TINGGI_DINDING` = 5,2; jendela 1,75-4,05; label ruang y 4,6; dinding kaca POV setinggi 4,7 dengan pintu 4,0.
- **Fokus layar** (`aturFokus(on)` di `k_chat_kantor.js`; masuk lewat F, klik monitor (raycast ke `KANTOR.monitorCEO`), atau tombol `#bLayar`; keluar lewat Esc atau `#bKembaliKursi`):
  - `POV.fokus` + `POV.t` (0..1, smoothstep) di `aturKameraPOV` memadukan kamera kursi dengan kamera di depan `KANTOR.layarCEO`: pusat layar + normal × jarak, layar mengisi sekitar 72% lebar, fov `POV.fovFokus` 50. Seret dan menengok mati selama fokus.
  - `body.fokusLayar` meredupkan panel lain (opacity 0, bukan display none). Monitor menggambar desktop Windows (`gambarDesktop`: wallpaper + taskbar).
  - Chat Master dibuka dan ditempel (`.dok`) ke layar: 4 sudut plane layar (±0,93; ±0,52) diproyeksikan tiap frame (HIDUP), lalu `inset/width/height` diisi, dengan taskbar dicadangkan 7,5% bawah. `lepasDok` memulihkan `style.cssText` asli.
- **Jendela Chat Master ala Windows/Teams** (`k_teams.css` + blok jendela di `k_chat_kantor.js`, di iso maupun POV): bilah judul Win11 (tombol ─ = tutup ke dock, □ = `.maks`, ✕), rel kiri `.mrel` (Aktivitas dengan lencana, Chat, Riwayat, Daftar = toggle `.tanpaDaftar`), daftar chat beravatar `.mav2` + titik status, kepala percakapan `.mhead` (disegarkan 800 ms), gelembung dan komposer ala Teams. Ikon disuntikkan sebagai CSS var `--ikon-teams` / `--ikon-kirim`. `#master` minimal `min(880px, 100vw - 24px)`.
- `gambarSesi` kantor juga membuang nama proses pembantu (`ringkas-` / `saran-` / `kurir-` / `ping-`) sebagai cadangan selain penandaan `kurir` di server.

Jebakan khusus kantor: label CSS2D jangan disembunyikan lewat `element.style.display` (`CSS2DRenderer` menimpanya tiap frame; pakai `obj.visible`). `bangunQuest` dipanggil ulang dari `bangunKantor` supaya papan mengikuti Ruang QA yang baru.

Hash URL: `/kantor#kam=x,z[,zoom]&waktu=...`.

`index.html` adalah dashboard tabel biasa. Ia memakai `/api/agen` lengkap, dan riwayat tugas Lead ditampilkan di `<details>`.

---

## 5. Resep mengubah

- **Peran baru:**
  - `.py`: `PERAN`, `ALIAS`, `TEBAK`.
  - `desa.html`: `WARNA`, area di `AREA` / `RADIUS` (sebelum alam disebar), pembangun area + `PROP_*`, `STASIUN.<Peran>`, kostum di `buatKarakter`, animasi di `animDari`, kelas `.p-<Peran>` di CSS.
  - `index.html`: `PERAN` dan `.p-<Peran>`.
- **Animasi baru:** pemetaan tool ke nama di `animDari` (dan `animLead` untuk Lead), pose di `switch` dalam `pose()`, teks di `AKTIVITAS`. Pose direset tiap frame di awal `pose()`.
- **Dekorasi atau gimmick dunia:** bangun dengan helper yang ada, lalu daftarkan animasinya ke `HIDUP`. Jaga jumlah `PointLight`; dekorasi kecil cukup memakai `emisif()` (bloom membuatnya tampak bersinar).
- **Area atau set props baru:**
  1. Tambahkan pusat dan jari-jari di `AREA` / `RADIUS`, sebelum alam disebar, supaya `bebas()` menjauhkan pohon, rumput, dan batu.
  2. Bangun lantainya dengan `alas(cx, cz, r, warna, seg, y, off, TEX.batu | TEX.pasir | TEX.kayu | TEX.tanah)`. Tekstur dikalikan dengan warna, jadi pilih warna terang.
  3. Hubungkan dengan `jalan(x1, z1, x2, z2, lebar)`. Semua `jalan()` harus dipanggil **sebelum** `bangunTanah()`.
  4. Props statis cukup dibuat dengan `kotak` / `silinder` / `bola`; `gabungStatis()` menggabungkannya otomatis. Benda yang **digerakkan di luar `HIDUP`** wajib diberi `userData.dinamis = true` (lihat jebakan 11).
  5. Beri label lantai dengan `labelDunia(nama, x, 0.3, z)` dan warna di `warnaArea` dalam `bangunPetaDasar()` (peta mini).
- **Partikel baru:** buat grup dengan `grupPartikel()`, lalu di fungsi `HIDUP`-nya tulis `if (!G.visible) return;` di awal. Mode Hemat menyembunyikan grup itu dan update-nya ikut berhenti.
- **Suasana jam baru:** ubah atau tambah baris di `KUNCI_JAM` (jam 0–24, urut, baris terakhir = salinan jam 0). Benda yang perlu menyala malam membaca `SUASANA.lampu` / `SUASANA.malam`.
- **Format QA baru:** ubah `baca_qa` saja. UI hanya bergantung pada bentuk JSON `api_qa` / `api_qa_tc`.
- **Semua teks UI berbahasa Indonesia**, singkat, tanpa emoji.

---

## 6. Jebakan yang sudah diketahui (jangan dibalikkan)

1. **Satu write HTTP besar (lebih dari ~60 KB) macet sekitar 19 detik** di Windows, pada proses yang dijalankan launcher/preview. `kirim()` sengaja menulis per 16 KB. Jangan digabung jadi satu `write`.
2. **Cek header `Host`** (`HOST_BOLEH`) mencegah DNS rebinding, yaitu situs lain membaca prompt dan laporan agen. Jangan dihapus. Jangan juga mengikat server ke `0.0.0.0`.
3. **Transkrip sesi utama bisa ratusan MB.** Jangan pernah membacanya dari awal; pertahankan pembacaan ekor + inkremental.
4. **Agen berdiri di samping properti** (dilihat dari profil terhadap kamera bawaan). Kalau di belakang, gerakannya tertutup landasan atau boneka.
5. **Label CSS2D:** posisi elemen dipusatkan oleh `CSS2DRenderer`, yang menimpa `transform` elemen. Untuk menggeser label, pakai elemen dalam (`.isi`), bukan elemen luarnya.
6. **Tab tersembunyi:** `requestAnimationFrame` diperlambat browser, sehingga animasi dan perjalanan agen melambat. Ini bukan bug. Screenshot pertama setelah perubahan bisa memperlihatkan frame lama.
7. **Python di dalam template JS:** menulis `'\n'` lewat Python bisa menghasilkan baris baru sungguhan di dalam string JS, dan itu jadi syntax error. Selalu jalankan pengecekan sintaks (bagian 7).
8. **Putaran QA parsial:** status sebuah TC jangan hanya diambil dari putaran terakhir. Pakai `kini`.
9. **Rak buku dan wadah sejenis:** jangan dibuat dari kotak padat, karena isinya ikut tertelan. Buat terbuka: panel belakang, sisi, dan atap.
10. **Data pribadi:** jangan commit `qa.json`, transkrip, atau path pribadi. Repo ini **publik**.
11. **Static batching membekukan mesh.** `gabungStatis()` menganggap mesh diam kalau transform dan geometrinya tidak berubah saat semua `HIDUP` dijalankan beberapa kali. Benda yang digerakkan dari tempat lain (misalnya boneka latihan yang digoyang `pose()`) **harus** diberi `userData.dinamis = true`. Kalau tidak, ia ikut digabung dan berhenti bergerak. `buatStasiun()` sudah menandai properti hasil pembangunnya.
12. **GTAOPass 0.160** salah menulis define kameranya (typo `definesPERSPECTIVE_CAMERA`). Define `PERSPECTIVE_CAMERA = 0` diset manual untuk kamera ortografis. Jangan dihapus, dan near kamera harus tetap lebih dari 0.
13. **Jumlah lampu harus tetap.** Menambah atau menghapus `PointLight` saat jalan memicu kompilasi ulang semua shader, dan layar tersendat. Atur `intensity`-nya saja (contoh: `LAMPU_MALAM`).
14. **Mask tanah dibangun sekali.** `jalan()` atau lukisan air setelah `bangunTanah()` tidak akan tampil, dan `bacaMask()` menyimpan piksel pada panggilan pertama.
15. **Wajah karakter:** mata, alis, dan mulut harus sedikit di **luar** permukaan bola kepala (radius 0.37). Kalau tidak, mereka tenggelam dan wajah tampak polos. `SphereGeometry` parsial untuk rambut belakang memakai `phiStart = π`, `phiLength = π` (setengah belakang); rentang penuh akan menutupi wajah.
16. **Hemat melewati composer.** Efek yang hanya ada di `GRADE` / bloom (tint siang-malam, vinyet) tidak muncul di mode Hemat. Warna dasar siang-malam tetap jalan karena diatur lewat cahaya dan kabut.
17. **Body POST dibaca dulu sebelum menolak.** Di Windows, menutup soket yang masih berisi data tak terbaca mengirim RST, sehingga balasan 403 tidak sampai ke klien (`ConnectionResetError`). `do_POST` membaca body (sampai batas jalurnya: 20 KB, atau 8 MB untuk lampiran; kalau lebih, dibuang sampai 16 MB) sebelum cek Host/Origin/token. Jangan dipindah ke belakang.
18. **Pesan masuk dari sesi lain tidak muncul di stdout `stream-json`.** Yang muncul hanya giliran baru Master (`system/init`, `assistant`, `result`). Isinya diambil `cek_masuk()` dari transkrip Master `<CLAUDE_DIR>/projects/*/<sesi>.jsonl`: baris `type=user`, `isMeta`, `origin.kind == 'peer'` (`origin.name` = pengirim, `origin.body` = isi, `origin.msg_id` untuk dedup). Kalau format ini berubah, event `masuk` berhenti muncul, tapi Master tetap menjawab dengan awalan "[dari <sesi>]".
19. **Token Master baru tiap server menyala.** Halaman `/desa` yang dibuka sebelum restart mengirim token lama dan ditolak 403 ("token salah"). Ini disengaja. Jangan menyimpan token ke disk atau ke repo. Halaman menanganinya sendiri lewat `postToken`: kalau 403 menyebut token, `segarkanToken()` mengambil `/desa` (same-origin, situs lain tidak bisa membacanya) dan mengulang POST sekali. `TOKEN_MASTER` karena itu `let`, dan regex-nya mencari `let TOKEN_MASTER = '...'`. Kalau kiriman tetap gagal, teks dikembalikan ke kotak ketik dan alasannya tampil di `#mGalat` (`galatForm`), tepat di atas kotak ketik.
20. **Pengaman Master jangan dilonggarkan:** tetap `127.0.0.1`, cek `Host` dan `Origin`, `X-Token`, `--strict-mcp-config` tanpa `--mcp-config`, dan daftar `MASTER_LARANG`. Master bisa memerintah sesi lain, jadi alat yang bisa mengubah file atau menjalankan perintah tidak boleh diberikan padanya. Pesannya bukan izin user (lihat `MASTER_SISTEM`).
21. **Input teks di panel menahan tombol kamera.** Handler `keydown` global (WASD, Q/E, M) melewati target `INPUT` / `TEXTAREA` / `SELECT`. Kalau menambah kolom ketik baru, pakai salah satu tag itu.
22. **`ThreadingHTTPServer` di Windows memakai `SO_REUSEADDR`,** jadi bisa "berhasil" bind ke port yang sudah dipakai proses lain, dan request uji malah dijawab proses lain. Pilih port uji yang bebas (cek `netstat`), atau set `ThreadingHTTPServer.allow_reuse_address = False` di skrip uji.

---

## 7. Cara menguji setelah mengubah

```bash
# 1) sintaks JS kedua halaman (ekstrak skrip lalu cek dengan node)
python -c "import re;s=open('desa.html',encoding='utf-8').read();open('cek.mjs','w',encoding='utf-8').write(re.search(r'<script type=\"module\">(.*?)</script>',s,re.S).group(1))" && node --check cek.mjs
python -c "import re;s=open('kebun.html',encoding='utf-8').read();open('cek3.mjs','w',encoding='utf-8').write(re.search(r'<script type=\"module\">(.*?)</script>',s,re.S).group(1))" && node --check cek3.mjs
python -c "import re;s=open('index.html',encoding='utf-8').read();open('cek2.js','w',encoding='utf-8').write(re.findall(r'<script>(.*?)</script>',s,re.S)[-1])" && node --check cek2.js

# 2) server + semua endpoint dalam satu proses (port uji lain, misal 8796)
python - <<'EOF'
import threading, urllib.request, sys; sys.argv=['x']
import agen_dashboard as A
from http.server import ThreadingHTTPServer
s = ThreadingHTTPServer(('127.0.0.1', 8796), A.H); threading.Thread(target=s.serve_forever, daemon=True).start()
for p in ['/', '/desa', '/api/agen?jam=24', '/api/agen?jam=24&ringkas=1', '/catatan', '/api/qa']:
    r = urllib.request.urlopen('http://127.0.0.1:8796' + p, timeout=30); print(p, r.status, len(r.read()))
s.shutdown()
EOF
```

Untuk Chat Master, tambahkan ke skrip di atas (set `A.PORT = 8796` sebelum membuat server, karena cek `Origin` memakai `PORT`):

- `GET /api/master?sejak=0` harus 200;
- `/desa` berisi `A.MASTER_TOKEN` dan tidak lagi berisi `__TOKEN_MASTER__`;
- POST `/api/master/kirim` tanpa token, token salah, `Origin` asing, atau `Host` asing: 403. Body lebih dari 20000 byte: 413. Teks kosong, lebih dari 8000 karakter, atau bukan JSON objek: 400.

Uji sungguhan (memakai kuota Claude, sekitar 0,26 USD per giliran) lewat panel Master:

1. "sesi apa saja yang aktif?": Master menjawab daftar sesi.
2. "tolong tanya sesi X, balas OK": muncul baris kurir ke X, event `masuk` dari X, lalu "[dari X] OK".
3. Matikan dan nyalakan server, lalu kirim lagi: riwayat tetap ada dan Master ingat konteksnya (`--resume`).

3. **Uji di browser:** buka `/desa`, tekan **Demo** (6 agen tiruan, satu di antaranya selesai sekitar 25 detik kemudian), klik agen di daftar dan di peta, buka tab **Quest QA**, klik kertas dan slime, arahkan kursor ke agen (tooltip), klik peta mini, lalu putar tombol **Grafis** (Normal → Ultra → Hemat) dan **Waktu**. Console harus bersih.
   - Hash URL mempercepat uji visual: `/desa#kam=-34,8,1.6` (pusat kamera x, z, zoom, opsional jumlah putaran 90°) dan `&waktu=malam` (`nyata` / `cepat` / `pagi` / `siang` / `senja` / `malam`; `otomatis` lama = `cepat`). Bawaan `nyata` = jam komputer (`jamDesa()`); `localStorage.desaWaktuV = '2'` menandai migrasi sekali yang mengembalikan pilihan lama ke `nyata`.
   - Chromium headless di container cloud memakai GPU software (SwiftShader). Fps di sana tidak mewakili GPU sungguhan (1080p dengan composer kurang dari 3 fps), jadi pakai untuk screenshot dan cek error saja. Kalau screenshot Ultra timeout, naikkan timeout atau pakai viewport lebih kecil.
4. **Uji performa (di mesin asli):** angka fps tampil di pojok kanan bawah peta mini. Target Normal di 1920x1080 sekitar 50 fps atau lebih di PC menengah, dan mode Hemat tetap lancar. Hitung draw call per frame dengan hook `WebGL2RenderingContext.prototype.drawElements` dan sejenisnya. Hasil ukur di container, dengan scene uji yang sama (5 agen asli + Lead + katalog QA 3 grup) dan sebelum Demo:

   | Versi | Normal | Hemat |
   |---|---|---|
   | sebelum upgrade (`383a278`) | ~1430–1470 draw call/frame | ~140 |
   | sesudah | ~690 | ~195 |

   Draw call tidak bergantung resolusi (kamera ortografis dengan aspek yang sama menampilkan area dunia yang sama), jadi boleh diukur di viewport kecil. Di versi baru Hemat sedikit lebih tinggi daripada versi lama karena kontennya bertambah (aula, sungai, ladang, karakter yang lebih detail), tapi tetap tanpa bayangan dan post-processing. Fps sungguhan harus diukur di GPU asli.

   Server sendiri ringan: sekitar 33 MB RAM dan ~3% dari satu inti CPU.

---

## 8. Batasan yang memang ada

- Hanya **lokal**. Sesi cloud (claude.ai/code) tidak terbaca, karena transkripnya ada di container jarak jauh. Perintah background Bash juga tidak ditampilkan.
- Format transkrip adalah format **internal** Claude Code. Kode ini diuji di Claude Code 2.1.295 lewat aplikasi desktop Windows. Kalau field berubah (misalnya nama `SubagentHandback`, `stop_reason`, `isMeta`, atau `custom-title`), sesuaikan `baca_baru` / `baca_sesi`.
- Riwayat tugas Lead hanya mencakup 8 MB terakhir transkrip.
- Pemakaian plan hanya sesegar cache Claude Code. `cachedUsageUtilization` adalah format internal; kalau field-nya berubah (`limits`, `kind`, `percent`, `resets_at`, `spend`), sesuaikan `api_pakai`.
- Chat Master hanya menjangkau sesi yang terlihat oleh `ListAgents` di komputer ini. Nama tujuan `SendMessage` harus sama dengan judul sesi Lead (tanpa beda huruf besar-kecil) agar kurir terbang.
- Proses Master ikut berhenti kalau server mati, termasuk dimatikan paksa (tanpa `atexit`), karena stdin-nya tertutup. Ia menyala lagi saat pesan berikutnya dikirim.
- `jalankan.bat` membuka browser sebelum server siap, jadi muatan pertama kadang perlu di-refresh. Di Windows ia juga butuh perintah `python`; launcher `py` belum ditangani.
