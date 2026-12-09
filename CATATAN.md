# CATATAN — Render Farm GitHub Actions (Remotion / animator-kit)

Repo: https://github.com/CerminRetak/cermin-retak-render (publik, akun CerminRetak)
Proyek aktif: **Flying Dutchman v2** — Remotion, komposisi `Dutchman`,
1350 frame @30fps, 1080x1920, VO `src/videos/dutchman/voice/voice.mp3` (44,47 dtk).

> **Proyek aktif ke-3 (2026-12-09): Kuntilanak Pohon Beringin Bagian 2 "Senter yang Menyala Sendiri"** —
> lanjutan Ep 1 (Ajayy ACC "gas" 2026-12-09 17:32 WIB). Komposisi `KuntilanakEp2`,
> 1380 frame @30fps (46,0 dtk), 1080x1920, VO `src/videos/kuntilanak-ep2/voice/voice.mp3`
> (45,47 dtk, `avocado_v2:vdc_2561`, speed 140). Dunia sama seperti Ep 1 + karakter baru
> Budi (anak Pak Darman, varian rig Darman) + prop sandal. Naskah + VO di
> `~/shorts/kuntilanak-ep2/`; komposisi di `src/videos/kuntilanak-ep2/`; draf
> `~/workspace/animator-kit-project/kuntilanak-ep2-draft.md`; tracker
> `~/workspace/animator-kit-project/PRODUKSI-KUNTILANAK.md`.
> Cara run: sama seperti Ep 1, ganti input `composition=KuntilanakEp2`,
> `total_frames=1380`, `label=kuntilanak-ep2`,
> `voice_file=src/videos/kuntilanak-ep2/voice/voice.mp3`.

> **Proyek aktif ke-2 (2026-12-09): Kuntilanak Pohon Beringin** — konten sampingan
> kartun baru (BUKAN render ulang Dutchman; Ajayy memerintahkan ceritanya dibedakan).
> Komposisi `Kuntilanak`, 1320 frame @30fps (44,0 dtk), 1080x1920,
> VO `src/videos/kuntilanak/voice/voice.mp3` (43,36 dtk, `avocado_v2:vdc_2561`,
> speed 140). Dunia baru: desa malam + pohon beringin raksasa + Pak Darman (ronda,
> senter) + kuntilanak (gaun putih, rambut hitam panjang, mata besar).
> Naskah + VO di `~/shorts/kuntilanak/`; komposisi di `src/videos/kuntilanak/`;
> tracker `~/workspace/animator-kit-project/PRODUKSI-KUNTILANAK.md`.
> Cara run: sama seperti Dutchman, ganti input `composition=Kuntilanak`,
> `total_frames=1320`, `label=kuntilanak-pohon-beringin`,
> `voice_file=src/videos/kuntilanak/voice/voice.mp3`.

> **Perubahan besar 2026-12-09:** farm di-rework dari kit lama (render.mjs +
> frame JPG) ke **Remotion**. Isi repo diganti total: file kit lama (web/,
> render.mjs, phrases.json, script.txt) DIHAPUS dari main — semuanya masih
> ada di histori git + backup lokal `~/workspace/github-render-farm-old-kit-backup/`.
> Workflow lama diganti `.github/workflows/render.yml` (baru, Remotion).
> Perintah ini dari Ajayy langsung (2026-12-09 13:44 WIB): render kartun
> harus kelar hitungan belasan menit, GRATIS, tanpa sewa GPU — setelah
> Dutchman v2 makan ~8 jam render lokal di VM CPU-only.

## 0. Status (2026-12-09)

- Workflow baru SUDAH ditulis + tervalidasi sintaks YAML (parser pyyaml).
  Logika pembagian frame dites: 1350/20 -> 20 chunk kontigu (19x68 + 1x58),
  total pas 1350, tanpa celah/tumpang tindih. Tes kecil 0-49/1 -> 1 chunk.
