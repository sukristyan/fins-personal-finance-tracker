# Fins

Aplikasi pencatatan keuangan pribadi: dompet, transaksi, budget, target tabungan, investasi, utang/piutang, transaksi berulang, laporan, dan CSV. Dibuat dengan Nuxt dan SQLite.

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

Versi (dari `package.json`) dan commit yang tampil di sidebar dibaca saat build. Jika build dilakukan tanpa folder `.git`, isi variabel `FINS_COMMIT`.

Pakai HTTPS bila aplikasi diakses lewat internet. Jika ada reverse proxy di depannya, teruskan header `Host` (atau `X-Forwarded-Host`) dan `X-Forwarded-Proto`.

## Database

Semua data ada di `data/fins.db`, dibuat otomatis saat pertama dijalankan. Lokasinya bisa diganti lewat variabel `FINS_DB_PATH`.

Jumlah uang disimpan dalam sen (Rp1 = 100). Perubahan struktur database dijalankan otomatis saat aplikasi menyala, dan sebelumnya dibuat salinan `fins.db.sebelum-<nama>` di folder yang sama. Untuk kembali ke versi aplikasi sebelum perubahan itu, pakai juga salinannya.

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

- Pemisah koma atau titik koma. Jumlah boleh `1500000`, `1.500.000`, `1.500.000,72`, atau `1500000.72` (maksimal 2 angka di belakang koma).
- `tipe`: `pemasukan`, `pengeluaran`, atau `transfer`.
- Nama dompet dan kategori harus sudah ada di aplikasi.
- Maksimal 5.000 baris. Jika satu baris salah, tidak ada yang disimpan.
- Teks berawalan `=`, `+`, `-`, atau `@` diekspor dengan awalan `'` agar tidak dijalankan sebagai rumus.

## Notifikasi

Pengingat jatuh tempo diatur di halaman **Notifikasi**: utang, piutang, tagihan berulang, dan pemasukan berulang, dengan jumlah hari, jam (WIB), dan teks yang bebas. Aplikasi mengecek tiap menit; pesan yang gagal dicoba lagi sampai 5 kali di hari yang sama.

| Channel | Yang diisi |
| --- | --- |
| WhatsApp | API key perangkat [Wangsaf](https://docs.wangsaf.com), nomor atau ID grup (satu per baris) |
| Telegram | Token bot, chat ID (satu per baris) |
| Slack, Discord, Google Chat | Webhook URL |
| ntfy | Nama topik (satu per baris) |

API key, token, dan webhook tersimpan di `data/fins.db` tanpa enkripsi karena harus bisa dipakai lagi untuk mengirim. Nilainya tidak pernah ditampilkan kembali di aplikasi maupun MCP. Jaga file database dan cadangannya.

## Agen AI (MCP)

Fins punya server MCP di `/api/mcp` (Streamable HTTP, token Bearer). Buat atau cabut token di **Pengaturan > Akses agen AI**.

Untuk Hermes Agent, di mesin tempat Hermes berjalan:

```bash
hermes mcp add fins --url https://ALAMAT-FINS/api/mcp   # tempel token saat diminta
hermes mcp test fins
mkdir -p ~/.hermes/skills/finance
cp -r integrations/hermes/fins ~/.hermes/skills/finance/
```

Lalu buka sesi baru, atau ketik `/reload mcp`. Nama server harus `fins` karena skill-nya memakai awalan alat `mcp_fins_`.

Kalau lebih suka menulis konfigurasinya sendiri, simpan token sebagai `MCP_FINS_API_KEY` di `~/.hermes/.env`, lalu isi `~/.hermes/config.yaml`:

```yaml
mcp_servers:
  fins:
    url: "https://ALAMAT-FINS/api/mcp"
    headers:
      Authorization: "Bearer ${MCP_FINS_API_KEY}"
```

Semua data keuangan bisa dibaca, dicatat, diubah, dan dihapus lewat MCP. Akun, password, token, dan channel notifikasi hanya bisa diatur di aplikasi.

Token "Hanya baca" tidak mendapat alat untuk mencatat atau menghapus. Pakai HTTPS jika Hermes dan Fins tidak berada di mesin yang sama.

## Pengujian

```bash
npm run test:unit
npm run test:e2e
npm run typecheck
```

## Struktur

- `app/`: tampilan
- `public/`: ikon, manifest, dan service worker supaya aplikasi bisa dipasang
- `server/services/`: logika bisnis, menerima `db` dan `userId`
- `server/api/`: endpoint HTTP
- `server/db/`: skema SQLite
- `integrations/hermes/`: skill untuk Hermes Agent
- `shared/`: validasi, tipe, serta format uang dan tanggal
