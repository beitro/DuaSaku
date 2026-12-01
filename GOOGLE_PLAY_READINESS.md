# Google Play Readiness — DuaSaku

## Status Ringkas
App: DuaSaku (com.duasaku.couplefinance), version 1.0.0 (versionCode 1), Expo SDK 58, AAB via EAS production profile.

## Status implementasi
- [x] Privacy Policy URL publik (`https://duasaku-api.vercel.app/privacy`) — deployed dan terverifikasi.
- [x] Account Deletion (wajib Google Play): endpoint backend `DELETE /api/auth/account` & `POST /api/auth/delete-account`, halaman web `vercel-public/delete-account.html`, dan tombol **Hapus Akun** di UI Settings sudah dibuat.
- [x] Hapus cleartext traffic (plugin withCleartextTraffic dihapus dari app.json).
- [x] AAB production diperoleh dari EAS, build FINISHED, commit terverifikasi.
- [x] Target SDK 36 / compile SDK 37 dikonfigurasi dan manifest prebuild terverifikasi.
- [x] Asset listing dasar dibuat: icon 512x512, feature graphic 1024x500, teks listing.

## Bloker Play Console / akun pemilik
- [ ] Keystore Android dan signing dibuat/diperiksa lewat Play App Signing.
- [x] Login Expo terverifikasi untuk akun owner beitro.
- [ ] Google Play service account key (google-play-key.json) untuk eas submit.
- [ ] Screenshot ponsel minimal dua belum tersedia dari perangkat nyata.
- [ ] Content rating questionnaire di Play Console.
- [ ] Data safety form (kamera, jaringan, penyimpanan).
- [ ] Target audience & content declarations.

## Permission Audit
- INTERNET, ACCESS_NETWORK_STATE: ok.
- CAMERA: perlu justification (scan struk). Pastikan hanya dipakai saat scan.
- READ/WRITE_EXTERNAL_STORAGE (maxSdk 32): ok untuk Android <= 12.
- SYSTEM_ALERT_WINDOW: sebaiknya dihapus jika tidak dipakai overlay; cek Expo modules.
- Cleartext: dihapus.

## Build
- Preview APK: eas build --profile preview --platform android
- Production AAB: eas build --profile production --platform android
- Submit: eas submit --profile production --platform android

## Catatan
- Cleartext plugin dihapus; rebuild diperlukan agar manifest baru.
- Privacy policy URL placeholder perlu diganti dengan halaman nyata.