- Combine SUDAH dites lokal dengan static ffmpeg yang sama seperti di farm:
  concat 3 chunk lokal (150 frame) -> 5,000 dtk, 1080x1920, 30fps, h264 OK;
  loudnorm two-pass terhadap VO asli -> **-15,62 LUFS** (sama persis dengan
  hasil finishing lokal -15,6 LUFS). Parse measured values (regex+JSON) OK.
- Static ffmpeg (johnvansickle 7.0.2) SUDAH dites: download OK (sekali
  terpotong di tengah, `curl --retry 3` sudah ditambahkan ke workflow),
  ada encoder libx264 + filter loudnorm.
- Yang BELUM dites: run workflow ASLI di GitHub. **BLOKIR: belum ada akses
  push ke repo** (gh tidak login, tidak ada credential git di VM). Lihat §5 —
  push + dispatch pertama harus dilakukan dari tangan yang punya akses
  GitHub (browser / `gh auth login` / token via Secure Vault). JANGAN
  minta/taruh password atau token mentah di chat atau di file repo.

## 1. Cara push payload ini ke repo

Payload staging = isi folder ini (`~/workspace/github-render-farm/`), total 1,5 MB:
`package.json`, `package-lock.json`, `tsconfig.json`, `remotion.config.ts`,
`LICENSE`, `.gitignore`, `src/`, `public/`, `.github/workflows/render.yml`,
`README.md`, `CATATAN.md`. TIDAK ada `node_modules/`, `out/`, `.venv/`,
file audio di luar `src/videos/dutchman/voice/`, atau secret apa pun
(sudah di-scan: hanya false positive nama package `js-tokens` di lockfile).

Cara push (pilih satu):
- **A. Via git (paling rapi):** clone repo, salin SEMUA file folder ini ke
  clone (timpa isi lama — file kit lama sudah di-backup, lihat atas),
  `git add -A && git commit -m "Farm Remotion: Dutchman v2" && git push`.
- **B. Via web UI:** seperti dulu — upload file per file / drag folder,
  workflow via Add file > Create new file path `.github/workflows/render.yml`.

## 2. Cara menjalankan workflow

1. Tab **Actions** > workflow **Render kartun (Remotion)** > **Run workflow**.
2. Isi input:
   - `composition`: `Dutchman`
   - `total_frames`: `1350`
   - `chunks`: `20` (jumlah job paralel; maks 20 jalan bareng di akun gratis)
   - `first_frame`: `0`
   - `last_frame`: `-1` (sampai frame terakhir)
   - `label`: `dutchman-v2` (ganti per run, mis. `dutchman-v2-rerun`)
   - `with_audio`: `true` (mux VO + loudnorm di combine)
   - `voice_file`: `src/videos/dutchman/voice/voice.mp3`
3. Klik **Run workflow**. Job `prepare` menghitung pembagian, 20 job `render`
   jalan barengan, lalu job `combine` menggabungkan + mux VO + loudnorm.
4. Hasil di bagian **Artifacts** halaman run:
   - `chunk-dutchman-v2-0` … `chunk-dutchman-v2-19` — MP4 per chunk (50-68 frame).
   - `final-dutchman-v2` — **MP4 FINAL 45 detik, 1080x1920, 30fps,
     h264 + AAC, VO + loudnorm** (target -14 LUFS; hasil ukur ~-15,6 LUFS,
     sama seperti finishing lokal — VO sumber pelan tapi peak panas, limiter
     TP -1.5 menahan gain; masih dalam toleransi normalisasi YouTube).
5. Download `final-...`, tonton + QC seperti biasa (frame sampel per flight,
   dissolve, caption, satu suara narator, tanpa freeze/black).

## 3. Rencana tes (WAJIB sebelum render penuh)

Tes kecil dulu — 1 job, 50 frame:

