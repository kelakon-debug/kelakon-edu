# Kelakon.edu — Personal SIS & Digital Wellbeing Workspace

Platform manajemen akademik mahasiswa yang terintegrasi dengan prinsip **Digital Wellbeing & SDG 3 (Good Health and Well-being)**.

## Struktur Monorepo
- `/frontend` — Antarmuka web statis (HTML, Tailwind CSS, Vanilla JS) dengan autentikasi Google OAuth 2.0.
- `/backend-gas/kelakon-gateway` — REST API Router (Google Apps Script) untuk verifikasi token OAuth, integrasi Google Drive/Calendar pribadi pengguna, dan mesin Smart Digest WhatsApp.
- `/backend-gas/kelakon-db-api` — Layanan CRUD database terpisah berbasis Google Sheets.

## Fitur Utama & Digital Wellbeing (SDG 3)
- **Academic Burnout Meter:** Indikator kepadatan jadwal kuliah dan tenggat tugas secara real-time.
- **Focus & Mindful Timer (Pomodoro 25/5) + Daily Stress Check-in:** Pengatur ritme belajar dan pencatat suasana hati harian.
- **Smart Digest & Quiet Hours:** Ringkasan jadwal harian terstruktur via WhatsApp (anti-FOMO & anti-notification fatigue).