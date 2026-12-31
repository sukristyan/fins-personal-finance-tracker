<script setup lang="ts">
const iphone = useIphone()
const created = ref<[string, string][]>()
const { busy, error, run } = useAction()
const create = () => run(async () => {
  const { token } = await send<{ token: string }>('POST', '/api/tokens', { name: 'Pintasan iPhone', canWrite: true })
  created.value = [['URL', `${location.origin}/api/shortcuts`], ['Isi header Authorization', `Bearer ${token}`]]
  await refreshNuxtData()
})
</script>

<template>
  <section v-if="iphone" class="card flex flex-col gap-4 p-5">
    <div>
      <h2>Pintasan iPhone</h2>
      <p class="mt-1 text-sm text-muted">Catat pengeluaran lewat Siri, Ketuk Belakang, tombol Tindakan, atau ikon di layar utama, tanpa membuka Fins.</p>
    </div>
    <div v-if="created" role="status" class="flex flex-col gap-3 rounded-lg bg-sunken p-4 text-sm">
      <p class="font-semibold">Jangan tutup halaman ini sebelum pintasannya jadi. Token tidak akan ditampilkan lagi.</p>
      <CopyRows :rows="created" />
    </div>
    <button v-else type="button" class="btn btn-primary self-start" :disabled="busy" :aria-busy="busy" @click="create">Siapkan pintasan</button>
    <p v-if="error" role="alert" class="text-sm text-danger">{{ error }}</p>
    <details :open="!!created" class="text-sm">
      <summary class="min-h-11 content-center font-semibold">Cara membuat pintasannya</summary>
      <ol class="flex list-decimal flex-col gap-2 pt-1 pl-5">
        <li>Buka aplikasi Pintasan (Shortcuts), ketuk <strong>+</strong>, lalu beri nama, misalnya "Catat pengeluaran".</li>
        <li>Tambah aksi Minta Input (Ask for Input) dan pilih jenis Angka.</li>
        <li>Tambah aksi Dapatkan Konten URL (Get Contents of URL), lalu tempel URL di atas.</li>
        <li>Buka rincian aksinya. Metode: <strong>POST</strong>. Header: tambah <strong>Authorization</strong>, lalu tempel isinya.</li>
        <li>Isi permintaan: JSON. Tambah kolom Teks bernama <strong>jumlah</strong>, isinya hasil langkah 2.</li>
        <li>Tambah aksi Tampilkan Hasil (Show Result) atau Ucapkan Teks (Speak Text) dengan isi Konten URL.</li>
      </ol>
      <p class="mt-3 text-muted">Boleh ditambah kolom teks <strong>catatan</strong>, <strong>kategori</strong>, <strong>dompet</strong>, <strong>tipe</strong> (pengeluaran, pemasukan, transfer), dan <strong>ke</strong> (dompet tujuan transfer). Tanpa itu, dicatat sebagai pengeluaran dari dompet pertama. Untuk mengecek saldo, pakai URL dan header yang sama dengan metode <strong>GET</strong>.</p>
    </details>
  </section>
</template>
