<p align="center"><img src="public/favicon.svg" alt="" width="72"></p>
<h1 align="center">Fins</h1>
<p align="center">Catatan keuangan pribadi yang berjalan di server sendiri.<br>Ringan, bisa dipasang di HP, dan semua datanya ada di satu file SQLite.</p>
<p align="center">
  <a href="https://github.com/sukristyan/fins-personal-finance-tracker/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/sukristyan/fins-personal-finance-tracker/actions/workflows/ci.yml/badge.svg?branch=master"></a>
  <a href="https://hub.docker.com/r/sukristyan/fins"><img alt="Docker Hub" src="https://img.shields.io/docker/v/sukristyan/fins?sort=semver&label=docker&color=14564a"></a>
  <img alt="Nuxt 4" src="https://img.shields.io/badge/Nuxt-4-14564a">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-14564a">
  <img alt="SQLite" src="https://img.shields.io/badge/SQLite-14564a">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-14564a">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-14564a">
  <a href="LICENSE"><img alt="Lisensi MIT" src="https://img.shields.io/badge/lisensi-MIT-14564a"></a>
</p>

![Dashboard Fins di laptop](docs/screenshots/desktop.jpg)

![Fins di HP: dashboard, catat transaksi, investasi, dan utang](docs/screenshots/mobile.jpg)

## Fitur

- **Dompet dan transaksi:** pemasukan, pengeluaran, dan transfer antar dompet, dengan jumlah sampai dua angka di belakang koma.
- **Budget dan target:** batas pengeluaran per kategori dengan peringatan, dan target tabungan dengan tenggat.
- **Tabungan dan investasi:** dicatat terpisah dari dompet, lengkap dengan untung ruginya.
- **Utang dan piutang:** mendukung tenor, jadi jadwal tagihan tiap bulan dibuat otomatis.
- **Transaksi berulang:** gaji, langganan, dan tagihan tercatat sendiri sesuai jadwal.
- **Notifikasi jatuh tempo:** lewat WhatsApp, Telegram, Slack, Discord, Google Chat, atau ntfy, dengan hari, jam, dan teks yang bebas.
- **Laporan dan CSV:** grafik per bulan dan per kategori, impor, dan ekspor.
- **Nyaman di HP:** bisa dipasang ke layar utama, tarik untuk memuat ulang, tema gelap, dan tombol untuk menyembunyikan nominal.
- **Khusus iPhone:** kunci dengan Face ID, dan catat lewat Siri atau aplikasi Pintasan.
- **Agen AI:** server MCP bawaan, supaya agen bisa membaca dan mencatat keuanganmu.
- **Banyak akun:** data tiap pengguna terpisah.

## Mulai

### Docker

```bash
docker run -d --name fins --restart unless-stopped -p 127.0.0.1:4009:3000 -v fins-data:/app/data sukristyan/fins:latest
```

Buka `http://localhost:4009`, lalu daftar. Image tersedia untuk `linux/amd64` dan `linux/arm64`, dengan tag tiap versi seperti `sukristyan/fins:v1.10.0`.

Dengan Docker Compose, database disimpan di folder `data`:

```bash
mkdir data && sudo chown 1003:1003 data   # sama dengan `user` di docker-compose.yml
docker compose up -d
```

Pendaftaran terbuka untuk siapa pun yang bisa membuka alamatnya.

### Tanpa Docker

Butuh Node 24 (lihat `.nvmrc`).

```bash
nvm use
npm install
npm run dev                      # pengembangan, http://localhost:3000

npm run build                    # produksi
node .output/server/index.mjs
```

Jika npm menahan skrip instalasi `better-sqlite3`, jalankan `npm install-scripts approve better-sqlite3 && npm rebuild better-sqlite3`.

### Pengaturan

| Variabel | Kegunaan |
| --- | --- |
| `FINS_DB_PATH` | Lokasi database. Bawaannya `data/fins.db`. |
| `FINS_TRUST_PROXY` | Isi `1` hanya bila ada reverse proxy yang selalu mengisi `X-Real-IP`; pembatas login memakainya untuk membedakan pengunjung. Di `docker-compose.yml` sudah menyala. |
| `FINS_COMMIT` | Commit yang ditampilkan di aplikasi, bila build dilakukan tanpa folder `.git`. |

Pakai HTTPS bila aplikasi diakses lewat internet; memasang aplikasi ke layar utama HP juga membutuhkannya. Reverse proxy di depannya harus meneruskan `Host` (atau `X-Forwarded-Host`) dan `X-Forwarded-Proto`.

## Data dan cadangan

