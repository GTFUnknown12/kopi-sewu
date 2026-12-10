# Catatan Audit Fitur dan Responsif

Tanggal pemeriksaan: 10 Desember 2026

## Cakupan yang Diuji

- Halaman pelanggan: peta gerobak, filter status, katalog, dan pencarian menu.
- Portal staf mode pratinjau: kasir cepat, rekap batch, kategori menu, dan tata letak.
- Peta admin: pemilihan koordinat GPS/lokasi shift dan cakupan bounds peta melalui unit test.
- Ukuran viewport staf: 320, 360, 375, 390, 430, 768, dan 1280 px; halaman pelanggan juga diperiksa pada 320 dan 1440 px.

## Temuan dan Perbaikan

1. Pada viewport 320 dan 360 px, kolom grid portal staf mengikuti lebar minimum konten chip kategori yang dapat digulir. Akibatnya dokumen melebar dan navbar/isi tampak tidak sejajar dengan viewport. Kolom grid kini memakai `min-width: 0`; setelah perbaikan, lebar dokumen tidak melampaui viewport dan gutter navbar serta judul halaman sama.
2. Gerobak aktif tanpa GPS pertama sebelumnya dianggap tutup dan jatuh ke titik asal, padahal shift menyimpan lokasi pilihan staf. Status aktif kini tidak bergantung pada tersedianya GPS; koordinat lokasi pilihan staf dipakai sampai GPS tersedia.
3. Peta admin sebelumnya mengandalkan pencocokan nama lokasi dari ranking historis dan hanya meng-fit pin lokasi. Endpoint armada kini mengirim koordinat lokasi shift; marker admin memprioritaskan GPS, lalu lokasi shift, lalu fallback ranking. Bounds peta mencakup posisi gerobak aktif tanpa terus mengubah zoom jika seluruh marker masih terlihat.

## Hasil Verifikasi

- Build frontend berhasil. Build masih menampilkan peringatan chunk JavaScript >500 kB dan dynamic import yang tidak efektif; tidak disebabkan perubahan ini.
- 5 tes `backend/test/publicCarts.test.js` lulus.
- 3 tes `frontend/test/adminMap.test.js` lulus.
- Pemeriksaan sintaks backend berhasil.
- Interaksi filter peta dan pencarian menu pelanggan, serta tab mode/kategori portal staf berhasil diuji di browser. Tidak ada horizontal overflow pada ukuran yang dicantumkan.
- Suite backend penuh: 35 lulus, 10 gagal, 8 dilewati dari 53 tes. Enam kegagalan AI berasal dari keterbatasan parser `pg-mem` pada presisi `decimal(5,4)`; empat kegagalan `staffDaily` berasal dari casting `date` ke `text` yang tidak didukung `pg-mem`. Tes terkait lokasi publik yang gagal sebelumnya kini lulus.

## Batas Audit dan Catatan Data

- Alur yang memerlukan akun admin/staf tidak dapat diselesaikan end-to-end: portal pratinjau mendapat `401 Token tidak ditemukan` untuk endpoint menu/lokasi, sedangkan peta admin memerlukan sesi admin. Karena itu pembuatan shift, penyimpanan transaksi, dan perubahan admin belum diuji terhadap database melalui UI.
- Data yang tampil pada peta publik saat pemeriksaan memiliki satu GPS gerobak aktif di luar Batam, walaupun patokannya tertulis di Tiban. Periksa sumber GPS/perangkat atau data uji; perilaku posisi terakhir yang stale tetap dipertahankan sesuai rancangan, dengan penanda GPS stale.
