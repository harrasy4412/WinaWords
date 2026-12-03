import type { DocumentTemplate, TemplateId } from '../types/document';

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'kosong',
    name: 'Dokumen Kosong',
    category: 'Surat',
    description: 'Halaman putih bersih siap untuk segala jenis penulisan.',
    defaultTitle: 'Dokumen Tanpa Judul',
    content: '<p></p>',
  },
  {
    id: 'surat_resmi',
    name: 'Surat Resmi',
    category: 'Surat',
    description: 'Format surat dinas/perusahaan lengkap dengan kop, nomor, perihal, dan tanda tangan.',
    defaultTitle: 'Surat Resmi',
    content: `
      <p style="text-align: center"><strong><span style="font-size: 16pt; color: #1e3a8a">PT NUSANTARA MANDIRI SEJAHTERA</span></strong></p>
      <p style="text-align: center"><span style="font-size: 10pt; color: #475569">Jl. Jenderal Sudirman Kav. 45, Jakarta Selatan 12930 · Telp: (021) 555-0192 · Email: sekretariat@nusantara.co.id</span></p>
      <hr>
      <p style="text-align: right">Jakarta, 3 Desember 2026</p>
      <p>Nomor &nbsp;&nbsp;&nbsp;: 048/NMS-DIR/XII/2026<br>Lampiran : 1 (Satu) Berkas<br>Perihal &nbsp;&nbsp;: <strong>Undangan Rapat Koordinasi Tahunan</strong></p>
      <p>Kepada Yth.<br><strong>Bapak/Ibu Kepala Divisi Operasional</strong><br>Di Tempat</p>
      <p>Dengan hormat,</p>
      <p style="text-align: justify">Sehubungan dengan persiapan penyusunan rencana kerja dan anggaran tahun 2027, kami mengundang Bapak/Ibu untuk menghadiri Rapat Koordinasi Tahunan yang akan diselenggarakan pada:</p>
      <ul>
        <li><strong>Hari / Tanggal</strong> : Kamis, 10 Desember 2026</li>
        <li><strong>Waktu</strong> : 09.00 – 12.00 WIB</li>
        <li><strong>Tempat</strong> : Ruang Rapat Utama Lt. 4, Kantor Pusat</li>
        <li><strong>Agenda</strong> : Evaluasi Kinerja 2026 dan Target Operasional 2027</li>
      </ul>
      <p style="text-align: justify">Mengingat pentingnya agenda tersebut, kami mengharapkan kehadiran Bapak/Ibu tepat pada waktunya dengan membawa laporan ringkas dari masing-masing unit kerja.</p>
      <p>Demikian surat undangan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.</p>
      <p></p>
      <p style="text-align: right">Hormat kami,<br>Direktur Utama</p>
      <p></p>
      <p style="text-align: right"><strong><u>Drs. Hendra Wijaya, M.M.</u></strong><br><span style="font-size: 10pt; color: #475569">NIP. 19780412 200501 1 002</span></p>
    `,
  },
  {
    id: 'cv',
    name: 'Curriculum Vitae (CV)',
    category: 'CV',
    description: 'Templat daftar riwayat hidup profesional yang terstruktur rapi.',
    defaultTitle: 'Curriculum Vitae',
    content: `
      <h1>Nadia Kusuma Putri</h1>
      <p><span style="color: #475569">Analis Produk &amp; Spesialis Operasi Digital · Bandung, Indonesia · nadia.putri@lokal.id · +62 812-3456-7890</span></p>
      <hr>
      <h2>Ringkasan Profil</h2>
      <p style="text-align: justify">Profesional berpengalaman lebih dari 5 tahun dalam perancangan alur kerja digital, analisis data operasional, serta pengelolaan proyek lintas tim.</p>
      <h2>Pengalaman Kerja</h2>
      <h3>Senior Product Analyst — PT Karya Teknologi Nusantara</h3>
      <p><em>Januari 2023 – Sekarang</em></p>
      <ul>
        <li>Memimpin audit proses bisnis internal dan menurunkan waktu pemrosesan dokumen sebesar 32%.</li>
        <li>Menyusun standar dokumentasi produk (PRD) dan panduan operasional untuk 4 tim rekayasa.</li>
      </ul>
      <h2>Pendidikan</h2>
      <table>
        <thead>
          <tr><th>Institusi</th><th>Program Studi</th><th>Tahun</th></tr>
        </thead>
        <tbody>
          <tr><td>Institut Teknologi Bandung</td><td>S1 Manajemen Rekayasa Industri</td><td>2016 – 2020</td></tr>
        </tbody>
      </table>
    `,
  },
  {
    id: 'laporan',
    name: 'Laporan Resmi',
    category: 'Laporan',
    description: 'Struktur laporan berkala lengkap dengan pendahuluan, tabel data, dan rekomendasi.',
    defaultTitle: 'Laporan Kinerja Kuartalan',
    content: `
      <p style="text-align: center"><span style="font-size: 11pt; color: #2563eb"><strong>LAPORAN BERKALA DIVISI OPERASIONAL</strong></span></p>
      <h1 style="text-align: center">Evaluasi Kinerja &amp; Efisiensi Kuartal IV 2026</h1>
      <p style="text-align: center"><span style="color: #475569">Disusun oleh: Tim Perencanaan Operasional · Desember 2026</span></p>
      <hr>
      <h2>1. Ringkasan Eksekutif</h2>
      <p style="text-align: justify">Laporan ini merangkum pencapaian operasional sepanjang Kuartal IV tahun 2026. Secara keseluruhan, tingkat penyelesaian target mencapai <strong>94,5%</strong>.</p>
      <h2>2. Capaian Indikator Utama</h2>
      <table>
        <thead>
          <tr><th>Indikator Kinerja</th><th>Target Q4</th><th>Realisasi</th><th>Keterangan</th></tr>
        </thead>
        <tbody>
          <tr><td>Ketepatan Waktu Pengiriman</td><td>92%</td><td>95,4%</td><td>Melampaui target</td></tr>
          <tr><td>Efisiensi Anggaran</td><td>100%</td><td>96,2%</td><td>Hemat 3,8%</td></tr>
        </tbody>
      </table>
    `,
  },
  {
    id: 'proposal',
    name: 'Proposal Proyek',
    category: 'Proposal',
    description: 'Kerangka proposal kerja sama atau proyek lengkap dengan latar belakang, jadwal, dan anggaran.',
    defaultTitle: 'Proposal Pengajuan Proyek',
    content: `
      <p style="text-align: center"><span style="font-size: 11pt; color: #1e3a8a"><strong>PROPOSAL PENGAJUAN PROYEK</strong></span></p>
      <h1 style="text-align: center">Digitalisasi Sistem Arsip Dokumen Internal</h1>
      <hr>
      <h2>1. Latar Belakang</h2>
      <p style="text-align: justify">Pengelolaan dokumen terpadu tanpa ketergantungan jaringan eksternal meningkatkan keamanan data serta kecepatan akses bagi seluruh unit kerja.</p>
      <h2>2. Tujuan &amp; Sasaran</h2>
      <ul>
        <li>Menyediakan standar dokumen digital yang seragam di seluruh departemen.</li>
        <li>Mengurangi biaya pencetakan fisik hingga 45% dalam 12 bulan.</li>
      </ul>
      <h2>3. Estimasi Anggaran &amp; Linimasa</h2>
      <table>
        <thead>
          <tr><th>Tahap</th><th>Durasi</th><th>Estimasi Biaya</th></tr>
        </thead>
        <tbody>
          <tr><td>Analisis &amp; Perancangan</td><td>2 Minggu</td><td>Rp 12.000.000</td></tr>
          <tr><td>Implementasi &amp; Pelatihan</td><td>4 Minggu</td><td>Rp 24.500.000</td></tr>
        </tbody>
      </table>
    `,
  },
  {
    id: 'invoice',
    name: 'Faktur / Invoice',
    category: 'Invoice',
    description: 'Templat tagihan/invoice rapi dengan nomor faktur, rincian barang/jasa, dan total pembayaran.',
    defaultTitle: 'Invoice #INV-2026-001',
    content: `
      <h1>INVOICE / FAKTUR TAGIHAN</h1>
      <p><strong>PT Nusantara Mandiri Sejahtera</strong><br>Jl. Jenderal Sudirman Kav. 45, Jakarta Selatan<br>Nomor Invoice: <strong>INV/2026/XII/001</strong> · Tanggal: 3 Desember 2026</p>
      <hr>
      <p><strong>Ditagihkan Kepada:</strong><br>{{nama}}<br>{{perusahaan}}<br>{{alamat}}</p>
      <table>
        <thead>
          <tr><th>Deskripsi Layanan / Produk</th><th>Qty</th><th>Harga Satuan</th><th>Jumlah</th></tr>
        </thead>
        <tbody>
          <tr><td>Lisensi Perangkat Lunak Lokal</td><td>1 Paket</td><td>Rp 5.000.000</td><td>Rp 5.000.000</td></tr>
          <tr><td>Jasa Instalasi &amp; Pelatihan Staf</td><td>2 Sesi</td><td>Rp 1.500.000</td><td>Rp 3.000.000</td></tr>
          <tr><td colspan="3"><strong>Total Tagihan</strong></td><td><strong>Rp 8.000.000</strong></td></tr>
        </tbody>
      </table>
      <p>Pembayaran dapat ditransfer ke rekening BCA 123-456-7890 a.n. PT Nusantara Mandiri Sejahtera maksimal 14 hari sejak faktur diterbitkan.</p>
    `,
  },
  {
    id: 'notulen',
    name: 'Notulen Rapat',
    category: 'Notulen',
    description: 'Format notulen rapat terstruktur dengan daftar hadir, pokok bahasan, dan tindak lanjut.',
    defaultTitle: 'Notulen Rapat Koordinasi',
    content: `
      <h1>NOTULEN RAPAT</h1>
      <p><strong>Agenda:</strong> Rapat Koordinasi Mingguan Tim Produk<br><strong>Tanggal:</strong> Kamis, 3 Desember 2026 · <strong>Waktu:</strong> 09.00 – 10.30 WIB<br><strong>Pemimpin Rapat:</strong> Nadia Kusuma · <strong>Notulis:</strong> Budi Santoso</p>
      <hr>
      <h2>1. Daftar Hadir</h2>
      <ul>
        <li>Nadia Kusuma (Lead Product)</li>
        <li>Budi Santoso (Engineering)</li>
        <li>Siti Rahmawati (Operasional)</li>
      </ul>
      <h2>2. Keputusan &amp; Tindak Lanjut</h2>
      <ul data-type="taskList">
        <li data-type="taskItem" data-checked="false"><p>Finalisasi panduan penggunaan aplikasi offline — PIC: Nadia (Tenggat: 7 Des)</p></li>
        <li data-type="taskItem" data-checked="false"><p>Uji ekspor dokumen ke format DOCX dan PDF — PIC: Budi (Tenggat: 9 Des)</p></li>
      </ul>
    `,
  },
];

export function getTemplateById(id: TemplateId | string): DocumentTemplate {
  return DOCUMENT_TEMPLATES.find((t) => t.id === id) ?? DOCUMENT_TEMPLATES[0];
}