1. Run workflow dengan input: `composition` = `Dutchman`,
   `total_frames` = `1350`, `chunks` = `1`, `first_frame` = `0`,
   `last_frame` = `49`, `label` = `test50`, `with_audio` = `false`.
2. Harapan: 1 job render selesai (±15-20 menit termasuk setup),
   artifact `chunk-test50-0` berisi MP4 50 frame (1,667 dtk),
   job `combine` menghasilkan `final-test50` (video-only, 1,667 dtk).
3. Download artifact, tonton: kapal + bulan + caption "ini," harus benar,
   tanpa mosaik/seam/frame hitam. Cek durasi 1,667 dtk + 1080x1920.
4. Kalau tes lolos -> jalankan render penuh (§2). Kalau gagal -> lihat log
   job yang merah, perbaiki, ulangi tes. **Jangan tembak full 1350 frame
   sebelum tes kecil lolos.**

## 4. Estimasi waktu (jujur)

- Per-frame di runner GitHub (CPU-only, SwiftShader, sama seperti VM lokal):
  **±10-18 detik/frame** untuk scene Remotion+Three.js ini. Bukan per frame
  yang dipercepat — yang dipercepat adalah total berkat paralelisme.
- Tes kecil (50 frame, 1 job): setup ±3-4 mnt (npm ci + download Chromium)
  + render ±12-15 mnt + combine ±2 mnt = **±20 menit wall time**.
- Render penuh (1350 frame, 20 chunk @ ~68 frame): tiap chunk ±15-20 mnt
  render + setup, semua jalan barengan dalam 1 gelombang (maks 20 paralel)
  + combine ±3-5 mnt = **±20-30 menit wall time**. (Bandingkan: lokal ~8 jam
  termasuk 5x VM restart; Mike rev4 di farm lama: 17 mnt 25 dtk.)
- "Belasan menit" adalah target realistis untuk tes kecil dan mendekati
  untuk full render — BUKAN 2-3 menit: 1350 frame x ±15 dtk = ±5,6 jam
  single-core; dibagi 20 runner paralel -> ±17 mnt render murni + overhead.
- Kalau 1 chunk gagal (timeout / Chromium crash): di halaman run klik
  **Re-run failed jobs**. Chunk yang sudah sukses tidak di-render ulang.

## 5. Batasan yang ditemukan

- **Runner CPU-only, tanpa GPU.** Frame di-render pakai SwiftShader
  (software WebGL) + `--gl=swangle`, sama seperti VM lokal.
- **Maks 20 job paralel** (akun gratis). Default 20 chunk = 1 gelombang.
  Jangan isi `chunks` > 20 berharap lebih cepat — sisanya mengantre.
- **Maks 6 jam per job.** 1 chunk (±68 frame) butuh ±20 menit — jauh dari batas.
- **Repo publik = kode + VO terlihat semua orang.** VO (`voice.mp3`, 731 KB)
  adalah konten Ajayy sendiri yang memang akan publik di YouTube — itu
  sebabnya combine bisa mux audio di farm. JANGAN taruh secret, password,
  atau token di file mana pun. Workflow ini tidak memakai secret sama sekali.
- **Penyimpanan artifact: total 10 GB per akun** (repo publik gratis menit
  Actions-nya; artifact tetap dihitung ke kuota penyimpanan). Satu run penuh
  ≈ 20 chunk MP4 (±200 MB) + final ±330 MB. `retention-days: 7` otomatis
  menghapus artifact setelah 7 hari — download segera setelah run.
- **Concurrency:** 2 run dengan `label` yang sama tidak boleh barengan
  (nama artifact bentrok) — workflow mengantrekan otomatis.
- **Per-frame bisa sedikit berbeda waktunya** antar runner (kecepatan CPU
  bervariasi), tapi isi frame deterministik — hasil akhirnya sama.
