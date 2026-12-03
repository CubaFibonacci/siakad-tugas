# SIAKAD — Sistem Informasi Akademik Berbasis RBAC

Aplikasi SIAKAD dengan 4 peran (**Admin, Dosen, Mahasiswa, Orang Tua**) dan
isolasi data ketat untuk mencegah **IDOR** (Insecure Direct Object Reference).

> **Status proyek: Tahap 4 selesai; database production Supabase aktif.**
> CRUD Admin & Dosen, halaman read-only Mahasiswa/Orang Tua, sesi server-side
> yang dapat dicabut, audit log, rate limiting login, dan security headers sudah
> berjalan. Semua API memakai validasi Zod strict, cek origin untuk mutasi, dan
> otorisasi ulang di server. Backend memakai **PostgreSQL** (Supabase untuk
> production, PostgreSQL lokal untuk development offline). Migrasi dan smoke
> test admin sudah berhasil; aplikasi masih dijalankan lokal dan belum
> di-hosting publik.

## 🛡️ Prinsip keamanan

1. **Tidak percaya `studentId` dari URL/body.** Setiap akses Orang Tua
   diverifikasi ulang di backend: `userId` dari sesi → `Parent.userId` → cek
   tabel `ParentStudent`. Bila tidak tertaut → **403 Forbidden**.
2. **Role dicek ulang ke database.** Klaim role di JWT tidak langsung dipercaya;
   role akun di database harus sama dengan role sesi.
3. **Data sensitif diminimalkan.** `nik` hanya boleh keluar untuk Admin,
   Mahasiswa pemilik data, atau Orang Tua yang terverifikasi.
4. **Tidak ada registrasi publik / self-linking.** Akun dan tautan orang tua–anak
   hanya dibuat oleh Admin.
5. **Cookie HttpOnly, bukan localStorage.** Token tidak dapat dibaca JavaScript
   di browser; `SameSite=Lax` mengurangi risiko CSRF.
6. **Password tidak pernah plaintext.** Hash bcrypt cost 12; login selalu
   menjalankan satu `bcrypt.compare` (termasuk saat email tidak ditemukan) untuk
   mengurangi kebocoran lewat timing.
7. **Kepemilikan record dicek di query.** Dosen hanya bisa mengubah/menghapus
   nilai dan catatan dengan `lecturerId` dari sesi. Record milik dosen lain
   menghasilkan **404**, bukan 403, agar keberadaannya tidak bocor.
8. **Input tidak dipercaya.** Zod strict menolak properti tambahan seperti
   `lecturerId`, `nilaiHuruf`, `role`, atau `id` yang dikirim client. Nilai
   huruf selalu dihitung server.
9. **Akun nonaktif tidak dapat login.** `User.isActive` diperiksa saat login dan
   pada setiap pembacaan sesi, sehingga akun yang dinonaktifkan langsung
   kehilangan akses meskipun token JWT belum kedaluwarsa.
10. **Sesi dapat dicabut.** JWT membawa klaim `sid` yang harus cocok dengan baris
    `UserSession` aktif. Logout, reset password/email, dan deaktivasi menandai
    sesi `revokedAt`; cookie lama tidak dapat dipakai lagi.
11. **Login dibatasi.** Maksimal 5 kegagalan per email dan 100 kegagalan per IP
    dalam 15 menit. Respons pembatasan memakai **429** + `Retry-After`.
12. **Jejak audit.** Login berhasil/gagal, logout, dan semua mutasi Admin/Dosen
    dicatat di `AuditLog` tanpa password, NIK, atau token.
13. **Header pertahanan.** `nosniff`, `X-Frame-Options: DENY`, CSP
    `frame-ancestors 'none'`, Referrer-Policy, Permissions-Policy, dan HSTS di
    production dipasang untuk seluruh rute.

## 🧰 Tech stack

- Next.js 16.5 (App Router, Cache Components) + TypeScript
- Tailwind CSS 4 + komponen neo-brutalist
- Prisma ORM 6.19 + PostgreSQL 17 / Supabase
- `jose` (JWT HS256), `zod` (validasi input), `bcryptjs` (password)
- `embedded-postgres` hanya untuk development lokal offline

## 🚀 Setup

Prasyarat: **Node.js 20.9+** dan npm.

```bash
npm install
```

Buat `.env` dari contoh:

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

```bash
# macOS/Linux
cp .env.example .env
```

Buat `AUTH_SECRET` acak minimal 32 byte:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

### Opsi A — Supabase (disarankan untuk deployment)

