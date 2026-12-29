# Fins

Aplikasi pencatatan keuangan pribadi: dompet, transaksi, budget, target tabungan, utang/piutang, transaksi berulang, laporan, dan CSV. Dibuat dengan Nuxt dan SQLite.

## Menjalankan

Butuh Node 24 (lihat `.nvmrc`).

```bash
nvm use
npm install
npm run dev        # http://localhost:3000
```

Jika npm menahan skrip instalasi `better-sqlite3`, jalankan `npm install-scripts approve better-sqlite3 && npm rebuild better-sqlite3`.

Produksi:

```bash
npm run build
node .output/server/index.mjs
```

Pakai HTTPS bila aplikasi diakses lewat internet. Jika ada reverse proxy di depannya, teruskan header `Host` (atau `X-Forwarded-Host`) dan `X-Forwarded-Proto`.

## Database

Semua data ada di `data/fins.db`, dibuat otomatis saat pertama dijalankan. Lokasinya bisa diganti lewat variabel `FINS_DB_PATH`.

Untuk membuat cadangan saat aplikasi berjalan:

```bash
sqlite3 data/fins.db ".backup 'cadangan.db'"
```

## Format CSV

```csv
tanggal,tipe,jumlah,dompet,dompet_tujuan,kategori,catatan
2027-01-05,pengeluaran,25000,Tunai,,Makan & minum,Makan siang
2027-01-06,transfer,500000,BCA,Tunai,,Ambil tunai
```

- Pemisah koma atau titik koma. Jumlah boleh `1500000` atau `1.500.000`.
- `tipe`: `pemasukan`, `pengeluaran`, atau `transfer`.
- Nama dompet dan kategori harus sudah ada di aplikasi.
- Maksimal 5.000 baris. Jika satu baris salah, tidak ada yang disimpan.
- Teks berawalan `=`, `+`, `-`, atau `@` diekspor dengan awalan `'` agar tidak dijalankan sebagai rumus.

## Pengujian

```bash
npm run test:unit
npm run test:e2e
npm run typecheck
```

## Struktur

- `app/`: tampilan
- `server/services/`: logika bisnis, menerima `db` dan `userId`
- `server/api/`: endpoint HTTP
- `server/db/`: skema SQLite
- `shared/`: validasi, tipe, serta format uang dan tanggal
