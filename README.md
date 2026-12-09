# Render Farm — Remotion / animator-kit (Cermin Retak)

Repo ini adalah **render farm gratis** untuk video kartun Remotion
(animator-kit): GitHub Actions membagi render ke banyak runner paralel,
lalu menggabungkan hasilnya + mux VO + loudnorm jadi MP4 final.

Proyek aktif: **Flying Dutchman v2** — komposisi `Dutchman`, 1350 frame
@30fps, 1080x1920. Render lokal di VM CPU-only makan ±8 jam; di farm ini
targetnya **±20-30 menit** (20 chunk paralel, tanpa sewa GPU).

Proyek aktif ke-2 (2026-12-09): **Kuntilanak Pohon Beringin** — komposisi
`Kuntilanak`, 1320 frame @30fps (44,0 dtk), 1080x1920, VO
`src/videos/kuntilanak/voice/voice.mp3` (43,36 dtk). Cara run sama, ganti input:
`composition=Kuntilanak`, `total_frames=1320`, `label=kuntilanak-pohon-beringin`,
`voice_file=src/videos/kuntilanak/voice/voice.mp3`.

## Cara pakai (ringkas)

1. Tab **Actions** > **Render kartun (Remotion)** > **Run workflow**.
2. Isi input (default sudah benar untuk Dutchman v2 penuh):
   `composition=Dutchman`, `total_frames=1350`, `chunks=20`,
   `first_frame=0`, `last_frame=-1`, `label=dutchman-v2`, `with_audio=true`.
3. Ambil artifact `final-<label>` di halaman run — itu MP4 finalnya.
4. **Tes kecil dulu sebelum render penuh:** `chunks=1`, `first_frame=0`,
   `last_frame=49`, `label=test50`, `with_audio=false`.

Detail lengkap, estimasi jujur, batasan, dan rencana tes ada di
[CATATAN.md](CATATAN.md). Baca itu dulu sebelum run pertama.

## Isi repo

- `src/` — proyek Remotion (komposisi `Dutchman` + `Kuntilanak` + `StarterTest`).
- `public/captions/caption.ttf` — font caption yang dipakai komposisi.
- `src/videos/dutchman/voice/voice.mp3` — VO narator (konten sendiri,
  memang akan publik di YouTube — dipakai combine untuk mux + loudnorm).
- `.github/workflows/render.yml` — workflow farm (matrix render +
  combine static-ffmpeg, tanpa apt).
- `package.json` / `package-lock.json` — dependensi Node (di-install
  dengan `npm ci` di tiap runner).

Repo ini publik. **Jangan taruh secret, password, atau token di sini.**
Workflow ini tidak memakai secret sama sekali.
