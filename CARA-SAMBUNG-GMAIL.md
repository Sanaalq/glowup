# Gmail App Password — langkah-langkah (sekali aja)

Tujuan: GlowUp bisa baca email notifikasi transaksi dari bank/e-wallet, biar
Money keisi otomatis tanpa kamu catat manual.

## Kenapa App Password, bukan password Gmail biasa?
Password Gmail asli kamu JANGAN dipakai di script. App Password itu password
khusus 16 huruf yang:
- cuma bisa dipakai buat baca/kirim email (IMAP/SMTP), nggak bisa login ke akun Google kamu
- bisa kamu hapus kapan aja tanpa ganti password utama
- kalau bocor, kerusakannya jauh lebih kecil

## Langkah 1 — Nyalain verifikasi 2 langkah (wajib, kalau belum)
App Password cuma muncul kalau verifikasi 2 langkah udah nyala.

1. Buka: https://myaccount.google.com/signinoptions/twosv
2. Klik "Get started" / "Mulai"
3. Masukin password Gmail kamu kalau diminta
4. Pilih cara verifikasi (paling gampang: nomor HP kamu, nanti dikirim kode SMS)
5. Masukin kodenya, selesai

Kalau halaman itu udah bilang "2-Step Verification is on", berarti udah nyala,
lanjut ke Langkah 2.

## Langkah 2 — Bikin App Password
1. Buka: https://myaccount.google.com/apppasswords
   (kalau diminta login lagi, login aja)
2. Di kolom nama, tulis: GlowUp
3. Klik "Create" / "Buat"
4. Muncul 16 huruf, biasanya ditampilkan 4-4-4-4 kayak: abcd efgh ijkl mnop
5. JANGAN tutup dulu jendelanya, lanjut Langkah 3

Kalau halaman apppasswords bilang nggak tersedia:
- berarti verifikasi 2 langkah belum nyala (ulangi Langkah 1), atau
- akunnya akun sekolah/kantor yang diblokir adminnya (pakai akun pribadi aja)

## Langkah 3 — Simpan ke file (JANGAN kirim ke chat)
1. Buka file ini di Notepad:
   C:\Users\USER\glow-up-tracker\glowup\.env.local
2. Isi dua baris ini:
   GMAIL_USER=emailkamu@gmail.com
   GMAIL_APP_PASSWORD=abcdefghijklmnop
   (16 huruf tadi, SPASINYA DIHAPUS, jadi nyambung semua)
3. Save, tutup Notepad

PENTING:
- Jangan pernah nempel App Password ini di chat, screenshot, atau kirim ke siapa pun.
- File .env.local udah masuk daftar yang nggak ikut ke-upload (.gitignore).
- Kalau suatu saat kamu mau matiin: buka halaman apppasswords, hapus "GlowUp".

## Langkah 4 — Bilang ke Sphinx
Cukup bilang "udah", nanti aku tes koneksinya. Aku nggak bakal lihat isi
passwordnya, cuma ngecek bisa login atau nggak.
