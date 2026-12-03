import { expect, test } from '@playwright/test';

test.describe('LokalDoc E2E', () => {
  test('memuat editor offline, mengetik teks, membuka Palet Perintah, dan menambah tab dokumen', async ({
    page,
  }) => {
    await page.goto('/');

    // Pastikan editor termuat tanpa error
    await expect(page.getByText('LokalDoc').first()).toBeVisible();
    const editor = page.locator('.lokaldoc-editor');
    await expect(editor).toBeVisible();

    // Ketik teks ke dalam dokumen
    await editor.click();
    await page.keyboard.type(' Pengujian end-to-end LokalDoc berjalan lancar.');
    await expect(editor).toContainText('Pengujian end-to-end LokalDoc berjalan lancar.');

    // Buka Palet Perintah via Ctrl+K
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog', { name: 'Palet Perintah LokalDoc' })).toBeVisible();
    await page.keyboard.press('Escape');

    // Buat dokumen baru dari tombol "+" tab
    await page.getByRole('button', { name: 'Dokumen baru' }).click();
    await expect(page.getByText('Dokumen Tanpa Judul')).toBeVisible();
  });
});
