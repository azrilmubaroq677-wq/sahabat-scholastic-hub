# Sahabat Scholastic Hub

Buatkan aplikasi web "SIAKAD" (Sistem Informasi Akademik) untuk sekolah di Indonesia. Seluruh antarmuka menggunakan Bahasa Indonesia. Target pengguna: sekolah yang masih mencatat data secara manual atau di Excel, jadi tampilannya harus sederhana, bersih, dan mudah dipahami oleh guru yang tidak terlalu melek teknologi.

## Peran Pengguna (Role)

1. Admin Sekolah: mengelola seluruh data dan pengaturan.

2. Guru: input nilai, presensi, dan melihat jadwal mengajar.

3. Siswa: melihat jadwal, nilai, rapor, dan riwayat kehadiran sendiri.

Gunakan login dengan email dan password, serta pembatasan akses berdasarkan role (Supabase Auth + Row Level Security).

## Fitur Tahap 1

1. Halaman login dan dashboard sesuai role.

2. Manajemen Data Master (khusus Admin):

   - Data siswa (NIS, NISN, nama, jenis kelamin, kelas, tanggal lahir, nama orang tua, kontak)

   - Data guru (NIP, nama, mata pelajaran yang diampu)

   - Data kelas dan mata pelajaran

   - Tahun ajaran dan semester

   - Fitur tambah, ubah, hapus, pencarian, dan filter

   - Impor data dari file Excel/CSV dan ekspor ke Excel

3. Dashboard Admin: ringkasan jumlah siswa, guru, kelas, dan grafik kehadiran 7 hari terakhir.

## Desain

- Gaya modern dan profesional: warna utama biru (kepercayaan) dengan aksen hijau, banyak ruang putih.

- Sidebar navigasi di sisi kiri (bisa dilipat), header dengan nama pengguna dan tombol keluar.

- Responsif: nyaman dipakai di HP dan laptop.

- Tabel dengan pagination, pencarian, dan status kosong (empty state) yang ramah.

- Gunakan komponen shadcn/ui dan ikon lucide-react.

## Teknis

- Frontend: React + TypeScript + Tailwind.

- Backend dan database: Supabase (tabel: profiles, students, teachers, classes, subjects, academic_years).

- Isi dengan data contoh (dummy) berbahasa Indonesia agar tampilan langsung terlihat hidup.

Mulai dengan fondasi di atas saja. Fitur jadwal, nilai, rapor, dan presensi akan saya minta di tahap berikutnya.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://sahabat-scholastic-hub.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8169d30a-fa79-535c-88c9-1e4ec960887e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