- **Apt TIDAK dipakai untuk ffmpeg.** Combine memakai static binary
  johnvansickle.com (pelajaran run #5: install ffmpeg via apt mirror lambat
  sampai job combine CANCELLED setelah 30m15s). Satu-satunya apt yang
  mungkin muncul adalah fallback install deps Chromium — hanya kalau smoke
  test Chromium gagal, dan itu pun setelah percobaan tanpa apt dulu.
- **Chromium harus full build Playwright**, BUKAN headless-shell Remotion
  (headless-shell tidak bisa membuat konteks WebGL di CPU-only — terbukti
  di VM lokal 2026-12-08). Workflow install `playwright@latest` lalu
  memakai binary `chrome-linux/chrome` + `--browser-executable` +
  `--gl=swangle`, dan SELALU `--concurrency=1` (concurrency 2 merusak frame
  jadi mosaik, terbukti 2026-12-09).

## 6. Validasi yang dilakukan saat penyiapan (2026-12-09)

- YAML workflow lolos parser pyyaml (actionlint tidak tersedia di VM).
- Logika pembagian range dites untuk 1350/20 dan 0-49/1: semua kontigu,
  tanpa celah/tumpang tindih, total pas.
- Static ffmpeg 7.0.2 dites lokal: download OK, ada libx264 + loudnorm.
- Concat 3 chunk lokal (c7a+c7b+c7c, 150 frame) dengan static ffmpeg:
  5,000 dtk, 1080x1920, 30fps, h264 — OK.
- Loudnorm two-pass terhadap VO asli dengan measured values
  (I=-24.12, TP=-1.30, LRA=3.80, thresh=-34.64, offset=2.66) -> hasil
  ukur ulang **-15,62 LUFS**, sama dengan finishing lokal (-15,6).
- Scan secret pada semua file payload: bersih (hanya false positive
  `js-tokens` di package-lock.json).
- Render command di workflow = perintah lokal yang sudah terbukti
  (`npx remotion render src/index.ts Dutchman out/<chunk>.mp4 --frames=A-B
  --concurrency=1 --browser-executable=<playwright-chromium> --gl=swangle`).
- Yang BELUM dites: run ASLI di GitHub (butuh akses push — lihat §0/§5).

## 7. Alternatif gratis lain (dinilai cepat 2026-12-09)

- **GitHub Actions (dipilih):** repo publik = menit Actions TANPA BATAS,
  20 job paralel, sudah tervalidasi untuk Mike rev4 (17 mnt 25 dtk).
- **GitLab CI free tier:** hanya 400 menit CI/bulan — satu full render
  (~20 job x ±20 mnt ≈ 400+ menit compute) sudah menghabiskan jatah
  sebulan. TIDAK cukup untuk produksi rutin. Ditolak.
- **Google Colab gratis:** sesi putus-putus, GPU tidak dijamin, dan
  pemakaian render video berjam-jam melanggar aturan pemakaian wajar.
  Ditolak.
- **Sewa GPU (RunPod dkk.):** dilarang oleh perintah Ajayy — tidak dinilai.

---

## Arsip: farm lama (kit render.mjs, Mike + Dutchman v1)

- Mike rev4 full render di farm: **17 menit 25 detik** (vs ±4 jam lokal).
  Workflow lama: matrix 15 chunk frame JPG + combine preview bisu (ffmpeg
  dari runner). Finishing + audio tetap lokal (finish.sh + mix_raw.wav).
- Dutchman v1 farm run #5: 15 chunk OK, job combine CANCELLED setelah
  30m15s karena install ffmpeg via apt mirror lambat; frame di-download
  lokal, finishing tanpa preview. Pelajaran ini yang membuat workflow baru
  memakai static ffmpeg (lihat §5).
- File kit lama masih ada di histori git repo + backup lokal
  `~/workspace/github-render-farm-old-kit-backup/`. Proyek v1:
  `~/shorts/flying-dutchman/` (VO 44.47 dtk, 1334 frame, 20 frasa).