1. Buat project di [Supabase](https://supabase.com).
2. Buka **Project Settings → Database → Connection string**.
3. Isi `.env`:

```env
# Runtime aplikasi: transaction pooler (port 6543)
DATABASE_URL="postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=5&pool_timeout=20"

# Migrasi Prisma: direct/session connection (port 5432)
DIRECT_URL="postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres"

AUTH_SECRET="<hasil-perintah-di-atas>"
```

> Untuk server Node long-running (`next start`), `connection_limit=5` dan
> `pool_timeout=20` memberi ruang bagi query dashboard yang berjalan paralel.
> Untuk deployment serverless (mis. Vercel), turunkan ke `connection_limit=1`
> karena setiap instance hanya menangani sedikit request.

4. Terapkan migrasi:

```bash
npx prisma migrate deploy
```

5. Buat **satu admin awal** (jangan menyeed akun demo di production):

```powershell
$env:BOOTSTRAP_ADMIN_EMAIL="admin@kampus.ac.id"
$env:BOOTSTRAP_ADMIN_PASSWORD="password-kuat-minimal-12"
npm run admin:create
```

Skrip idempoten: aman dijalankan ulang, tidak menimpa akun yang sudah ada,
dan menolak email yang sudah terdaftar dengan role lain. Hapus kedua environment
variable tersebut setelah admin berhasil dibuat. Untuk staging/demo saja, data
contoh lengkap dapat diisi dengan `npm run db:seed`.

6. Jalankan aplikasi:

```bash
npm run build
npm run start
```

> Aplikasi ini **tidak memakai Supabase Auth maupun anon/service-role key**.
> Supabase dipakai sebagai PostgreSQL murni. Otorisasi dilakukan di lapisan
> aplikasi (proxy + Server Component + helper data), bukan mengandalkan RLS.
> Jangan pernah mengekspos `DATABASE_URL` ke browser.

### Opsi B — PostgreSQL lokal (offline)

Repo ini menyertakan binary PostgreSQL untuk development lewat
`embedded-postgres`. Cluster disimpan di `.local/pgdata` (di-ignore git).

```bash
npm run db:local:up      # init otomatis (sekali) + start + buat database
```

Salin URL yang dicetak ke `.env`:

```env
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:55432/siakad?schema=public"
DIRECT_URL="postgresql://postgres:postgres@127.0.0.1:55432/siakad?schema=public"
```

Lalu:

```bash
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Perintah lokal lain:

```bash
npm run db:local:status  # cek status cluster
npm run db:local:down    # hentikan cluster
```

> `.env` saat ini menunjuk ke PostgreSQL lokal (`127.0.0.1:55432`) karena
> kredensial Supabase belum tersedia. Untuk production, ganti `DATABASE_URL` dan
> `DIRECT_URL` dengan connection string Supabase, lalu jalankan
> `npx prisma migrate deploy` dan `npm run admin:create` (bukan seed demo).

### Perintah database

| Perintah | Fungsi |
| --- | --- |
| `npm run db:migrate` | Membuat/menerapkan migrasi Prisma (development) |
| `npm run db:seed` | Mengisi data demo (idempoten) |
| `npm run admin:create` | Membuat admin awal dari `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` |
| `npm run db:reset` | Reset database + migrasi + seed |
| `npm run db:studio` | Membuka Prisma Studio |
| `npm run db:generate` | Regenerasi Prisma Client |
| `npm run db:local:up` | Start PostgreSQL lokal + buat database |
| `npm run db:local:down` | Stop PostgreSQL lokal |
| `npm run db:local:status` | Cek status PostgreSQL lokal |

## 👤 Akun demo

Semua password **hanya untuk pengembangan lokal**. Jangan dipakai di production.

| Peran | Email | Password | Keterangan |
| --- | --- | --- | --- |
| Admin | `admin@siakad.test` | `Admin#2026` | Akses penuh & penautan anak |
| Dosen | `dosen@siakad.test` | `Dosen#2026` | Input nilai & catatan perilaku |
| Mahasiswa #1 | `mahasiswa1@siakad.test` | `Mhs1#2026` | **Anak dari ortu demo** |
| Mahasiswa #2 | `mahasiswa2@siakad.test` | `Mhs2#2026` | **Bukan anak ortu demo** |
| Orang Tua | `ortu@siakad.test` | `Ortu#2026` | Hanya tertaut ke mahasiswa #1 |

> Database production Supabase **tidak** memakai akun demo di atas. Admin
> production dibuat lewat `npm run admin:create`; kredensial sementaranya wajib
> diganti setelah login pertama.

## 🧭 Rute dan hak akses

| Rute | Akses | Perilaku |
| --- | --- | --- |
| `/` | Publik | Landing page |
| `/login` | Publik | Jika sudah login, diarahkan ke dashboard sesuai role |
| `/forbidden` | Publik | Halaman 403 |
| `/dashboard` | Semua role login | Diarahkan ke home role masing-masing |
| `/dashboard/admin` | `ADMIN` | Ringkasan seluruh data |
| `/dashboard/admin/pengguna` | `ADMIN` | CRUD pengguna, reset password, aktif/nonaktif |
| `/dashboard/admin/tautan` | `ADMIN` | Tambah/hapus relasi orang tua ↔ anak |
| `/dashboard/admin/akademik` | `ADMIN` | Rekap nilai, perilaku, NIK, dan akses ortu |
| `/dashboard/admin/audit` | `ADMIN` | Audit login dan seluruh mutasi data |
| `/dashboard/dosen` | `DOSEN` | Profil & ringkasan dosen |
| `/dashboard/dosen/mahasiswa` | `DOSEN` | Daftar mahasiswa (tanpa NIK) |
| `/dashboard/dosen/nilai` | `DOSEN` | CRUD nilai milik dosen yang login |
| `/dashboard/dosen/perilaku` | `DOSEN` | CRUD catatan perilaku milik dosen |
| `/dashboard/mahasiswa` | `MAHASISWA` | Profil & data pribadi |
| `/dashboard/mahasiswa/transkrip` | `MAHASISWA` | Transkrip sendiri (read-only) |
| `/dashboard/mahasiswa/perilaku` | `MAHASISWA` | Perilaku sendiri (read-only) |
| `/dashboard/ortu` | `ORTU` | Hanya anak yang tertaut |
| `/dashboard/ortu/nilai` | `ORTU` | Nilai anak; `?anak=` diverifikasi server |
| `/dashboard/ortu/perilaku` | `ORTU` | Perilaku anak; `?anak=` diverifikasi server |

Akses ke rute role lain dialihkan ke `/forbidden`. Request tanpa sesi
dialihkan ke `/login`.

### API Route Handlers

| Endpoint | Akses | Catatan |
| --- | --- | --- |
| `GET/POST /api/admin/users` | `ADMIN` | Daftar/cari & buat akun |
| `PATCH/DELETE /api/admin/users/[id]` | `ADMIN` | Ubah/hapus; role immutable |
| `GET/POST /api/admin/parent-links` | `ADMIN` | Daftar & buat tautan anak |
| `DELETE /api/admin/parent-links/[parentId]/[studentId]` | `ADMIN` | Hapus tautan |
| `GET /api/admin/audit` | `ADMIN` | Audit log + filter `action`, `q`, `limit` |
| `GET /api/dosen/students` | `DOSEN` | Daftar mahasiswa tanpa NIK |
| `GET/POST /api/dosen/grades` | `DOSEN` | Nilai dengan `lecturerId` dari sesi |
| `PATCH/DELETE /api/dosen/grades/[id]` | `DOSEN` | Hanya nilai milik sendiri |
| `GET/POST /api/dosen/behavior` | `DOSEN` | Catatan dengan `lecturerId` dari sesi |
| `PATCH/DELETE /api/dosen/behavior/[id]` | `DOSEN` | Hanya catatan milik sendiri |
| `GET /api/mahasiswa/grades` | `MAHASISWA` | `studentId` dari sesi |
| `GET /api/mahasiswa/behavior` | `MAHASISWA` | `studentId` dari sesi |
| `GET /api/ortu/children` | `ORTU` | Anak yang tertaut saja |
| `GET /api/ortu/children/[studentId]/grades` | `ORTU` | `verifyParentAccess` → 403 bila gagal |
| `GET /api/ortu/children/[studentId]/behavior` | `ORTU` | `verifyParentAccess` → 403 bila gagal |

Semua respons API memakai bentuk `{ data }` atau `{ error }`, header
`Cache-Control: private, no-store, max-age=0`, dan `Vary: Cookie`. Respons
rate limit menambahkan `Retry-After` dalam detik.

## 🔐 Model keamanan Tahap 2–4

### Lapisan pertahanan

1. **`src/proxy.ts`** — lapis pertama: verifikasi JWT, redirect login/role,
   hapus cookie rusak, dan set header `Cache-Control: no-store`,
   `Vary: Cookie`, `X-Robots-Tag: noindex`.
2. **Server Component** — `requireSessionUser()` / `requireRole()` membaca
   cookie, memverifikasi JWT, mencocokkan sesi ke `UserSession`, lalu
   mencocokkan user & role ke database.
3. **Route Handler** — `requireApiRole()` mengembalikan **401** tanpa sesi dan
   **403** bila role tidak diizinkan. Semua query data memakai identitas dari
   sesi, bukan dari URL/body.
4. **Helper data** — `verifyParentAccess(parentUserId, studentId)` wajib dipanggil
   sebelum data Orang Tua diambil. `parentUserId` **selalu** berasal dari sesi.
5. **Validasi input** — setiap mutasi memakai Zod strict dan cek origin.
6. **Audit & rate limit** — mutasi penting dan peristiwa auth dicatat ke
   `AuditLog`; kegagalan login dihitung di `LoginAttempt` sebelum bcrypt.

### Alur anti-IDOR

```ts
// parentUserId dari sesi terverifikasi — BUKAN dari URL/body
const allowed = await verifyParentAccess(session.userId, requestedStudentId);

if (!allowed) {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}
```

Helper mengembalikan `false` untuk semua kegagalan: input kosong, parent tidak
ditemukan, atau tautan `ParentStudent` tidak ada. Pemanggil wajib mengubahnya
menjadi **403**, bukan data kosong.

Halaman Orang Tua juga menerapkan aturan yang sama untuk parameter `?anak=`.
`resolveOrtuChild()` memanggil `verifyParentAccess()` sebelum data diambil; bila
gagal, halaman hanya menampilkan penolakan dan tautan kembali.

### Kepemilikan data Dosen

```ts
// lecturerId selalu dari sesi
const existing = await prisma.grade.findFirst({
  where: { id, lecturerId: session.lecturerId },
  select: { id: true },
});

if (!existing) return jsonError("Nilai tidak ditemukan.", 404);
```

Dosen tidak dapat melihat, mengubah, atau menghapus nilai/catatan milik dosen
lain. Record yang bukan miliknya menghasilkan **404** agar keberadaannya tidak
bocor.

### Validasi & CSRF pada API

- Schema strict menolak properti tambahan seperti `lecturerId`, `nilaiHuruf`,
  `role`, atau `id`.
- `nilaiHuruf` selalu dihitung server dari `nilaiAngka`.
- Mutasi (`POST`, `PATCH`, `DELETE`) menolak `Origin`/`Sec-Fetch-Site` lintas
  situs dengan **403**.
- Endpoint read-only Mahasiswa dan Orang Tua tidak mengekspor method tulis
  (respons **405**).
- Semua respons API memakai `Cache-Control: private, no-store, max-age=0` dan
  `Vary: Cookie`.

### Safeguard akun Admin

- Admin tidak dapat menonaktifkan atau menghapus akun sendiri.
- Admin terakhir yang aktif tidak dapat dinonaktifkan/dihapus.
- Role tidak dapat diubah setelah akun dibuat.
- Mahasiswa/Dosen dengan data akademik tidak dihapus (409); gunakan
  nonaktifkan. Orang Tua harus dilepas tautannya terlebih dahulu.
- Akun nonaktif ditolak saat login dan pada setiap pembacaan sesi, sehingga
  token lama kehilangan akses tanpa menunggu expiry.

### Detail sesi

- JWT HS256, issuer `siakad`, audience `siakad-web`, masa berlaku 8 jam.
- Payload hanya `sub` (user id), `role`, dan `sid` (ID sesi); tidak ada email,
  NIK, atau nama.
- `UserSession` menyimpan `expiresAt`, `revokedAt`, dan pemilik sesi. Setiap
  request memeriksa sesi ke database, sehingga role/user yang berubah langsung
  memengaruhi sesi.
- Logout mencabut `sid` aktif dan menghapus cookie. Cookie lama yang disimpan
  ulang menghasilkan **401** (API) atau diarahkan ke `/api/auth/clear-session`
  (halaman), bukan data.
- Reset password, perubahan email, dan deaktivasi mencabut seluruh sesi user.
  Jika Admin mengubah akunnya sendiri, sesi yang sedang dipakai dipertahankan.
- Cookie: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` di production.
- Login menolak request cross-origin (`Origin`/`Sec-Fetch-Site`) sebagai
  pertahanan CSRF ringan.
- Kegagalan login per email/IP disimpan maksimal 24 jam. IP disimpan sebagai
  hash SHA-256 dengan pepper `AUTH_SECRET`, bukan alamat mentah.
- Audit log menyimpan snapshot `actorEmail` agar tetap terbaca setelah akun
  dihapus; metadata hanya memuat nama field/ringkasan, bukan nilai sensitif.

### Audit log & rate limiting

- Aksi yang dicatat: login berhasil/gagal, logout, CRUD pengguna, penautan anak,
  serta create/update/delete nilai dan perilaku.
- Audit ditampilkan di `/dashboard/admin/audit` dan API `GET /api/admin/audit`.
  Filter tersedia untuk aksi, email aktor/ID entitas, dan jumlah baris.
- `LoginAttempt` membatasi **5 kegagalan/email** dan **100 kegagalan/IP** per
  15 menit. Percobaan yang diblokir tidak menambah baris baru.
- IP diambil dari `X-Forwarded-For`/`X-Real-IP`. Di production, pastikan reverse
  proxy menimpa header tersebut dari client agar tidak dapat dipalsukan.
- Baris `LoginAttempt` lebih lama dari 24 jam dibersihkan secara oportunistik;
  audit log tidak dihapus otomatis dan perlu kebijakan retensi terpisah.

### Uji IDOR manual

Login sebagai `ortu@siakad.test`, lalu coba akses data mahasiswa #2 lewat URL,
query `studentId`, atau `?anak=`. Respons API yang benar adalah **403
Forbidden**; halaman harus menampilkan penolakan dan tidak memuat data
mahasiswa #2.

## ✅ Verifikasi

```bash
npm run verify:stage1   # integritas seed & relasi
npm run verify:stage2   # JWT + anti-IDOR (unit)
```

Uji E2E Tahap 2 (login, proteksi rute, CSRF, logout, cookie tampering, isolasi
Orang Tua di HTML), Tahap 3 (CRUD Admin, penautan anak, kepemilikan Dosen,
read-only Mahasiswa, IDOR Orang Tua, akun nonaktif), dan Tahap 4 (security
headers, rate limit, audit, pencabutan sesi):

```bash
npm run build
npx next start -p 3100
npm run verify:auth
npm run verify:stage3
npm run verify:stage4
```

Ketiga skrip E2E default memanggil `http://127.0.0.1:3100`. Untuk port lain:

```powershell
$env:E2E_BASE_URL="http://127.0.0.1:3000"; npm run verify:stage4
```

`verify:stage3` dan `verify:stage4` membuat data uji berawalan `stage3.` /
`stage4.` lalu menghapusnya kembali. Audit log tetap tersimpan karena merupakan
jejak keamanan.

> Skrip `verify:stage1`–`verify:stage4` membutuhkan seed demo dan membuat data
> uji. Jalankan hanya di database lokal/staging, **jangan** di production.
> Verifikasi production cukup: login admin, buka dashboard, baca audit log,
> lalu logout.

## 🗂️ Struktur proyek

```text
prisma/
  schema.prisma             # model, enum, relasi (PostgreSQL)
  seed.ts                   # data demo idempoten
  migrations/               # riwayat migrasi SQL
prisma.config.ts            # konfigurasi Prisma (seed & datasource)
scripts/
  verify-stage1.ts          # verifikasi seed
  verify-stage2.ts          # verifikasi JWT + anti-IDOR
  verify-auth-e2e.mjs       # E2E HTTP autentikasi & isolasi
  verify-stage3-e2e.mjs     # E2E CRUD, kepemilikan, IDOR, akun nonaktif
  verify-stage4-e2e.mjs     # E2E headers, rate limit, audit, revocation
  create-admin.ts           # bootstrap satu admin production tanpa seed
  local-db.mjs              # start/stop PostgreSQL lokal
src/
  proxy.ts                  # proteksi rute (Next.js 16 proxy)
  app/
    page.tsx                # landing page neo-brutalist
    login/                  # halaman login
    forbidden/              # halaman 403
    dashboard/              # dashboard & halaman per role
    api/
      auth/                 # login, logout, clear-session
      admin/                # CRUD pengguna, tautan anak, audit
      dosen/                # mahasiswa, nilai, perilaku
      mahasiswa/            # nilai & perilaku sendiri
      ortu/                 # anak, nilai, perilaku (verified)
  components/
    admin/ dosen/ academic/ ortu/
    dashboard/              # shell, nav, header, stat card
    ui/                     # primitif neo-brutalist
  lib/
    api/                    # respons, request, error Prisma
    audit/                  # aksi & penulisan audit log
    auth/                   # JWT, session, rate limit, role, password
    client/                 # fetch API di browser
    data/                   # query baca khusus server
    security/               # verifyParentAccess, metadata request
    validation/             # skema Zod
    prisma.ts               # Prisma Client singleton
```

## 🧱 Ringkasan skema

- `User` — akun login; `role`: `ADMIN | DOSEN | MAHASISWA | ORTU`;
  `isActive` untuk menonaktifkan akses tanpa menghapus data
- `Student` — profil mahasiswa (`userId` unik, NIM unik, NIK unik)
- `Parent` — profil orang tua (`userId` unik)
- `ParentStudent` — pivot many-to-many, composite primary key
  `(parentId, studentId)` untuk mencegah tautan duplikat
- `Lecturer` — profil dosen (`userId` unik, NIDN unik)
- `Grade` — nilai; unik per `(studentId, mataKuliah, semester)`
- `BehaviorLog` — catatan perilaku; kategori `POSITIF | PELANGGARAN | CATATAN`
- `UserSession` — sesi server-side yang dirujuk klaim `sid`; mendukung
  pencabutan tanpa menunggu expiry JWT
- `AuditLog` — jejak auth & mutasi; aktor disimpan sebagai snapshot, relasi
  `actorId` menjadi null bila akun dihapus
- `LoginAttempt` — kegagalan login untuk rate limiting; email + hash IP

PostgreSQL memakai enum native. Validasi input API memakai Zod; aturan
kepemilikan tetap wajib dicek di server meskipun UI menyembunyikan tombol.

## 🗺️ Roadmap

- [x] **Tahap 1** — struktur proyek, skema Prisma, seed demo
- [x] **Tahap 2** — autentikasi, proxy proteksi role, helper
  `verifyParentAccess`, dashboard neo-brutalist
- [x] **Tahap 3** — CRUD Admin & Dosen, penautan anak, halaman nilai/perilaku
  untuk Mahasiswa dan Orang Tua, verifikasi E2E
- [x] **Tahap 4** — pengerasan production: rate limiting login, audit log,
  session revocation, security headers, verifikasi E2E
- [x] **Database Supabase** — migrasi, admin awal, dan smoke test production
- [ ] **Hosting aplikasi** — deploy Next.js ke Vercel/host lain + domain HTTPS

## ⚠️ Catatan production

- Ganti seluruh kredensial demo dan `AUTH_SECRET`.
- Jangan menjalankan `npm run db:seed` di production; skrip itu membuat akun
  demo dengan password yang diketahui publik. Gunakan `npm run admin:create`.
- Wajib HTTPS agar cookie `Secure` dan HSTS bekerja dengan aman.
- Jalankan di belakang reverse proxy yang menimpa `X-Forwarded-For` dan
  `X-Real-IP`; rate limit IP bergantung pada header tepercaya tersebut.
- Gunakan connection pooler Supabase untuk runtime dan direct/session connection
  untuk migrasi (`DIRECT_URL`).
- Untuk server Node long-running, gunakan `connection_limit=5&pool_timeout=20`.
  Untuk serverless, gunakan `connection_limit=1` per instance.
- Jangan pernah mengekspos `DATABASE_URL`, `DIRECT_URL`, atau `AUTH_SECRET` ke
  client. Semua variabel tersebut hanya boleh dibaca di server.
- Jangan menjalankan skrip E2E `verify:stage*` di production; skrip tersebut
  membutuhkan seed demo dan membuat data uji.
- Sediakan kebijakan retensi/arsip untuk `AuditLog`; baris `LoginAttempt` lama
  dibersihkan otomatis setelah 24 jam.
- File `.env` dan database lokal sudah dikecualikan dari git.

### Catatan audit dependensi

`npm audit` melaporkan 4 kerentanan high severity pada dependensi **Prisma CLI**
(`@prisma/config` → `deepmerge-ts` dan `effect`). Paket tersebut hanya dipakai
oleh tooling `prisma` yang merupakan `devDependency`, bukan oleh
`@prisma/client` pada jalur request aplikasi. Audit tetap menampilkannya karena
membaca lockfile; `npm ci --omit=dev` tidak memasang CLI tersebut.

Perbaikan resmi memerlukan Prisma 7, yang membawa perubahan breaking (driver
adapter dan lokasi generated client). Upgrade akan dipertimbangkan sebelum
deployment production. Untuk saat ini: jangan menjalankan Prisma CLI terhadap
file schema yang tidak tepercaya.
#   s i a k a d - t u g a s  
 