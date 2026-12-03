import type { TemplateId } from '../types/document';

export interface DocumentTemplate {
  id: TemplateId;
  name: string;
  description: string;
  defaultTitle: string;
  content: string;
}

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'kosong',
    name: 'Dokumen Kosong',
    description: 'Halaman putih bersih siap untuk segala jenis penulisan.',
    defaultTitle: 'Dokumen Tanpa Judul',
    content: '<p></p>',
  },
  {
    id: 'surat_resmi',
    name: 'Surat Resmi',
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
      <p></p>
      <p style="text-align: right"><strong><u>Drs. Hendra Wijaya, M.M.</u></strong><br><span style="font-size: 10pt; color: #475569">NIP. 19780412 200501 1 002</span></p>
    `,
  },
  {
    id: 'cv',
    name: 'Curriculum Vitae (CV)',
    description: 'Templat daftar riwayat hidup profesional yang terstruktur rapi.',
    defaultTitle: 'Curriculum Vitae',
    content: `
      <h1>Nadia Kusuma Putri</h1>
      <p><span style="color: #475569">Analis Produk &amp; Spesialis Operasi Digital · Bandung, Indonesia · nadia.putri@lokal.id · +62 812-3456-7890</span></p>
      <hr>
      <h2>Ringkasan Profil</h2>
      <p style="text-align: justify">Profesional berpengalaman lebih dari 5 tahun dalam perancangan alur kerja digital, analisis data operasional, serta pengelolaan proyek lintas tim. Terbiasa menerjemahkan kebutuhan pengguna menjadi dokumentasi teknis yang terukur dan efektif.</p>
      <h2>Pengalaman Kerja</h2>
      <h3>Senior Product Analyst — PT Karya Teknologi Nusantara</h3>
      <p><em>Januari 2023 – Sekarang</em></p>
      <ul>
        <li>Memimpin audit proses bisnis internal dan menurunkan waktu pemrosesan dokumen sebesar 32%.</li>
        <li>Menyusun standar dokumentasi produk (PRD) dan panduan operasional untuk 4 tim rekayasa.</li>
        <li>Mengelola pelaporan metrik kuartalan kepada jajaran direksi.</li>
      </ul>
      <h3>Business Operations Specialist — Studio Inovasi Mandiri</h3>
      <p><em>Juli 2020 – Desember 2022</em></p>
      <ul>
        <li>Mengembangkan templat pelaporan standar bagi klien korporasi di sektor manufaktur dan logistik.</li>
        <li>Berkoordinasi dengan tim desain dan pengembang dalam peluncuran 6 modul layanan baru.</li>
      </ul>
      <h2>Pendidikan</h2>
      <table>
        <thead>
          <tr>
            <th>Institusi</th>
            <th>Program Studi</th>
            <th>Tahun</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Institut Teknologi Bandung</td>
            <td>S1 Manajemen Rekayasa Industri</td>
            <td>2016 – 2020</td>
          </tr>
          <tr>
            <td>SMA Negeri 3 Bandung</td>
            <td>Ilmu Pengetahuan Alam</td>
            <td>2013 – 2016</td>
          </tr>
        </tbody>
      </table>
      <h2>Keahlian Utama</h2>
      <ul data-type="taskList">
        <li data-type="taskItem" data-checked="true"><p>Analisis Data &amp; Perancangan Proses Bisnis</p></li>
        <li data-type="taskItem" data-checked="true"><p>Penulisan Dokumen Teknis &amp; Standar Operasional (SOP)</p></li>
        <li data-type="taskItem" data-checked="true"><p>Manajemen Proyek Agile &amp; Komunikasi Lintas Divisi</p></li>
      </ul>
    `,
  },
  {
    id: 'laporan',
    name: 'Laporan Resmi',
    description: 'Struktur laporan berkala lengkap dengan pendahuluan, tabel data, dan rekomendasi.',
    defaultTitle: 'Laporan Kinerja Kuartalan',
    content: `
      <p style="text-align: center"><span style="font-size: 11pt; color: #2563eb"><strong>LAPORAN BERKALA DIVISI OPERASIONAL</strong></span></p>
      <h1 style="text-align: center">Evaluasi Kinerja &amp; Efisiensi Kuartal IV 2026</h1>
      <p style="text-align: center"><span style="color: #475569">Disusun oleh: Tim Perencanaan Operasional · Desember 2026</span></p>
      <hr>
      <h2>1. Ringkasan Eksekutif</h2>
      <p style="text-align: justify">Laporan ini merangkum pencapaian operasional sepanjang Kuartal IV tahun 2026. Secara keseluruhan, tingkat penyelesaian target mencapai <strong>94,5%</strong> dengan efisiensi biaya administrasi meningkat dibandingkan kuartal sebelumnya.</p>
      <h2>2. Capaian Indikator Utama</h2>
      <table>
        <thead>
          <tr>
            <th>Indikator Kinerja</th>
            <th>Target Q4</th>
            <th>Realisasi</th>
            <th>Keterangan</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Ketepatan Waktu Pengiriman</td>
            <td>92%</td>
            <td>95,4%</td>
            <td>Melampaui target</td>
          </tr>
          <tr>
            <td>Efisiensi Anggaran Operasional</td>
            <td>100%</td>
            <td>96,2%</td>
            <td>Hemat 3,8%</td>
          </tr>
          <tr>
            <td>Tingkat Kepuasan Mitra</td>
            <td>4,5 / 5,0</td>
            <td>4,7 / 5,0</td>
            <td>Sangat baik</td>
          </tr>
        </tbody>
      </table>
      <h2>3. Tindak Lanjut &amp; Rekomendasi</h2>
      <ol>
        <li>Melanjutkan digitalisasi arsip dokumen internal pada seluruh cabang regional.</li>
        <li>Menyelenggarakan pelatihan penyusunan laporan standar bagi koordinator unit baru.</li>
        <li>Melakukan peninjauan ulang jadwal pemeliharaan perangkat keras setiap awal bulan.</li>
      </ol>
      <blockquote>Catatan: Seluruh data pada laporan ini diolah secara luring untuk keperluan tinjauan internal manajemen.</blockquote>
    `,
  },
];

export function getTemplateById(id: TemplateId): DocumentTemplate {
  return DOCUMENT_TEMPLATES.find((t) => t.id === id) ?? DOCUMENT_TEMPLATES[0];
}
