# LokalDoc

**LokalDoc** adalah aplikasi pengolah kata modern bergaya Microsoft Word yang berjalan **100% secara lokal dan luring (offline)** langsung di browser atau sebagai aplikasi desktop Windows — tanpa backend, tanpa login, dan tanpa API eksternal maupun CDN.

## Fitur Utama

- **Editor Kaya Berbasis TipTap / ProseMirror**: Pemformatan huruf & paragraf lengkap (font lokal *Inter*, *Source Serif 4*, *JetBrains Mono*, ukuran, tebal/miring/garis bawah/coret, subskrip/superskrip, warna, sorotan, spasi baris, indentasi, daftar poin/bernomor/checklist, perataan teks).
- **Paginasi Nyata & Tata Letak Kertas**: Pemisahan halaman visual otomatis untuk ukuran kertas A4, Letter, dan Legal (potret/lanskap) dengan penggaris (*ruler*) sentimeter/inci yang dapat digeser untuk mengatur margin serta indentasi baris pertama & gantung.
- **Header, Footer & Referensi Ilmiah**: Klik ganda area atas/bawah halaman untuk menyunting header & footer dengan dukungan token `{PAGE}`, `{TOTAL}`, dan opsi halaman pertama berbeda. Tersedia juga Daftar Isi otomatis (Heading 1–3), catatan kaki (*footnote*), catatan akhir (*endnote*), persamaan matematika **KaTeX** lokal, pemilih simbol, serta grafik **Chart.js** lokal.
- **Tabel & Objek Lanjutan**: Gabung/pisah sel, warna latar sel, perataan vertikal, gaya garis & galeri tema tabel, resize/crop/rotasi/wrapping gambar, serta bentuk (*shapes*) & kotak teks.
- **Produktivitas Lengkap**:
  - **Mail Merge Offline**: Impor CSV/Excel (`.csv`, `.xlsx`), sisipkan placeholder `{{kolom}}`, pratinjau hasil, lalu ekspor ZIP berisi `.docx` atau cetak PDF gabungan.
  - **Perpustakaan Templat**: Templat bawaan (*Surat Resmi, CV, Laporan, Proposal, Invoice, Notulen*) plus simpan & kelola templat kustom berdasarkan kategori.
  - **Palet Perintah (`Ctrl+K`)**: Cari dan jalankan perintah apa saja dengan cepat via keyboard.
  - **Koreksi Otomatis & Autotext**: Ekspansi singkatan otomatis (`tks` → `Terima kasih`, dll.), kutipan pintar (*smart quotes*), serta shortcut Markdown (`#`, `-`, `1.`).
  - **Format Painter & Tempel Spesial**: Salin/terapkan format pilihan teks dan tempel teks polos tanpa format (`Ctrl+Shift+V`).
  - **Statistik Lanjutan, Mode Fokus, Mesin Tik & Mode Baca**: Hitung waktu baca, kalimat, paragraf, dan 10 kata tersering; mode fokus dengan opsi gulir mesin tik; serta tampilan presentasi/baca halaman demi halaman.
- **Keandalan, Keamanan & Offline Penuh**:
  - Penyimpanan otomatis ke **IndexedDB** dengan interval yang dapat diatur (1–10 detik), pemulihan draf otomatis saat crash, dan peringatan kuota penyimpanan.
  - **PWA Offline**: Dapat diinstal dan digunakan tanpa internet dengan seluruh aset & font dibundel lokal serta Content-Security-Policy (CSP) ketat.
  - **Cadangan ZIP & Akses Disk Langsung**: Ekspor/pulihkan seluruh dokumen & templat ke satu berkas `.zip`, serta buka/simpan `.docx` langsung ke disk komputer (File System Access API / Electron).

---

## Daftar Pintasan Keyboard

| Pintasan | Aksi |
| --- | --- |
| `Ctrl+K` / `Cmd+K` | Buka Palet Perintah |
| `Ctrl+S` | Simpan dokumen sekarang |
| `Ctrl+P` | Cetak / Ekspor ke PDF |
| `Ctrl+F` / `Ctrl+H` | Cari & Ganti teks |
| `Ctrl+B` / `Ctrl+I` / `Ctrl+U` | Tebal / Miring / Garis Bawah |
| `Ctrl+Z` / `Ctrl+Y` | Urungkan / Ulangi |
| `Ctrl+Shift+V` | Tempel teks tanpa format |
| `Ctrl+Enter` | Sisipkan pemisah halaman (*Page Break*) |
| `Ctrl+Alt+1` / `2` / `3` | Terapkan Heading 1 / 2 / 3 |
| `Esc` | Keluar Mode Fokus / Mode Baca / tutup dialog |

---

## Arsitektur Proyek

```text
lokaldoc/
├── electron/               # Pembungkus desktop Electron (main.cjs & preload.cjs)
├── e2e/                    # Pengujian end-to-end Playwright
├── public/                 # Ikon PWA & aset statis lokal
├── src/
│   ├── components/         # Komponen UI (TitleBar, Ribbon, Ruler, Workspace, Modals)
│   │   ├── modals/         # CommandPalette, MailMerge, Settings, Stats, Math, Chart, Symbol, Style
│   │   └── nodes/          # NodeView TipTap kustom (TOC, Image, Shape, Math, Chart, Notes)
│   ├── hooks/              # useAutoSave, useKeyboardShortcuts, usePWAInstall
│   ├── lib/                # db.ts (IndexedDB), exporters.ts, pagination.ts, extensions.ts, backup.ts, mailMerge.ts, stats.ts, fileSystem.ts, i18n.ts
│   ├── store/              # Zustand state management (useDocStore.ts)
│   └── types/              # Definisi tipe TypeScript dokumen & pengaturan
├── index.html              # Entry HTML dengan strict CSP
├── vite.config.ts          # Konfigurasi Vite + VitePWA offline precaching
└── vitest.config.ts        # Konfigurasi unit test Vitest
```

---

## Cara Instalasi & Build

### 1. Menjalankan di Mode Pengembangan (Web)
```bash
npm install
npm run dev
```
Buka `http://localhost:3000` di browser Anda.

### 2. Build Web & PWA Siap Offline
```bash
npm run build
npm run preview
```
Hasil build di folder `dist/` sudah menyertakan Service Worker, Web App Manifest, dan seluruh font lokal sehingga dapat diinstal sebagai PWA dan dipakai sepenuhnya tanpa internet.

### 3. Build Aplikasi Desktop Windows (Electron)
Pastikan paket `electron` dan `electron-builder` tersedia secara lokal saat mempaketkan desktop:
```bash
npm install -D electron electron-builder
npm run electron:build:win
```
Installer Windows (`.exe` NSIS dan versi portabel) akan dihasilkan di direktori `release/`.

### 4. Menjalankan Pengujian
- **Unit Test (Vitest)**:
  ```bash
  npm test
  ```
- **Type Check**:
  ```bash
  npm run lint
  ```
- **End-to-End Test (Playwright)**:
  ```bash
  npx playwright install chromium
  npm run test:e2e
  ```
