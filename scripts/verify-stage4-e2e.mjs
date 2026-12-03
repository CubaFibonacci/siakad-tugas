/**
 * Uji E2E Tahap 4: pengerasan production.
 *
 * Cakupan:
 * - security headers pada respons aplikasi
 * - rate limiting login (429 + Retry-After)
 * - audit log untuk auth dan mutasi Admin
 * - pencabutan sesi saat logout dan reset password
 * - isolasi endpoint audit ke ADMIN
 *
 * Prasyarat:
 *   npm run build
 *   npx next start -p 3100
 *   node scripts/verify-stage4-e2e.mjs
 *
 * Data uji dibuat dengan awalan `stage4.` lalu dihapus kembali di akhir.
 * Audit log sengaja tidak dihapus karena merupakan jejak permanen.
 */

const BASE = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3100";

const failures = [];

function check(label, condition, detail) {
  const icon = condition ? "✅" : "❌";
  console.log(`${icon} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!condition) failures.push(label);
}

function urlPath(response) {
  const location = response.headers.get("location");
  if (!location) return null;
  try {
    return new URL(location, BASE).pathname;
  } catch {
    return null;
  }
}

async function raw(
  path,
  { method = "GET", cookie, body, origin = null, headers = {} } = {},
) {
  const requestHeaders = new Headers(headers);
  if (cookie) requestHeaders.set("cookie", cookie);
  if (origin) requestHeaders.set("origin", origin);
  if (body !== undefined) {
    requestHeaders.set("content-type", "application/json");
  }

  return fetch(`${BASE}${path}`, {
    method,
    headers: requestHeaders,
    body:
      body === undefined
        ? undefined
        : typeof body === "string"
          ? body
          : JSON.stringify(body),
    redirect: "manual",
  });
}

async function json(path, options = {}) {
  const response = await raw(path, options);
  const data = await response.json().catch(() => null);
  return { response, data };
}

async function login(email, password) {
  const response = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: BASE,
    },
    body: JSON.stringify({ email, password }),
    redirect: "manual",
  });

  const data = await response.json().catch(() => null);
  const setCookies = response.headers.getSetCookie();
  const sessionCookie = setCookies.find((cookie) =>
    cookie.startsWith("siakad_session="),
  );

  return {
    response,
    data,
    cookie: sessionCookie ? sessionCookie.split(";")[0] : null,
  };
}

async function logout(cookie) {
  return fetch(`${BASE}/api/auth/logout`, {
    method: "POST",
    headers: { cookie, origin: BASE },
    redirect: "manual",
  });
}

async function main() {
  console.log(`🔎 E2E Tahap 4 terhadap ${BASE}\n`);

  const health = await raw("/login");
  check("Server dapat diakses", health.status === 200, `status=${health.status}`);
  if (health.status !== 200) {
    throw new Error(
      "Server belum berjalan. Jalankan `npm run build` lalu `npx next start -p 3100`.",
    );
  }

  const adminLogin = await login("admin@siakad.test", "Admin#2026");
  const dosenLogin = await login("dosen@siakad.test", "Dosen#2026");

  check("Login ADMIN berhasil", Boolean(adminLogin.cookie));
  check("Login DOSEN berhasil", Boolean(dosenLogin.cookie));

  const admin = adminLogin.cookie;
  const dosen = dosenLogin.cookie;

  if (!admin || !dosen) {
    throw new Error("Sesi inti gagal dibuat; verifikasi dihentikan.");
  }

  const stamp = Date.now();
  const suffix = Math.floor(Math.random() * 9000) + 1000;
  const tempStudentEmail = `stage4.mhs.${stamp}.${suffix}@siakad.test`;
  const tempStudentPassword = "Stage4Awal#2026";
  const tempStudentNewPassword = "Stage4Baru#2026";
  const tempStudentNim = `88${String(stamp).slice(-8)}${String(suffix).padStart(2, "0")}`;
  const tempStudentNik = `35${String(stamp).slice(-12)}${String(suffix).slice(-2)}`;
  let tempStudentUserId = null;

  async function cleanup() {
    if (!tempStudentUserId) return;
    try {
      await raw(`/api/admin/users/${tempStudentUserId}`, {
        method: "DELETE",
        cookie: admin,
        origin: BASE,
      });
    } catch {
      // Abaikan kegagalan cleanup.
    }
  }

  try {
    // ── 1. Security headers ───────────────────────────────────────────────
    console.log("\n— Security headers —");
    check(
      "X-Content-Type-Options: nosniff",
      health.headers.get("x-content-type-options") === "nosniff",
    );
    check(
      "X-Frame-Options: DENY",
      health.headers.get("x-frame-options") === "DENY",
    );
    check(
      "Referrer-Policy tersedia",
      health.headers.get("referrer-policy") ===
        "strict-origin-when-cross-origin",
    );
    check(
      "Permissions-Policy tersedia",
      /camera=\(\)/.test(health.headers.get("permissions-policy") ?? ""),
    );
    check(
      "CSP membatasi frame-ancestors dan object-src",
      /frame-ancestors 'none'/.test(
        health.headers.get("content-security-policy") ?? "",
      ) && /object-src 'none'/.test(
        health.headers.get("content-security-policy") ?? "",
      ),
    );
    check(
      "HSTS aktif pada build production",
      /max-age=63072000/.test(
        health.headers.get("strict-transport-security") ?? "",
      ),
    );
    check(
      "X-Powered-By tidak diekspos",
      health.headers.get("x-powered-by") === null,
    );

    // ── 2. Audit hanya untuk Admin ────────────────────────────────────────
    console.log("\n— Otorisasi audit log —");
    const auditAnonymous = await json("/api/admin/audit");
    check(
      "Audit tanpa sesi ditolak 401",
      auditAnonymous.response.status === 401,
      `status=${auditAnonymous.response.status}`,
    );

    const auditDosen = await json("/api/admin/audit", { cookie: dosen });
    check(
      "Audit oleh DOSEN ditolak 403",
      auditDosen.response.status === 403,
      `status=${auditDosen.response.status}`,
    );

    // ── 3. Rate limiting login ────────────────────────────────────────────
    console.log("\n— Rate limiting login —");
    const rateEmail = `stage4.rate.${stamp}.${suffix}@siakad.test`;
    const failedStatuses = [];

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const result = await login(rateEmail, `Salah#${attempt}2026`);
      failedStatuses.push(result.response.status);
    }

    check(
      "Lima percobaan gagal pertama tetap 401",
      failedStatuses.every((status) => status === 401),
      failedStatuses.join(", "),
    );

    const blocked = await login(rateEmail, "Salah#Terakhir2026");
    check(
      "Percobaan keenam untuk email yang sama ditolak 429",
      blocked.response.status === 429,
      `status=${blocked.response.status}`,
    );
    check(
      "Respons 429 menyertakan Retry-After yang valid",
      Number(blocked.response.headers.get("retry-after")) > 0 &&
        Number(blocked.response.headers.get("retry-after")) <= 900,
      `retry-after=${blocked.response.headers.get("retry-after")}`,
    );
    check(
      "Pesan 429 menjelaskan pembatasan",
      /terlalu banyak percobaan/i.test(blocked.data?.error ?? ""),
      blocked.data?.error,
    );

    const adminAfterLimit = await login("admin@siakad.test", "Admin#2026");
    check(
      "Email lain tetap dapat login setelah rate limit",
      adminAfterLimit.response.status === 200,
      `status=${adminAfterLimit.response.status}`,
    );

    // ── 4. Sesi dicabut saat logout ──────────────────────────────────────
    console.log("\n— Session revocation: logout —");
    const mahasiswaLogin = await login(
      "mahasiswa1@siakad.test",
      "Mhs1#2026",
    );
    check(
      "Mahasiswa dapat login",
      Boolean(mahasiswaLogin.cookie),
      `status=${mahasiswaLogin.response.status}`,
    );

    const beforeLogout = await json("/api/mahasiswa/grades", {
      cookie: mahasiswaLogin.cookie,
    });
    check(
      "Sesi mahasiswa valid sebelum logout (200)",
      beforeLogout.response.status === 200,
      `status=${beforeLogout.response.status}`,
    );

    const logoutResponse = await logout(mahasiswaLogin.cookie);
    check(
      "Logout mengalihkan 303 ke /login",
      logoutResponse.status === 303 && urlPath(logoutResponse) === "/login",
      `status=${logoutResponse.status}`,
    );

    const afterLogoutApi = await json("/api/mahasiswa/grades", {
      cookie: mahasiswaLogin.cookie,
    });
    check(
      "Cookie lama setelah logout ditolak 401",
      afterLogoutApi.response.status === 401,
      `status=${afterLogoutApi.response.status}`,
    );

    // ── 5. Reset password mencabut sesi lama ─────────────────────────────
    console.log("\n— Session revocation: reset password —");
    const created = await json("/api/admin/users", {
      method: "POST",
      cookie: admin,
      origin: BASE,
      body: {
        email: tempStudentEmail,
        password: tempStudentPassword,
        role: "MAHASISWA",
        nim: tempStudentNim,
        nik: tempStudentNik,
        nama: "Mahasiswa Uji Tahap 4",
        prodi: "Teknik Informatika",
        semester: 2,
      },
    });
    check(
      "Admin membuat mahasiswa uji → 201",
      created.response.status === 201,
      `status=${created.response.status} error=${created.data?.error ?? "-"}`,
    );
    tempStudentUserId = created.data?.data?.id ?? null;

    const tempLogin = await login(tempStudentEmail, tempStudentPassword);
    check(
      "Mahasiswa uji dapat login",
      tempLogin.response.status === 200 && Boolean(tempLogin.cookie),
      `status=${tempLogin.response.status}`,
    );

    const tempGradesBefore = await json("/api/mahasiswa/grades", {
      cookie: tempLogin.cookie,
    });
    check(
      "API mahasiswa dapat diakses sebelum reset (200)",
      tempGradesBefore.response.status === 200,
      `status=${tempGradesBefore.response.status}`,
    );

    const resetPassword = await json(
      `/api/admin/users/${tempStudentUserId}`,
      {
        method: "PATCH",
        cookie: admin,
        origin: BASE,
        body: { password: tempStudentNewPassword },
      },
    );
    check(
      "Admin mereset password mahasiswa → 200",
      resetPassword.response.status === 200,
      `status=${resetPassword.response.status}`,
    );

    const oldSessionAfterReset = await json("/api/mahasiswa/grades", {
      cookie: tempLogin.cookie,
    });
    check(
      "Sesi lama langsung tidak valid setelah reset password (401)",
      oldSessionAfterReset.response.status === 401,
      `status=${oldSessionAfterReset.response.status}`,
    );

    const oldPasswordLogin = await login(
      tempStudentEmail,
      tempStudentPassword,
    );
    check(
      "Password lama tidak dapat dipakai lagi (401)",
      oldPasswordLogin.response.status === 401,
      `status=${oldPasswordLogin.response.status}`,
    );

    const newPasswordLogin = await login(
      tempStudentEmail,
      tempStudentNewPassword,
    );
    check(
      "Password baru dapat dipakai login (200)",
      newPasswordLogin.response.status === 200 &&
        Boolean(newPasswordLogin.cookie),
      `status=${newPasswordLogin.response.status}`,
    );

    const deactivate = await json(`/api/admin/users/${tempStudentUserId}`, {
      method: "PATCH",
      cookie: admin,
      origin: BASE,
      body: { isActive: false },
    });
    check(
      "Admin menonaktifkan akun uji → 200",
      deactivate.response.status === 200,
      `status=${deactivate.response.status}`,
    );

    const sessionAfterDeactivate = await json("/api/mahasiswa/grades", {
      cookie: newPasswordLogin.cookie,
    });
    check(
      "Sesi akun nonaktif langsung ditolak 401",
      sessionAfterDeactivate.response.status === 401,
      `status=${sessionAfterDeactivate.response.status}`,
    );

    // ── 6. Audit log ─────────────────────────────────────────────────────
    console.log("\n— Audit log —");
    const audit = await json("/api/admin/audit?limit=200", { cookie: admin });
    const auditRows = Array.isArray(audit.data?.data) ? audit.data.data : [];
    const actions = new Set(auditRows.map((row) => row.action));

    check(
      "Admin dapat membaca audit log (200)",
      audit.response.status === 200,
      `status=${audit.response.status}`,
    );
    check(
      "Audit mencatat login berhasil, gagal, dan logout",
      actions.has("AUTH_LOGIN_SUCCESS") &&
        actions.has("AUTH_LOGIN_FAILED") &&
        actions.has("AUTH_LOGOUT"),
    );
    check(
      "Audit mencatat pembuatan dan perubahan pengguna",
      actions.has("USER_CREATE") && actions.has("USER_UPDATE"),
    );
    check(
      "Audit tidak membocorkan password, hash, atau NIK",
      !JSON.stringify(audit.data).includes(tempStudentPassword) &&
        !JSON.stringify(audit.data).includes(tempStudentNewPassword) &&
        !JSON.stringify(audit.data).includes("passwordHash") &&
        !JSON.stringify(audit.data).includes(tempStudentNik),
    );
    check(
      "Audit menampilkan aktor dan label aksi",
      auditRows.some(
        (row) =>
          row.actorEmail === "admin@siakad.test" &&
          typeof row.actionLabel === "string" &&
          row.actionLabel.length > 0,
      ),
    );

    const filteredAudit = await json(
      "/api/admin/audit?action=USER_CREATE&limit=10",
      { cookie: admin },
    );
    check(
      "Filter audit berdasarkan aksi bekerja",
      filteredAudit.response.status === 200 &&
        Array.isArray(filteredAudit.data?.data) &&
        filteredAudit.data.data.every((row) => row.action === "USER_CREATE"),
    );

    const invalidAuditFilter = await json(
      "/api/admin/audit?action=BUKAN_AKSI",
      { cookie: admin },
    );
    check(
      "Aksi audit tidak dikenal ditolak 400",
      invalidAuditFilter.response.status === 400,
      `status=${invalidAuditFilter.response.status}`,
    );

    const auditPage = await raw("/dashboard/admin/audit", { cookie: admin });
    const auditHtml = await auditPage.text();
    check(
      "Halaman audit Admin dapat dibuka",
      auditPage.status === 200 &&
        auditHtml.includes("Jejak aktivitas sistem"),
      `status=${auditPage.status}`,
    );
    check(
      "Halaman audit tidak mengirim password/NIK uji",
      !auditHtml.includes(tempStudentPassword) &&
        !auditHtml.includes(tempStudentNik),
    );
  } finally {
    await cleanup();
  }

  console.log("\n────────────────────────────────────────────");
  if (failures.length === 0) {
    console.log("✅ E2E Tahap 4 terverifikasi.");
  } else {
    console.error(`❌ ${failures.length} verifikasi gagal:`);
    for (const failure of failures) console.error(`   - ${failure}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("E2E gagal:", error);
  process.exitCode = 1;
});
