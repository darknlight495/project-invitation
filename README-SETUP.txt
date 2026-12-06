PROJECT INVITATION — GitHub Pages + Apps Script API + Google Sheets

STRUKTUR
- index.html: halaman undangan publik
- admin/index.html: login dan dashboard admin
- css/styles.css: stylesheet undangan dan admin
- assets/: gambar dan musik
- Code.gs: backend Apps Script API

PENTING: sebelum dipakai, lakukan konfigurasi berikut.

1) GOOGLE APPS SCRIPT
- Buat/buka Apps Script yang terhubung ke spreadsheet database.
- Ganti isi Code.gs dengan file Code.gs dari folder ini.
- Pastikan SPREADSHEET_ID di bagian atas Code.gs adalah ID Google Sheets yang benar.
- Apps Script > Project Settings > Script Properties:
  ADMIN_USERNAME = username admin pilihan Anda
  ADMIN_PASSWORD = password admin kuat (minimal 16 karakter).
- Jalankan setupDatabase() satu kali dari editor Apps Script, lalu berikan izin.
- Deploy > New deployment > Web app:
  Execute as: Me
  Who has access: Anyone
- Salin URL /exec hasil deployment.

2) HUBUNGKAN FRONTEND KE BACKEND
Di index.html dan admin/index.html, cari:
PASTE_APPS_SCRIPT_WEB_APP_URL_HERE
Ganti dengan URL /exec Apps Script tadi.
Pastikan kedua file menggunakan URL yang sama.

3) GOOGLE SHEETS
Tab yang dipakai: Settings, Guests, RSVP.
Pada tab Settings, isi key PUBLIC_URL dengan URL GitHub Pages, contoh:
https://USERNAME.github.io/REPOSITORY/
Jangan isi URL Apps Script sebagai PUBLIC_URL.
Pastikan header tab yang sudah ada tidak diubah.

4) GITHUB PAGES
- Upload seluruh isi folder ini ke repository GitHub (bukan folder pembungkusnya).
- Repository Settings > Pages > Deploy from a branch > main > /(root).
- Tunggu deployment selesai.
- Halaman undangan: https://USERNAME.github.io/REPOSITORY/?to=Nama%20Tamu&token=TOKEN
- Admin: https://USERNAME.github.io/REPOSITORY/admin/

5) CATATAN KEAMANAN
- Password tidak berada di GitHub atau Google Sheets; hanya Script Properties.
- Session admin berlaku 6 jam dan disimpan di localStorage browser.
- Backend dijalankan sebagai pemilik deployment sehingga spreadsheet dapat diakses.
- API ini menggunakan JSONP untuk menghindari masalah CORS lintas domain pada GitHub Pages.
- Jangan pernah membagikan URL spreadsheet atau password admin.
- Untuk keamanan lebih tinggi, hindari menggunakan password yang sama dengan akun Google.

6) ASSETS
Aset di folder assets disalin dari project yang Anda upload. Jika musik/foto sebelumnya memakai URL repository wedding-assets, URL itu masih dipertahankan pada Code.gs.
