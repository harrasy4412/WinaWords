import { describe, expect, it, vi } from 'vitest';
import { buildDocxBlob, importDocxArrayBuffer, importDocumentFile, safeFilename } from '../exporters';
import { findTextMatches, replaceAllInText } from '../findReplace';
import { applyMailMergeTemplate } from '../mailMerge';
import { computeAdvancedStats } from '../stats';
import { countWordsFromHtml, writeRecoverySnapshot } from '../../store/useDocStore';
import type { LokalDocument } from '../../types/document';

function createSampleDoc(overrides?: Partial<LokalDocument>): LokalDocument {
  return {
    id: 'doc-test-1',
    title: 'Dokumen Uji LokalDoc',
    content:
      '<h1>Judul Laporan</h1><p>Halo <strong>dunia</strong>. Ini adalah kalimat kedua! Apakah berjalan baik?</p><table><thead><tr><th>Nama</th><th>Nilai</th></tr></thead><tbody><tr><td>Andi</td><td>95</td></tr></tbody></table>',
    wordCount: 15,
    charCount: 95,
    pageSetup: { size: 'A4', orientation: 'portrait', margins: 'normal' },
    headerFooter: {
      enabled: true,
      differentFirstPage: false,
      firstPageHeaderText: '',
      firstPageFooterText: '',
      headerText: 'Header LokalDoc',
      footerText: 'Halaman {PAGE} dari {TOTAL}',
      showPageNumbers: true,
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

describe('LokalDoc Core Functions', () => {
  it('menghitung kata, kalimat, paragraf, waktu baca, dan frekuensi kata dengan akurat', () => {
    const html =
      '<h1>Laporan Tahunan</h1><p>LokalDoc berjalan offline. LokalDoc menyimpan dokumen secara lokal!</p><p>Produktivitas dokumen meningkat pesat.</p>';
    const stats = computeAdvancedStats(html);
    expect(stats.words).toBe(14);
    expect(stats.paragraphs).toBe(3);
    expect(stats.sentences).toBe(3);
    expect(stats.readingTimeMinutes).toBe(1);
    expect(stats.topWords).toContainEqual({ word: 'lokaldoc', count: 2 });
    expect(stats.topWords).toContainEqual({ word: 'dokumen', count: 2 });

    const quickCount = countWordsFromHtml(html);
    expect(quickCount.words).toBe(14);
    expect(quickCount.chars).toBeGreaterThan(50);
  });

  it('menemukan dan mengganti teks dengan opsi matchCase', () => {
    const text = 'Dokumen ini adalah dokumen resmi untuk DOKUMEN negara.';
    const ciMatches = findTextMatches(text, 'dokumen', false);
    expect(ciMatches).toHaveLength(3);

    const csMatches = findTextMatches(text, 'Dokumen', true);
    expect(csMatches).toHaveLength(1);

    const replaced = replaceAllInText(text, 'dokumen', 'berkas', false);
    expect(replaced.count).toBe(3);
    expect(replaced.result).toBe('berkas ini adalah berkas resmi untuk berkas negara.');
  });

  it('mengekspor dokumen ke .docx dan mengimpornya kembali tanpa kehilangan teks utama', async () => {
    const doc = createSampleDoc();
    const blob = await buildDocxBlob(doc);
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.size).toBeGreaterThan(1000);

    // Ensure Blob has arrayBuffer in jsdom
    const arrayBuffer = await blob.arrayBuffer();
    const imported = await importDocxArrayBuffer(arrayBuffer, 'Dokumen Impor');
    expect(imported.title).toBe('Dokumen Impor');
    expect(imported.content).toContain('Judul Laporan');
    expect(imported.content).toContain('Andi');
  });

  it('mengimpor berkas .txt dan .md menjadi HTML yang bersih dan aman', async () => {
    expect(safeFilename('Laporan: 2026/Q4*')).toBe('Laporan_ 2026_Q4_');

    const mdFile = new File(['# Judul\n\nParagraf **tebal** dan *miring*.'], 'catatan.md', {
      type: 'text/markdown',
    });
    const importedMd = await importDocumentFile(mdFile);
    expect(importedMd.title).toBe('catatan');
    expect(importedMd.content).toContain('<h1>Judul</h1>');
    expect(importedMd.content).toContain('<strong>tebal</strong>');

    const htmlFile = new File(
      ['<p>Aman</p><script>alert("xss")</script>'],
      'aman.html',
      { type: 'text/html' },
    );
    const importedHtml = await importDocumentFile(htmlFile);
    expect(importedHtml.content).toContain('Aman');
    expect(importedHtml.content).not.toContain('<script>');
  });

  it('menggabungkan placeholder Mail Merge dengan aman', () => {
    const tpl = '<p>Kepada {{nama}}, tagihan Anda di {{kota}} sebesar {{total}}.</p>';
    const output = applyMailMergeTemplate(tpl, {
      nama: 'Budi <Admin>',
      kota: 'Bandung',
      total: 'Rp 500.000',
    });
    expect(output).toContain('Budi &lt;Admin&gt;');
    expect(output).toContain('Bandung');
    expect(output).toContain('Rp 500.000');
  });

  it('menulis dan membersihkan snapshot pemulihan otomatis (autosave recovery)', () => {
    vi.useFakeTimers();
    writeRecoverySnapshot({
      docId: 'doc-1',
      title: 'Draf Penting',
      content: '<p>Isi belum tersimpan</p>',
      savedAt: Date.now(),
    });
    const raw = localStorage.getItem('lokaldoc_recovery_draft_v1');
    expect(raw).toBeTruthy();
    expect(raw).toContain('Draf Penting');

    writeRecoverySnapshot(null);
    expect(localStorage.getItem('lokaldoc_recovery_draft_v1')).toBeNull();
    vi.useRealTimers();
  });
});
