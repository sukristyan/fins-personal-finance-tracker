# Berkontribusi ke Fins

Terima kasih sudah mau membantu. Laporan bug, ide, dan pull request semuanya diterima.

## Sebelum mulai

- **Bug:** buka [issue](https://github.com/sukristyan/fins-personal-finance-tracker/issues) berisi langkah untuk memunculkannya, hasil yang kamu harapkan, versi Fins (ada di bawah sidebar atau menu Lainnya), serta browser atau HP yang dipakai.
- **Fitur baru atau perubahan besar:** bahas dulu di issue, supaya kamu tidak mengerjakan sesuatu yang akhirnya tidak diterima.
- **Celah keamanan:** jangan tulis rinciannya di issue publik. Buka issue singkat yang hanya meminta kontak pribadi.
- **Jangan kirim data asli.** Samarkan nominal, nama, email, token, dan alamat server di screenshot, log, maupun contoh. File database tidak boleh ikut di-commit.

## Alur pull request

1. Fork repo ini dan buat branch dari `dev`, misalnya `fix/saldo-transfer`.
2. Kerjakan satu hal saja per pull request.
3. Pastikan semua pemeriksaan di bawah lulus.
4. Buka pull request ke `dev`. Jelaskan apa yang berubah dan alasannya, dan sertakan screenshot HP dan laptop kalau tampilannya berubah.

`master`, `staging`, dan `dev` terkunci: tidak bisa di-push langsung atau di-force push. Pull request baru bisa di-merge setelah CI lulus dan disetujui @sukristyan. Commit baru setelah disetujui berarti perlu di-review ulang. Pull request ke `master` dan `staging` hanya untuk rilis.

## Menjalankan di komputermu

Butuh Node 24 (lihat `.nvmrc`).

```bash
nvm use
npm install
npm run dev          # http://localhost:3000
```

Sebelum membuka pull request:

```bash
npm run typecheck
npm run test:unit
npm run test:e2e
```

## Aturan kode

- **Tes:** perbaikan bug dan fitur baru disertai tes yang gagal tanpa perubahanmu.
- **Uang:** selalu bilangan bulat dalam sen (Rp1 = 100). Pakai fungsi di `shared/money.ts`, jangan menghitung dengan rupiah berdesimal.
- **Tanggal:** `YYYY-MM-DD` di zona Asia/Jakarta, lewat `shared/dates.ts`.
- **Data pengguna:** setiap query harus dibatasi dengan `user_id`. Input divalidasi dengan skema di `shared/schemas.ts`.
- **Database:** tabel baru masuk ke `server/db/schema.sql.ts`. Perubahan tabel lama ditambahkan sebagai langkah baru di `server/db/migrations.ts`; langkah yang sudah dirilis tidak boleh diubah.
- **Tampilan:** teks dan pesan error dalam bahasa Indonesia yang singkat. Coba di lebar 320px, mode gelap, dan dengan nominal disembunyikan.
- **Dependensi:** tambahkan hanya kalau benar-benar perlu, dan jelaskan alasannya.

## Pesan commit

Satu baris saja, tanpa isi tambahan atau trailer, dengan awalan `feat:`, `fix:`, `docs:`, `test:`, `ci:`, atau `chore:`. Contoh:

```
fix: saldo dompet tujuan tidak ikut berubah saat transfer dihapus
```

## Lisensi

Dengan mengirim kontribusi, kamu setuju kontribusimu dirilis dengan [Lisensi MIT](LICENSE) yang sama dengan proyek ini.
