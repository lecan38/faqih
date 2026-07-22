# WA Broadcast Manager Pro

Aplikasi manajemen pengiriman pesan massal (broadcast) WhatsApp yang sepenuhnya dibangun menggunakan **HTML, CSS, dan Vanilla JavaScript murni** (tanpa framework, tanpa build process, tanpa dependensi server). Semua data disimpan secara lokal menggunakan **LocalStorage**.

## 🚀 Fitur Utama

- **Offline-First & Local Storage**: Semua data kontak, template, histori, dan status tersimpan aman secara langsung di browser Anda menggunakan LocalStorage.
- **Auto WhatsApp Formatting**: Otomatis mengubah format nomor lokal (seperti `0812...`) menjadi format standar internasional WhatsApp (`62812...`).
- **Templating Dinamis**: Sesuaikan template pesan menggunakan variabel dinamis seperti `{nama}`, `{nomor}`, dan `{kategori}` yang akan terisi secara otomatis.
- **Auto Replace [Link Anda]**: Memasukkan tautan kustom di bagian input link akan secara otomatis mengganti placeholder `[Link Anda]` di dalam pesan.
- **Excel & CSV Import**: Impor data kontak massal dari file Excel (`.xlsx`) atau CSV dengan fitur pemetaan (mapping) kolom otomatis secara cerdas.
- **TXT Template Import**: Unggah file `.txt` untuk secara instan membuat template pesan baru tanpa perlu mengetik ulang.
- **Quota Control & Security**: Batas harian pengiriman pesan aman dan enkripsi dummy login multi-user (Admin & User Biasa).
- **Data Backup & Restore**: Unduh seluruh database lokal Anda dalam bentuk file JSON dan pulihkan kapan saja dengan satu klik.

---

## 📂 Struktur Folder

```text
/
├── index.html          # Gerbang utama, verifikasi otentikasi otomatis
├── login.html          # Halaman masuk (Demo: admin/admin, user/user)
├── dashboard.html      # Panel kendali utama dan seluruh fitur aplikasi
│
├── css/
│   ├── style.css       # Aturan desain visual & tema gelap "Cosmic Slate"
│   └── responsive.css  # Aturan tampilan responsif untuk mobile & tablet
│
├── js/
│   ├── app.js          # Controller aplikasi & event listener terpusat
│   ├── auth.js         # Pengendali otentikasi & kontrol hak akses (RBAC)
│   ├── storage.js      # Pengelola database lokal (LocalStorage)
│   ├── helper.js       # Utilitas pemformatan, parser template, & efek ripple
│   ├── dashboard.js    # Pengelola tampilan statistik & riwayat ringkas
│   ├── contact.js      # Operasi CRUD kontak & penyaringan cerdas
│   ├── template.js     # Operasi CRUD template & filter kategori
│   ├── broadcast.js    # Logika pengiriman pesan & validasi kuota harian
│   ├── history.js      # Logika pencatatan log pengiriman
│   ├── setting.js      # Utilitas backup, restore, ekspor Excel & reset data
│   ├── excel.js        # Parser file Excel (.xlsx) / CSV berbasis SheetJS
│   ├── txt.js          # Parser file teks (.txt) untuk template pesan
│   ├── toast.js        # Utilitas notifikasi pop-up dinamis
│   └── modal.js        # Logika transisi & interaksi modal popup
│
├── assets/
│   ├── logo.png        # Logo aplikasi (opsional)
│   └── avatar.png      # Gambar profil default (opsional)
│
└── README.md           # Dokumentasi teknis aplikasi
```

---

## 💻 Cara Menjalankan Secara Lokal

Sangat mudah! Karena aplikasi ini menggunakan Vanilla JS murni tanpa proses build:
1. Unduh atau salin seluruh isi folder ini.
2. Klik ganda pada file **`index.html`** di komputer Anda untuk langsung menjalankannya di peramban (browser) apa pun (Chrome, Edge, Firefox, Safari).
3. Anda **tidak perlu** menginstal Node.js, npm, atau menjalankan server lokal apa pun!

---

## ☁️ Cara Upload ke GitHub Pages

Aplikasi ini siap di-deploy secara langsung ke GitHub Pages tanpa perlu konfigurasi tambahan atau proses kompilasi (build steps):

1. Buat repositori baru di akun GitHub Anda (misal: `wa-broadcast-manager`).
2. Push seluruh file dan folder ke repositori tersebut:
   ```bash
   git init
   git add .
   git commit -m "First commit: WA Broadcast Manager"
   git remote add origin https://github.com/username/wa-broadcast-manager.git
   git branch -M main
   git push -u origin main
   ```
3. Di halaman repositori GitHub Anda, buka menu **Settings** > **Pages**.
4. Di bagian **Build and deployment**:
   - Source: pilih **Deploy from a branch**.
   - Branch: pilih **main** (atau `master`) dan folder **`/ (root)`**.
5. Klik **Save**.
6. Tunggu beberapa detik, dan aplikasi Anda akan langsung aktif pada tautan `https://username.github.io/wa-broadcast-manager/`!

---

## 🔑 Akun Demo Bawaan

Saat pertama kali dibuka, sistem akan otomatis menginisialisasi database lokal dengan akun bawaan berikut:

- **Administrator**
  - **Username**: `admin`
  - **Password**: `admin`
  - **Kelebihan**: Dapat mengelola multi-user (tambah/hapus user), melihat dan menyaring seluruh daftar kontak global, serta melakukan ekspor kontak.

- **User Biasa**
  - **Username**: `user`
  - **Password**: `user`
  - **Kelebihan**: Memiliki ruang penyimpanan kontak pribadi yang terisolasi dari pengguna biasa lainnya.

---

## 🛠️ Catatan Developer

- **Tanpa Framework & Bundler**: Kami dengan sengaja meniadakan React, TypeScript, Next.js, Webpack, Vite, atau Tailwind compiler di level produksi agar file sumber tetap bersih, sangat ringan, dan dapat langsung dibuka dari memori lokal (`file://`) tanpa kendala CORS modul.
- **Pustaka Pihak Ketiga**:
  - **SheetJS (XLSX)** dimuat melalui CDN yang andal di dalam `dashboard.html` untuk mengurusi parse excel secara klien murni.
