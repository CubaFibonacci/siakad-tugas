/**
 * Uji E2E autentikasi, proteksi rute, dan isolasi data Orang Tua.
 *
 * Prasyarat: server SIAKAD berjalan dan database sudah di-seed.
 *   npm run build && npx next start -p 3100
 *   node scripts/verify-auth-e2e.mjs
 *
 * Tidak memakai browser: cookie dikelola manual agar setiap skenario
 * dapat diperiksa tanpa state yang saling memengaruhi.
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

function isSessionCookieCleared(cookie) {
  return (
    cookie.startsWith("siakad_session=") &&
    (/max-age=0/i.test(cookie) || /expires=thu, 01 jan 1970/i.test(cookie))
  );
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers);
  if (options.cookie) headers.set("cookie", options.cookie);

  return fetch(`${BASE}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body,
    redirect: "manual",
  });
}

async function login(email, password, extraHeaders = {}) {
  const response = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: BASE,
      ...extraHeaders,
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
    setCookies,
    cookie: sessionCookie ? sessionCookie.split(";")[0] : null,
  };
}

async function main() {
  console.log(`🔎 E2E autentikasi terhadap ${BASE}\n`);

  const health = await request("/login");
  check("Server dapat diakses dan /login terbuka", health.status === 200);

  // ── 1. Akses tanpa sesi ─────────────────────────────────────────────────
  console.log("\n— Tanpa sesi —");
  for (const path of [
    "/dashboard",
    "/dashboard/admin",
    "/dashboard/dosen",
    "/dashboard/mahasiswa",
    "/dashboard/ortu",
    "/dashboard/ortu/anak/apa-saja",
  ]) {
    const response = await request(path);
    check(
      `${path} dialihkan ke /login`,
      response.status === 307 && urlPath(response) === "/login",
      `status=${response.status} location=${urlPath(response)}`,
    );
  }

  const forbiddenPage = await request("/forbidden");
  check("/forbidden tetap dapat dibuka tanpa sesi", forbiddenPage.status === 200);

  // ── 2. Validasi & CSRF login ────────────────────────────────────────────
  console.log("\n— Login: validasi & CSRF —");
  const crossOrigin = await login(
    "admin@siakad.test",
    "Admin#2026",
    { origin: "https://evil.example" },
  );
  check(
    "Login cross-origin ditolak 403",
    crossOrigin.response.status === 403,
    `status=${crossOrigin.response.status}`,
  );
  check(
    "Login cross-origin tidak memasang cookie",
    crossOrigin.cookie === null,
  );

  const wrongPassword = await login("admin@siakad.test", "password-salah");
  check(
    "Password salah ditolak 401",
    wrongPassword.response.status === 401,
    `status=${wrongPassword.response.status}`,
  );
  check(
    "Pesan password salah seragam",
    wrongPassword.data?.error === "Email atau password salah.",
    JSON.stringify(wrongPassword.data),
  );
  check("Password salah tidak memasang cookie", wrongPassword.cookie === null);

  const unknownEmail = await login(
    `tidak-ada.${Date.now()}@siakad.test`,
    "Apa#Saja2026",
  );
  check(
    "Email tidak dikenal ditolak 401 dengan pesan sama",
    unknownEmail.response.status === 401 &&
      unknownEmail.data?.error === "Email atau password salah.",
  );

  const badPayload = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: BASE,
    },
    body: "{bukan-json",
    redirect: "manual",
  });
  check("Body JSON rusak ditolak 400", badPayload.status === 400);

  const invalidEmail = await login("bukan-email", "Apa#Saja2026");
  check("Format email tidak valid ditolak 400", invalidEmail.response.status === 400);

  // ── 3. Login tiap role ──────────────────────────────────────────────────
  console.log("\n— Login tiap role —");
  const accounts = [
    {
      role: "ADMIN",
      email: "admin@siakad.test",
      password: "Admin#2026",
      home: "/dashboard/admin",
      marker: "Pusat kendali akademik",
    },
    {
      role: "DOSEN",
      email: "dosen@siakad.test",
      password: "Dosen#2026",
      home: "/dashboard/dosen",
      marker: "Kewenangan Anda",
    },
    {
      role: "MAHASISWA",
      email: "mahasiswa1@siakad.test",
      password: "Mhs1#2026",
      home: "/dashboard/mahasiswa",
      marker: "Profil mahasiswa",
    },
    {
      role: "ORTU",
      email: "ortu@siakad.test",
      password: "Ortu#2026",
      home: "/dashboard/ortu",
      marker: "Akses terverifikasi",
    },
  ];

  const sessions = {};

  for (const account of accounts) {
    const result = await login(account.email, account.password);
    check(
      `${account.role}: login berhasil 200`,
      result.response.status === 200,
      `status=${result.response.status}`,
    );
    check(
      `${account.role}: redirect ke ${account.home}`,
      result.data?.redirectTo === account.home,
      String(result.data?.redirectTo),
    );

    const cookieHeader = result.setCookies.find((cookie) =>
      cookie.startsWith("siakad_session="),
    );
    check(`${account.role}: cookie sesi dipasang`, Boolean(cookieHeader));

    if (cookieHeader) {
      check(
        `${account.role}: cookie HttpOnly`,
        /httponly/i.test(cookieHeader),
      );
      check(
        `${account.role}: cookie SameSite=Lax`,
        /samesite=lax/i.test(cookieHeader),
      );
      check(
        `${account.role}: cookie Path=/`,
        /path=\//i.test(cookieHeader),
      );
      check(
        `${account.role}: cookie Secure (production)`,
        /secure/i.test(cookieHeader),
      );
    }

    sessions[account.role] = {
      ...account,
      cookie: result.cookie,
    };
  }

  // ── 4. Akses dashboard sesuai role ──────────────────────────────────────
  console.log("\n— Otorisasi rute per role —");
  for (const account of Object.values(sessions)) {
    if (!account.cookie) continue;

    const homeResponse = await request(account.home, {
      cookie: account.cookie,
    });
    const html = await homeResponse.text();

    check(
      `${account.role}: dashboard sendiri dapat diakses 200`,
      homeResponse.status === 200,
      `status=${homeResponse.status}`,
    );
    check(
      `${account.role}: halaman memuat penanda peran`,
      html.includes(account.marker),
    );
    check(
      `${account.role}: respons dashboard no-store`,
      /no-store/i.test(homeResponse.headers.get("cache-control") ?? ""),
    );
    check(
      `${account.role}: respons dashboard noindex`,
      /noindex/i.test(homeResponse.headers.get("x-robots-tag") ?? ""),
    );

    const indexResponse = await request("/dashboard", {
      cookie: account.cookie,
    });
    check(
      `${account.role}: /dashboard dialihkan ke home sendiri`,
      indexResponse.status === 307 && urlPath(indexResponse) === account.home,
      `status=${indexResponse.status} location=${urlPath(indexResponse)}`,
    );

    const loginWhileLoggedIn = await request("/login", {
      cookie: account.cookie,
    });
    check(
      `${account.role}: /login dialihkan ke home sendiri`,
      loginWhileLoggedIn.status === 307 &&
        urlPath(loginWhileLoggedIn) === account.home,
      `status=${loginWhileLoggedIn.status} location=${urlPath(loginWhileLoggedIn)}`,
    );
  }

  // ── 5. Cross-role harus 403 ─────────────────────────────────────────────
  console.log("\n— Cross-role (harus ditolak) —");
  const crossRoleCases = [
    ["ADMIN", "/dashboard/ortu"],
    ["ADMIN", "/dashboard/mahasiswa"],
    ["DOSEN", "/dashboard/admin"],
    ["DOSEN", "/dashboard/ortu"],
    ["MAHASISWA", "/dashboard/admin"],
    ["MAHASISWA", "/dashboard/dosen"],
    ["ORTU", "/dashboard/admin"],
    ["ORTU", "/dashboard/mahasiswa"],
    ["ORTU", "/dashboard/mahasiswa/2024010002"],
  ];

  for (const [role, path] of crossRoleCases) {
    const account = sessions[role];
    if (!account.cookie) continue;

    const response = await request(path, { cookie: account.cookie });
    check(
      `${role} → ${path} dialihkan ke /forbidden`,
      response.status === 307 && urlPath(response) === "/forbidden",
      `status=${response.status} location=${urlPath(response)}`,
    );
  }

  // ── 6. Isolasi data Orang Tua di HTML ───────────────────────────────────
  console.log("\n— Isolasi data Orang Tua —");
  const ortuCookie = sessions.ORTU.cookie;
  if (ortuCookie) {
    const ownChild = await request("/dashboard/ortu", { cookie: ortuCookie });
    const ownHtml = await ownChild.text();

    check(
      "Dashboard ortu menampilkan anak tertaut (Andi Pratama)",
      ownHtml.includes("Andi Pratama"),
    );
    check(
      "Dashboard ortu TIDAK memuat mahasiswa lain (Siti Nurhaliza)",
      !ownHtml.includes("Siti Nurhaliza"),
    );
    check(
      "Dashboard ortu TIDAK memuat NIK mahasiswa lain",
      !ownHtml.includes("3201014805060002"),
    );

    const tamperedQuery = await request(
      "/dashboard/ortu?studentId=2024010002&studentId=cm-tidak-ada",
      { cookie: ortuCookie },
    );
    const tamperedHtml = await tamperedQuery.text();
    check(
      "Query studentId palsu tidak membocorkan data mahasiswa lain",
      tamperedQuery.status === 200 &&
        !tamperedHtml.includes("Siti Nurhaliza") &&
        !tamperedHtml.includes("3201014805060002"),
    );
  }

  // ── 7. Cookie tampering ─────────────────────────────────────────────────
  console.log("\n— Cookie tampering —");
  const adminCookie = sessions.ADMIN.cookie;
  if (adminCookie) {
    const tampered = `${adminCookie.slice(0, -6)}abcdef`;
    const response = await request("/dashboard/admin", { cookie: tampered });

    check(
      "Cookie dengan signature diubah ditolak ke /login",
      response.status === 307 && urlPath(response) === "/login",
      `status=${response.status} location=${urlPath(response)}`,
    );

    const setCookies = response.headers.getSetCookie();
    check(
      "Cookie tidak valid dihapus oleh proxy",
      setCookies.some(isSessionCookieCleared),
    );
  }

  // ── 8. Logout ───────────────────────────────────────────────────────────
  console.log("\n— Logout —");
  if (adminCookie) {
    const logout = await fetch(`${BASE}/api/auth/logout`, {
      method: "POST",
      headers: { cookie: adminCookie, origin: BASE },
      redirect: "manual",
    });

    check(
      "Logout mengalihkan 303 ke /login",
      logout.status === 303 && urlPath(logout) === "/login",
      `status=${logout.status} location=${urlPath(logout)}`,
    );
    check(
      "Logout menghapus cookie sesi",
      logout.headers.getSetCookie().some(isSessionCookieCleared),
    );

    const afterLogout = await request("/dashboard/admin");
    check(
      "Setelah logout, request tanpa cookie dialihkan ke /login",
      afterLogout.status === 307 && urlPath(afterLogout) === "/login",
      `status=${afterLogout.status} location=${urlPath(afterLogout)}`,
    );

    const revokedApi = await request("/api/admin/users", {
      cookie: adminCookie,
    });
    check(
      "Cookie lama setelah logout ditolak API (401)",
      revokedApi.status === 401,
      `status=${revokedApi.status}`,
    );

    const revokedPage = await request("/dashboard/admin", {
      cookie: adminCookie,
    });
    const revokedHtml = await revokedPage.text();
    const revokedRedirected =
      revokedPage.status === 307 &&
      urlPath(revokedPage) === "/api/auth/clear-session";
    const revokedStreamed =
      revokedPage.status === 200 &&
      revokedHtml.includes("/api/auth/clear-session");
    check(
      "Cookie lama setelah logout tidak menampilkan data dashboard",
      (revokedRedirected || revokedStreamed) &&
        !revokedHtml.includes("Pusat kendali akademik"),
      `status=${revokedPage.status} location=${urlPath(revokedPage)}`,
    );
  }

  const crossOriginLogout = await fetch(`${BASE}/api/auth/logout`, {
    method: "POST",
    headers: { origin: "https://evil.example" },
    redirect: "manual",
  });
  check(
    "Logout cross-origin ditolak 403",
    crossOriginLogout.status === 403,
    `status=${crossOriginLogout.status}`,
  );

  console.log("\n────────────────────────────────────────────");
  if (failures.length === 0) {
    console.log("✅ E2E autentikasi & isolasi akses terverifikasi.");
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