Semua data ada di satu file, dibuat otomatis saat pertama dijalankan. Untuk mencadangkannya saat aplikasi berjalan:

```bash
sqlite3 data/fins.db ".backup 'cadangan.db'"
```

Jumlah uang disimpan dalam sen (Rp1 = 100). Perubahan struktur database dijalankan otomatis saat aplikasi menyala, dan sebelumnya dibuat salinan `fins.db.sebelum-<nama>` di folder yang sama. Untuk kembali ke versi aplikasi sebelum perubahan itu, pakai juga salinannya.

## Notifikasi

Pengingat jatuh tempo diatur di halaman **Notifikasi**: utang, piutang, tagihan berulang, dan pemasukan berulang, dengan jumlah hari, jam (WIB), dan teks yang bebas. Aplikasi mengecek tiap menit; pesan yang gagal dicoba lagi sampai 5 kali di hari yang sama.

| Channel | Yang diisi |
| --- | --- |
| WhatsApp | API key perangkat [Wangsaf](https://docs.wangsaf.com), nomor atau ID grup (satu per baris) |
| Telegram | Token bot, chat ID (satu per baris) |
| Slack, Discord, Google Chat | Webhook URL |
| ntfy | Nama topik (satu per baris) |

API key, token, dan webhook tersimpan di `data/fins.db` tanpa enkripsi karena harus bisa dipakai lagi untuk mengirim. Nilainya tidak pernah ditampilkan kembali di aplikasi maupun MCP. Jaga file database dan cadangannya.

## iPhone

**Kunci Face ID.** Aktifkan di **Pengaturan > Kunci Face ID**. Aplikasi terkunci lagi setelah ditinggal lebih dari 1 menit, dan selama terkunci server menolak memberi data ke sesi itu. Kalau Face ID gagal, iPhone menawarkan kode; pilihan terakhir adalah keluar dan masuk dengan password. Kuncinya adalah passkey, jadi butuh HTTPS dan Rantai Kunci iCloud.

**Pintasan.** Buka **Pengaturan > Pintasan iPhone** untuk mendapatkan URL, token, dan langkahnya. Endpoint-nya `/api/shortcuts`, selalu menjawab dengan teks biasa:

```bash
curl https://ALAMAT-FINS/api/shortcuts -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"jumlah": 25000, "catatan": "Kopi"}'
# Tercatat: pengeluaran Rp 25.000, Pengeluaran lain, Kopi. Saldo Tunai Rp 475.000.

curl "https://ALAMAT-FINS/api/shortcuts?isi=saldo" -H "Authorization: Bearer $TOKEN"
```

| Kolom | Isi |
| --- | --- |
| `jumlah` | Wajib. Angka, atau teks seperti `25.000` dan `Rp25.000,50` |
| `tipe` | `pengeluaran` (bawaan), `pemasukan`, atau `transfer` |
| `dompet`, `ke` | Nama dompet; bawaannya dompet pertama. `ke` hanya untuk transfer |
| `kategori` | Nama kategori; bawaannya "Pengeluaran lain" atau "Pemasukan lain" |
| `catatan` | Bebas |

`isi` untuk `GET`: `saldo`, `dompet`, `kategori`, atau `kategori-pemasukan` (satu nama per baris, untuk aksi Pilih dari Daftar).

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

## Pengembangan

```bash
npm run test:unit
npm run test:e2e
npm run typecheck
```

GitHub Actions menjalankan semuanya di tiap perubahan `master` dan pull request, lalu mem-build image, mencobanya, dan memindai celah keamanannya. Tag `vX.Y.Z` menerbitkan image ke Docker Hub untuk dua arsitektur; `latest` baru dipindah setelah image yang terbit terbukti jalan.

| Folder | Isi |
| --- | --- |
| `app/` | Tampilan |
| `server/api/` | Endpoint HTTP |
| `server/services/` | Logika bisnis, menerima `db` dan `userId` |
| `server/db/` | Skema dan migrasi SQLite |
| `shared/` | Validasi, tipe, serta format uang dan tanggal |
| `public/` | Ikon, manifest, dan service worker |
| `integrations/hermes/` | Skill untuk Hermes Agent |

## Kontribusi

Baca [CONTRIBUTING.md](CONTRIBUTING.md) sebelum membuka issue atau pull request.

## Lisensi

[MIT](LICENSE).

---

<p align="center">Copyright &copy; 2026. Galih Sukristyan Saputra<br><a href="https://github.com/sukristyan/fins-personal-finance-tracker">github.com/sukristyan/fins-personal-finance-tracker</a></p>
