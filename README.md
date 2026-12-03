# LokalDoc

**LokalDoc** adalah aplikasi web pengolah kata (*word processor*) bergaya Microsoft Word yang berjalan **100% secara lokal / luring (offline)** langsung di peramban web — tanpa backend, tanpa login, dan tanpa API atau CDN eksternal saat runtime.

## Fitur Utama

- **Editor Kaya Fitur (TipTap / ProseMirror)**: Pemformatan huruf lengkap (jenis huruf, ukuran, tebal, miring, garis bawah, coret, subskrip, superskrip, warna teks, sorotan), gaya judul (`Normal`, `Judul 1–3`), perataan paragraf, spasi baris, indentasi, daftar poin/bernomor/checklist, tabel interaktif, gambar (tersimpan base64), tautan, garis horizontal, dan pemisah halaman.
- **Penyimpanan Lokal Otomatis**: Seluruh dokumen tersimpan otomatis setiap 2 detik ke **IndexedDB** (`idb`), sedangkan preferensi tampilan (tema gelap/terang, zoom, penggaris) disimpan ke `localStorage`.
- **Multi-Dokumen dengan Tab**: Buka dan kelola banyak dokumen secara bersamaan melalui bilah tab di atas area kerja.
- **Impor & Ekspor Berkas**:
  - **Impor**: `.docx` (Microsoft Word via Mammoth), `.txt`, `.html`, `.md`
  - **Ekspor**: `.docx` (via `docx`), `.pdf` (cetak rapi `@media print`), `.html`, `.md`, `.txt`
- **Tata Letak Halaman**: Pilihan ukuran kertas (`A4`, `Letter`, `Legal`), orientasi (`Potret` / `Lanskap`), margin (`Normal`, `Sempit`, `Lebar`), serta Header & Footer dengan nomor halaman otomatis.
- **Tinjau & Tampilan**: Cari & Ganti (*Find & Replace*) dengan opsi *Match Case*, statistik kata/karakter/halaman, penggaris sentimeter, zoom 50%–200%, mode gelap/terang, dan Mode Fokus.
- **Pintasan Papan Ketik & Menu Konteks**: Mendukung `Ctrl+B/I/U/Z/Y/S/F/P`, `Ctrl+Alt+1/2/3`, serta menu klik kanan.

## Instalasi & Menjalankan Secara Lokal

Pastikan **Node.js** (disarankan versi 18 ke atas) sudah terpasang di perangkat Anda.

```bash
# 1. Pasang seluruh dependensi
npm install

# 2. Jalankan server pengembangan lokal
npm run dev
```

Setelah dijalankan, buka alamat yang ditampilkan di terminal (secara bawaan `http://localhost:3000`). Setelah aset dimuat atau dibuild (`npm run build`), aplikasi bekerja sepenuhnya tanpa koneksi internet.

## Membangun untuk Produksi

```bash
npm run build
npm run preview
```
