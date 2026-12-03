/**
 * Uji E2E Tahap 3: CRUD Admin, penautan anak, kepemilikan data Dosen,
 * read-only Mahasiswa, isolasi Orang Tua, CSRF, dan akun nonaktif.
 *
 * Prasyarat:
 *   npm run build
 *   npx next start -p 3100
 *   node scripts/verify-stage3-e2e.mjs
 *
 * Data uji dibuat dengan awalan `stage3.` lalu dihapus kembali di akhir.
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

async function main() {
  console.log(`🔎 E2E Tahap 3 terhadap ${BASE}\n`);

  const health = await raw("/login");
  check("Server dapat diakses", health.status === 200, `status=${health.status}`);
  if (health.status !== 200) {
    throw new Error(
      "Server belum berjalan. Jalankan `npm run build` lalu `npx next start -p 3100`.",
    );
  }

  // ── Sesi semua peran ────────────────────────────────────────────────────
  const adminLogin = await login("admin@siakad.test", "Admin#2026");
  const dosenLogin = await login("dosen@siakad.test", "Dosen#2026");
  const mhs1Login = await login("mahasiswa1@siakad.test", "Mhs1#2026");
  const mhs2Login = await login("mahasiswa2@siakad.test", "Mhs2#2026");
  const ortuLogin = await login("ortu@siakad.test", "Ortu#2026");

  check("Login ADMIN berhasil", Boolean(adminLogin.cookie));
  check("Login DOSEN berhasil", Boolean(dosenLogin.cookie));
  check("Login MAHASISWA #1 berhasil", Boolean(mhs1Login.cookie));
  check("Login MAHASISWA #2 berhasil", Boolean(mhs2Login.cookie));
  check("Login ORTU berhasil", Boolean(ortuLogin.cookie));

  if (!adminLogin.cookie || !dosenLogin.cookie) {
    throw new Error("Sesi inti gagal dibuat; verifikasi dihentikan.");
  }

  const admin = adminLogin.cookie;
  const dosen = dosenLogin.cookie;
  const mhs1 = mhs1Login.cookie;
  const mhs2 = mhs2Login.cookie;
  const ortu = ortuLogin.cookie;

  const stamp = Date.now();
  const suffix = Math.floor(Math.random() * 9000) + 1000;
  const tempStudentEmail = `stage3.mhs.${stamp}.${suffix}@siakad.test`;
  const tempStudentPassword = "Stage3Mhs#2026";
  const tempStudentNim = `77${String(stamp).slice(-8)}`;
  const tempStudentNik = `33${String(stamp).slice(-12)}${String(suffix).slice(-2)}`;
  const tempParentEmail = `stage3.ortu.${stamp}.${suffix}@siakad.test`;
  const tempParentPassword = "Stage3Ortu#2026";

  let tempStudentUserId = null;
  let tempStudentId = null;
  let tempParentUserId = null;
  let tempParentId = null;
  let tempGradeId = null;
  let tempBehaviorId = null;
  let linkCreated = false;

  async function cleanup() {
    const safe = async (path, cookie) => {
      if (!cookie) return;
      try {
        await raw(path, { method: "DELETE", cookie, origin: BASE });
      } catch {
        // Abaikan kegagalan cleanup.
      }
    };

    if (tempGradeId) await safe(`/api/dosen/grades/${tempGradeId}`, dosen);
    if (tempBehaviorId) {
      await safe(`/api/dosen/behavior/${tempBehaviorId}`, dosen);
    }
    if (linkCreated && tempParentId && tempStudentId) {
      await safe(
        `/api/admin/parent-links/${tempParentId}/${tempStudentId}`,
        admin,
      );
    }
    if (tempParentUserId) {
      await safe(`/api/admin/users/${tempParentUserId}`, admin);
    }
    if (tempStudentUserId) {
      await safe(`/api/admin/users/${tempStudentUserId}`, admin);
    }
  }

  try {
    // ── 1. Admin: daftar & CRUD pengguna ──────────────────────────────────
    console.log("\n— Admin: pengguna —");

    const userList = await json("/api/admin/users", { cookie: admin });
    check("GET /api/admin/users → 200", userList.response.status === 200);
    check(
      "Daftar pengguna menyertakan NIK untuk Admin",
      Array.isArray(userList.data?.data) &&
        userList.data.data.some(
          (user) => user.student?.nik === "3201012501050001",
        ),
    );
    check(
      "Daftar pengguna tidak membocorkan passwordHash",
      !JSON.stringify(userList.data).includes("passwordHash"),
    );
    check(
      "Respons API memakai Cache-Control no-store",
      /no-store/i.test(userList.response.headers.get("cache-control") ?? ""),
    );

    const seedStudent1 = userList.data?.data?.find(
      (user) => user.student?.nim === "2024010001",
    );
    const seedStudent2 = userList.data?.data?.find(
      (user) => user.student?.nim === "2024010002",
    );
    const seedDosen = userList.data?.data?.find(
      (user) => user.email === "dosen@siakad.test",
    );
    const seedAdmin = userList.data?.data?.find(
      (user) => user.email === "admin@siakad.test",
    );

    check(
      "Seed menemukan mahasiswa #1, #2, dosen, dan admin",
      Boolean(seedStudent1?.student?.id) &&
        Boolean(seedStudent2?.student?.id) &&
        Boolean(seedDosen?.id) &&
        Boolean(seedAdmin?.id),
    );

    const filtered = await json("/api/admin/users?q=2024010002", {
      cookie: admin,
    });
    check(
      "Filter pengguna berdasarkan NIM bekerja",
      filtered.response.status === 200 &&
        filtered.data?.data?.length === 1 &&
        filtered.data.data[0].student?.nim === "2024010002",
    );

    const createStudentBody = {
      email: tempStudentEmail,
      password: tempStudentPassword,
      role: "MAHASISWA",
      nim: tempStudentNim,
      nik: tempStudentNik,
      nama: "Mahasiswa Uji Tahap 3",
      prodi: "Teknik Informatika",
      semester: 3,
    };

    const createdStudent = await json("/api/admin/users", {
      method: "POST",
      cookie: admin,
      origin: BASE,
      body: createStudentBody,
    });
    check(
      "Admin membuat mahasiswa baru → 201",
      createdStudent.response.status === 201,
      `status=${createdStudent.response.status} error=${createdStudent.data?.error ?? "-"}`,
    );
    tempStudentUserId = createdStudent.data?.data?.id ?? null;

    const duplicateUser = await json("/api/admin/users", {
      method: "POST",
      cookie: admin,
      origin: BASE,
      body: createStudentBody,
    });
    check(
      "Email/NIM/NIK duplikat ditolak 409",
      duplicateUser.response.status === 409,
      `status=${duplicateUser.response.status}`,
    );

    const strictUser = await json("/api/admin/users", {
      method: "POST",
      cookie: admin,
      origin: BASE,
      body: {
        email: `stage3.strict.${stamp}@siakad.test`,
        password: tempStudentPassword,
        role: "MAHASISWA",
        nim: `78${String(stamp).slice(-8)}`,
        nik: `34${String(stamp).slice(-12)}${String(suffix).slice(-2)}`,
        nama: "Strict Test",
        prodi: "Teknik Informatika",
        semester: 3,
        lecturerId: "tidak-boleh",
      },
    });
    check(
      "Properti tambahan pada create user ditolak 400",
      strictUser.response.status === 400,
      `status=${strictUser.response.status}`,
    );

    const afterCreate = await json("/api/admin/users", { cookie: admin });
    const tempStudent = afterCreate.data?.data?.find(
      (user) => user.email === tempStudentEmail,
    );
    tempStudentId = tempStudent?.student?.id ?? null;
    check(
      "Mahasiswa baru muncul di daftar dengan profil Student",
      Boolean(tempStudentId) && tempStudent?.student?.nik === tempStudentNik,
    );

    const updateStudent = await json(
      `/api/admin/users/${tempStudentUserId}`,
      {
        method: "PATCH",
        cookie: admin,
        origin: BASE,
        body: { nama: "Mahasiswa Uji Diperbarui", semester: 4 },
      },
    );
    check(
      "Admin mengubah profil mahasiswa → 200",
      updateStudent.response.status === 200,
      `status=${updateStudent.response.status}`,
    );

    const afterUpdate = await json("/api/admin/users", { cookie: admin });
    const updatedStudent = afterUpdate.data?.data?.find(
      (user) => user.email === tempStudentEmail,
    );
    check(
      "Perubahan nama dan semester tersimpan",
      updatedStudent?.student?.nama === "Mahasiswa Uji Diperbarui" &&
        updatedStudent?.student?.semester === 4,
    );

    const roleChangeAttempt = await json(
      `/api/admin/users/${tempStudentUserId}`,
      {
        method: "PATCH",
        cookie: admin,
        origin: BASE,
        body: { role: "ADMIN" },
      },
    );
    check(
      "Perubahan role dari client ditolak 400",
      roleChangeAttempt.response.status === 400,
      `status=${roleChangeAttempt.response.status}`,
    );

    const tempStudentLogin = await login(
      tempStudentEmail,
      tempStudentPassword,
    );
    check(
      "Mahasiswa baru dapat login setelah dibuat",
      tempStudentLogin.response.status === 200 &&
        Boolean(tempStudentLogin.cookie),
    );

    const deactivate = await json(`/api/admin/users/${tempStudentUserId}`, {
      method: "PATCH",
      cookie: admin,
      origin: BASE,
      body: { isActive: false },
    });
    check(
      "Admin menonaktifkan akun → 200",
      deactivate.response.status === 200,
      `status=${deactivate.response.status}`,
    );

    const inactiveLogin = await login(tempStudentEmail, tempStudentPassword);
    check(
      "Akun nonaktif tidak dapat login (401)",
      inactiveLogin.response.status === 401 &&
        inactiveLogin.data?.error === "Email atau password salah.",
      `status=${inactiveLogin.response.status}`,
    );
    check(
      "Login akun nonaktif tidak memasang cookie",
      inactiveLogin.cookie === null,
    );

    const sessionAfterDeactivate = await raw("/dashboard/mahasiswa/transkrip", {
      cookie: tempStudentLogin.cookie ?? "",
    });
    const sessionAfterDeactivateHtml = await sessionAfterDeactivate.text();
    const deactivateRedirected =
      sessionAfterDeactivate.status === 307 &&
      urlPath(sessionAfterDeactivate) === "/api/auth/clear-session";
    // Next.js 16 dapat melakukan redirect streaming: status 200 dengan
    // instruksi NEXT_REDIRECT di body. Yang penting: data tidak dikirim.
    const deactivateStreamed =
      sessionAfterDeactivate.status === 200 &&
      sessionAfterDeactivateHtml.includes("/api/auth/clear-session");
    check(
      "Sesi lama akun nonaktif diarahkan ke clear-session tanpa data",
      (deactivateRedirected || deactivateStreamed) &&
        !sessionAfterDeactivateHtml.includes(tempStudentNim) &&
        !sessionAfterDeactivateHtml.includes("Mahasiswa Uji Diperbarui"),
      `status=${sessionAfterDeactivate.status} location=${urlPath(sessionAfterDeactivate)}`,
    );

    const reactivate = await json(`/api/admin/users/${tempStudentUserId}`, {
      method: "PATCH",
      cookie: admin,
      origin: BASE,
      body: { isActive: true },
    });
    check(
      "Admin mengaktifkan kembali akun → 200",
      reactivate.response.status === 200,
    );

    const reactivatedLogin = await login(
      tempStudentEmail,
      tempStudentPassword,
    );
    check(
      "Akun yang diaktifkan kembali dapat login",
      reactivatedLogin.response.status === 200 &&
        Boolean(reactivatedLogin.cookie),
    );

    const selfDeactivate = await json(`/api/admin/users/${seedAdmin.id}`, {
      method: "PATCH",
      cookie: admin,
      origin: BASE,
      body: { isActive: false },
    });
    check(
      "Admin tidak dapat menonaktifkan akun sendiri (400)",
      selfDeactivate.response.status === 400,
      `status=${selfDeactivate.response.status}`,
    );

    const selfDelete = await json(`/api/admin/users/${seedAdmin.id}`, {
      method: "DELETE",
      cookie: admin,
      origin: BASE,
    });
    check(
      "Admin tidak dapat menghapus akun sendiri (400)",
      selfDelete.response.status === 400,
      `status=${selfDelete.response.status}`,
    );

    const deleteLecturer = await json(`/api/admin/users/${seedDosen.id}`, {
      method: "DELETE",
      cookie: admin,
      origin: BASE,
    });
    check(
      "Dosen dengan data akademik tidak dihapus (409)",
      deleteLecturer.response.status === 409,
      `status=${deleteLecturer.response.status}`,
    );

    const csrfCreate = await json("/api/admin/users", {
      method: "POST",
      cookie: admin,
      origin: "https://evil.example",
      body: {
        email: `stage3.csrf.${stamp}@siakad.test`,
        password: "Csrf#2026",
        role: "ADMIN",
      },
    });
    check(
      "Create user cross-origin ditolak 403",
      csrfCreate.response.status === 403,
      `status=${csrfCreate.response.status}`,
    );

    // ── 2. Admin: tautan anak & verifikasi Orang Tua ──────────────────────
    console.log("\n— Admin: tautan anak & isolasi ORTU —");

    const createdParent = await json("/api/admin/users", {
      method: "POST",
      cookie: admin,
      origin: BASE,
      body: {
        email: tempParentEmail,
        password: tempParentPassword,
        role: "ORTU",
        nama: "Orang Tua Uji Tahap 3",
        noHp: "081298765432",
      },
    });
    check(
      "Admin membuat akun orang tua → 201",
      createdParent.response.status === 201,
      `status=${createdParent.response.status}`,
    );
    tempParentUserId = createdParent.data?.data?.id ?? null;

    const afterParentCreate = await json("/api/admin/users", {
      cookie: admin,
    });
    const tempParent = afterParentCreate.data?.data?.find(
      (user) => user.email === tempParentEmail,
    );
    tempParentId = tempParent?.parent?.id ?? null;
    check(
      "Orang tua baru memiliki profil Parent",
      Boolean(tempParentId),
    );

    const createLink = await json("/api/admin/parent-links", {
      method: "POST",
      cookie: admin,
      origin: BASE,
      body: { parentId: tempParentId, studentId: tempStudentId },
    });
    check(
      "Admin menautkan orang tua ↔ mahasiswa → 201",
      createLink.response.status === 201,
      `status=${createLink.response.status}`,
    );
    linkCreated = createLink.response.status === 201;

    const duplicateLink = await json("/api/admin/parent-links", {
      method: "POST",
      cookie: admin,
      origin: BASE,
      body: { parentId: tempParentId, studentId: tempStudentId },
    });
    check(
      "Tautan duplikat ditolak 409",
      duplicateLink.response.status === 409,
      `status=${duplicateLink.response.status}`,
    );

    const linkList = await json("/api/admin/parent-links", { cookie: admin });
    const linkedParent = linkList.data?.data?.parents?.find(
      (parent) => parent.id === tempParentId,
    );
    check(
      "GET /api/admin/parent-links menampilkan tautan baru",
      linkList.response.status === 200 &&
        linkedParent?.children?.some(
          (child) => child.studentId === tempStudentId,
        ) === true,
    );

    const tempParentLogin = await login(
      tempParentEmail,
      tempParentPassword,
    );
    check(
      "Orang tua baru dapat login",
      tempParentLogin.response.status === 200 &&
        Boolean(tempParentLogin.cookie),
    );
    const tempOrtu = tempParentLogin.cookie;

    const tempChildren = await json("/api/ortu/children", {
      cookie: tempOrtu,
    });
    check(
      "Orang tua hanya melihat anak yang ditautkan",
      tempChildren.response.status === 200 &&
        tempChildren.data?.data?.length === 1 &&
        tempChildren.data.data[0].id === tempStudentId,
    );

    const tempGradesOwn = await json(
      `/api/ortu/children/${tempStudentId}/grades`,
      { cookie: tempOrtu },
    );
    check(
      "Orang tua dapat membaca nilai anak tertaut → 200",
      tempGradesOwn.response.status === 200,
      `status=${tempGradesOwn.response.status}`,
    );

    const tempBehaviorOwn = await json(
      `/api/ortu/children/${tempStudentId}/behavior`,
      { cookie: tempOrtu },
    );
    check(
      "Orang tua dapat membaca perilaku anak tertaut → 200",
      tempBehaviorOwn.response.status === 200,
      `status=${tempBehaviorOwn.response.status}`,
    );

    for (const type of ["grades", "behavior"]) {
      const idor = await json(
        `/api/ortu/children/${seedStudent2.student.id}/${type}`,
        { cookie: tempOrtu },
      );
      check(
        `IDOR ${type}: anak lain ditolak 403`,
        idor.response.status === 403,
        `status=${idor.response.status}`,
      );
    }

    const idorRandom = await json(
      "/api/ortu/children/cm-tidak-ada/grades",
      { cookie: tempOrtu },
    );
    check(
      "IDOR: studentId tidak dikenal ditolak 403",
      idorRandom.response.status === 403,
    );

    const deleteLinkedParent = await json(
      `/api/admin/users/${tempParentUserId}`,
      { method: "DELETE", cookie: admin, origin: BASE },
    );
    check(
      "Orang tua dengan tautan anak tidak dapat dihapus (409)",
      deleteLinkedParent.response.status === 409,
      `status=${deleteLinkedParent.response.status}`,
    );

    const removeLink = await json(
      `/api/admin/parent-links/${tempParentId}/${tempStudentId}`,
      { method: "DELETE", cookie: admin, origin: BASE },
    );
    check(
      "Admin menghapus tautan anak → 200",
      removeLink.response.status === 200,
      `status=${removeLink.response.status}`,
    );
    linkCreated = false;

    const gradesAfterUnlink = await json(
      `/api/ortu/children/${tempStudentId}/grades`,
      { cookie: tempOrtu },
    );
    check(
      "Setelah tautan dihapus, akses orang tua langsung 403",
      gradesAfterUnlink.response.status === 403,
      `status=${gradesAfterUnlink.response.status}`,
    );

    const removeLinkAgain = await json(
      `/api/admin/parent-links/${tempParentId}/${tempStudentId}`,
      { method: "DELETE", cookie: admin, origin: BASE },
    );
    check(
      "Menghapus tautan yang tidak ada → 404",
      removeLinkAgain.response.status === 404,
    );

    const deleteParent = await json(`/api/admin/users/${tempParentUserId}`, {
      method: "DELETE",
      cookie: admin,
      origin: BASE,
    });
    check(
      "Orang tua tanpa tautan dapat dihapus → 200",
      deleteParent.response.status === 200,
      `status=${deleteParent.response.status}`,
    );
    tempParentUserId = null;

    const deletedParentSession = await json("/api/ortu/children", {
      cookie: tempOrtu,
    });
    check(
      "Sesi orang tua yang dihapus tidak lagi valid (401)",
      deletedParentSession.response.status === 401,
      `status=${deletedParentSession.response.status}`,
    );

    const deleteStudent = await json(`/api/admin/users/${tempStudentUserId}`, {
      method: "DELETE",
      cookie: admin,
      origin: BASE,
    });
    check(
      "Mahasiswa tanpa data akademik dapat dihapus → 200",
      deleteStudent.response.status === 200,
      `status=${deleteStudent.response.status}`,
    );
    tempStudentUserId = null;

    // ── 3. Dosen: kepemilikan nilai & perilaku ────────────────────────────
    console.log("\n— Dosen: kepemilikan data —");

    const dosenStudents = await json("/api/dosen/students", { cookie: dosen });
    check(
      "Dosen melihat daftar mahasiswa → 200",
      dosenStudents.response.status === 200 &&
        Array.isArray(dosenStudents.data?.data),
    );
    check(
      "Endpoint dosen tidak membocorkan NIK",
      !JSON.stringify(dosenStudents.data).includes('"nik"'),
    );

    const dosenGrades = await json("/api/dosen/grades", { cookie: dosen });
    check(
      "Dosen hanya menerima nilai miliknya",
      dosenGrades.response.status === 200 &&
        dosenGrades.data.data.length > 0 &&
        dosenGrades.data.data.every(
          (grade) => grade.lecturerNama === "Dr. Rina Kusuma, M.Kom.",
        ),
    );

    const dosenBehavior = await json("/api/dosen/behavior", { cookie: dosen });
    check(
      "Dosen hanya menerima catatan perilaku miliknya",
      dosenBehavior.response.status === 200 &&
        dosenBehavior.data.data.length > 0 &&
        dosenBehavior.data.data.every(
          (log) => log.lecturerNama === "Dr. Rina Kusuma, M.Kom.",
        ),
    );

    const courseName = `Uji Tahap 3 ${stamp}`;
    const createGrade = await json("/api/dosen/grades", {
      method: "POST",
      cookie: dosen,
      origin: BASE,
      body: {
        studentId: seedStudent1.student.id,
        mataKuliah: courseName,
        nilaiAngka: 88,
        semester: 3,
      },
    });
    check(
      "Dosen membuat nilai → 201",
      createGrade.response.status === 201,
      `status=${createGrade.response.status}`,
    );
    tempGradeId = createGrade.data?.data?.id ?? null;
    check(
      "Nilai huruf dihitung server (88 → A)",
      createGrade.data?.data?.nilaiHuruf === "A",
      String(createGrade.data?.data?.nilaiHuruf),
    );

    const forbiddenGradeField = await json("/api/dosen/grades", {
      method: "POST",
      cookie: dosen,
      origin: BASE,
      body: {
        studentId: seedStudent1.student.id,
        mataKuliah: `${courseName} huruf`,
        nilaiAngka: 80,
        nilaiHuruf: "A",
        semester: 3,
      },
    });
    check(
      "Client tidak boleh mengirim nilaiHuruf (400)",
      forbiddenGradeField.response.status === 400,
      `status=${forbiddenGradeField.response.status}`,
    );

    const forbiddenLecturerField = await json("/api/dosen/grades", {
      method: "POST",
      cookie: dosen,
      origin: BASE,
      body: {
        studentId: seedStudent1.student.id,
        lecturerId: "dosen-lain",
        mataKuliah: `${courseName} dosen`,
        nilaiAngka: 80,
        semester: 3,
      },
    });
    check(
      "Client tidak boleh mengirim lecturerId (400)",
      forbiddenLecturerField.response.status === 400,
      `status=${forbiddenLecturerField.response.status}`,
    );

    const updateGrade = await json(`/api/dosen/grades/${tempGradeId}`, {
      method: "PATCH",
      cookie: dosen,
      origin: BASE,
      body: { nilaiAngka: 79 },
    });
    check(
      "Dosen mengubah nilai miliknya → 200",
      updateGrade.response.status === 200 &&
        updateGrade.data?.data?.nilaiHuruf === "B+",
      `status=${updateGrade.response.status} huruf=${updateGrade.data?.data?.nilaiHuruf}`,
    );

    const updateGradeLeak = await json(`/api/dosen/grades/${tempGradeId}`, {
      method: "PATCH",
      cookie: dosen,
      origin: BASE,
      body: { nilaiAngka: 80, nilaiHuruf: "A" },
    });
    check(
      "PATCH nilai dengan nilaiHuruf ditolak 400",
      updateGradeLeak.response.status === 400,
    );

    const csrfGrade = await json("/api/dosen/grades", {
      method: "POST",
      cookie: dosen,
      origin: "https://evil.example",
      body: {
        studentId: seedStudent1.student.id,
        mataKuliah: `${courseName} csrf`,
        nilaiAngka: 90,
        semester: 3,
      },
    });
    check(
      "Create nilai cross-origin ditolak 403",
      csrfGrade.response.status === 403,
      `status=${csrfGrade.response.status}`,
    );

    const deleteGrade = await json(`/api/dosen/grades/${tempGradeId}`, {
      method: "DELETE",
      cookie: dosen,
      origin: BASE,
    });
    check(
      "Dosen menghapus nilai miliknya → 200",
      deleteGrade.response.status === 200,
      `status=${deleteGrade.response.status}`,
    );
    tempGradeId = null;

    const deleteGradeAgain = await json(
      `/api/dosen/grades/${createGrade.data?.data?.id}`,
      { method: "DELETE", cookie: dosen, origin: BASE },
    );
    check(
      "Menghapus nilai yang sama dua kali → 404",
      deleteGradeAgain.response.status === 404,
    );

    const createBehavior = await json("/api/dosen/behavior", {
      method: "POST",
      cookie: dosen,
      origin: BASE,
      body: {
        studentId: seedStudent1.student.id,
        tanggal: new Date().toISOString(),
        kategori: "CATATAN",
        deskripsi: `Catatan uji tahap 3 ${stamp}`,
      },
    });
    check(
      "Dosen membuat catatan perilaku → 201",
      createBehavior.response.status === 201,
      `status=${createBehavior.response.status}`,
    );
    tempBehaviorId = createBehavior.data?.data?.id ?? null;

    const updateBehavior = await json(
      `/api/dosen/behavior/${tempBehaviorId}`,
      {
        method: "PATCH",
        cookie: dosen,
        origin: BASE,
        body: { kategori: "POSITIF" },
      },
    );
    check(
      "Dosen mengubah catatan miliknya → 200",
      updateBehavior.response.status === 200 &&
        updateBehavior.data?.data?.kategori === "POSITIF",
      `status=${updateBehavior.response.status}`,
    );

    const deleteBehavior = await json(
      `/api/dosen/behavior/${tempBehaviorId}`,
      { method: "DELETE", cookie: dosen, origin: BASE },
    );
    check(
      "Dosen menghapus catatan miliknya → 200",
      deleteBehavior.response.status === 200,
    );
    tempBehaviorId = null;

    const dosenAdminAccess = await json("/api/admin/users", { cookie: dosen });
    check(
      "Dosen tidak dapat mengakses API Admin (403)",
      dosenAdminAccess.response.status === 403,
      `status=${dosenAdminAccess.response.status}`,
    );

    // ── 4. Mahasiswa: read-only & data dari sesi ──────────────────────────
    console.log("\n— Mahasiswa: read-only —");

    const mhsGrades = await json("/api/mahasiswa/grades", { cookie: mhs1 });
    check(
      "Mahasiswa membaca nilai sendiri → 200",
      mhsGrades.response.status === 200 &&
        mhsGrades.data.data.length > 0,
    );
    check(
      "Nilai mahasiswa #1 hanya memuat NIM sendiri",
      mhsGrades.data.data.every(
        (grade) => grade.studentNim === "2024010001",
      ),
    );

    const mhsGradesTampered = await json(
      `/api/mahasiswa/grades?studentId=${seedStudent2.student.id}`,
      { cookie: mhs1 },
    );
    check(
      "Query studentId tidak mengubah cakupan data mahasiswa",
      mhsGradesTampered.response.status === 200 &&
        mhsGradesTampered.data.data.every(
          (grade) => grade.studentNim === "2024010001",
        ),
    );

    const mhsBehavior = await json("/api/mahasiswa/behavior", {
      cookie: mhs1,
    });
    check(
      "Mahasiswa membaca perilaku sendiri → 200",
      mhsBehavior.response.status === 200 &&
        mhsBehavior.data.data.length > 0 &&
        mhsBehavior.data.data.every(
          (log) => log.studentNim === "2024010001",
        ),
    );

    for (const method of ["POST", "PATCH", "DELETE"]) {
      const writeAttempt = await json("/api/mahasiswa/grades", {
        method,
        cookie: mhs1,
        origin: BASE,
        body: method === "POST" ? { nilaiAngka: 100 } : undefined,
      });
      check(
        `Mahasiswa tidak dapat ${method} nilai (405)`,
        writeAttempt.response.status === 405,
        `status=${writeAttempt.response.status}`,
      );
    }

    const mhsDosenAccess = await json("/api/dosen/students", {
      cookie: mhs1,
    });
    check(
      "Mahasiswa tidak dapat mengakses API Dosen (403)",
      mhsDosenAccess.response.status === 403,
    );

    const mhsOrtuAccess = await json("/api/ortu/children", { cookie: mhs1 });
    check(
      "Mahasiswa tidak dapat mengakses API Orang Tua (403)",
      mhsOrtuAccess.response.status === 403,
    );

    // ── 5. Orang Tua demo: isolasi ketat ──────────────────────────────────
    console.log("\n— Orang Tua: isolasi data —");

    const ortuChildren = await json("/api/ortu/children", { cookie: ortu });
    check(
      "Orang tua demo hanya memiliki satu anak",
      ortuChildren.response.status === 200 &&
        ortuChildren.data.data.length === 1 &&
        ortuChildren.data.data[0].id === seedStudent1.student.id,
    );
    check(
      "Daftar anak tidak memuat mahasiswa lain",
      !JSON.stringify(ortuChildren.data).includes("Siti Nurhaliza"),
    );

    const ortuOwnGrades = await json(
      `/api/ortu/children/${seedStudent1.student.id}/grades`,
      { cookie: ortu },
    );
    check(
      "Orang tua membaca nilai anak tertaut → 200",
      ortuOwnGrades.response.status === 200 &&
        ortuOwnGrades.data.data.length > 0,
    );

    const ortuOtherGrades = await json(
      `/api/ortu/children/${seedStudent2.student.id}/grades`,
      { cookie: ortu },
    );
    check(
      "Orang tua membaca nilai anak lain → 403",
      ortuOtherGrades.response.status === 403,
      `status=${ortuOtherGrades.response.status}`,
    );

    const ortuOwnBehavior = await json(
      `/api/ortu/children/${seedStudent1.student.id}/behavior`,
      { cookie: ortu },
    );
    check(
      "Orang tua membaca perilaku anak tertaut → 200",
      ortuOwnBehavior.response.status === 200 &&
        ortuOwnBehavior.data.data.length > 0,
    );

    const ortuOtherBehavior = await json(
      `/api/ortu/children/${seedStudent2.student.id}/behavior`,
      { cookie: ortu },
    );
    check(
      "Orang tua membaca perilaku anak lain → 403",
      ortuOtherBehavior.response.status === 403,
      `status=${ortuOtherBehavior.response.status}`,
    );

    const ortuPageOwn = await raw(
      `/dashboard/ortu/nilai?anak=${seedStudent1.student.id}`,
      { cookie: ortu },
    );
    const ortuPageOwnHtml = await ortuPageOwn.text();
    check(
      "Halaman nilai ortu menampilkan anak tertaut",
      ortuPageOwn.status === 200 && ortuPageOwnHtml.includes("Andi Pratama"),
    );
    check(
      "Halaman nilai ortu tidak memuat anak lain",
      !ortuPageOwnHtml.includes("Siti Nurhaliza"),
    );

    const ortuPageTampered = await raw(
      `/dashboard/ortu/nilai?anak=${seedStudent2.student.id}`,
      { cookie: ortu },
    );
    const ortuPageTamperedHtml = await ortuPageTampered.text();
    check(
      "Halaman nilai dengan ?anak anak lain menampilkan penolakan",
      ortuPageTampered.status === 200 &&
        ortuPageTamperedHtml.includes("Akses ke mahasiswa ini ditolak"),
    );
    check(
      "Halaman nilai yang ditolak tidak membocorkan data anak lain",
      !ortuPageTamperedHtml.includes("Siti Nurhaliza") &&
        !ortuPageTamperedHtml.includes("3201014805060002"),
    );

    const ortuPageBehaviorTampered = await raw(
      `/dashboard/ortu/perilaku?anak=${seedStudent2.student.id}`,
      { cookie: ortu },
    );
    const ortuPageBehaviorHtml = await ortuPageBehaviorTampered.text();
    check(
      "Halaman perilaku dengan ?anak anak lain ditolak",
      ortuPageBehaviorTampered.status === 200 &&
        ortuPageBehaviorHtml.includes("Akses ke mahasiswa ini ditolak") &&
        !ortuPageBehaviorHtml.includes("Siti Nurhaliza"),
    );

    const ortuCrossRole = await raw("/dashboard/mahasiswa", { cookie: ortu });
    check(
      "Orang tua dialihkan ke /forbidden saat membuka rute mahasiswa",
      ortuCrossRole.status === 307 &&
        urlPath(ortuCrossRole) === "/forbidden",
    );

    const ortuWrite = await json("/api/ortu/children", {
      method: "POST",
      cookie: ortu,
      origin: BASE,
      body: { studentId: seedStudent2.student.id },
    });
    check(
      "Orang tua tidak dapat melakukan POST (405)",
      ortuWrite.response.status === 405,
      `status=${ortuWrite.response.status}`,
    );

    // ── 6. Mahasiswa #2 tetap tidak terhubung ─────────────────────────────
    console.log("\n— Mahasiswa #2: tanpa tautan —");

    const mhs2Grades = await json("/api/mahasiswa/grades", { cookie: mhs2 });
    check(
      "Mahasiswa #2 hanya melihat nilainya sendiri",
      mhs2Grades.response.status === 200 &&
        mhs2Grades.data.data.every(
          (grade) => grade.studentNim === "2024010002",
        ),
    );

    const mhs2Ortu = await json("/api/ortu/children", { cookie: mhs2 });
    check(
      "Mahasiswa #2 tidak dapat memakai API Orang Tua (403)",
      mhs2Ortu.response.status === 403,
    );

    // ── 6. Smoke test halaman UI Tahap 3 ──────────────────────────────────
    console.log("\n— Halaman UI Tahap 3 —");

    const pageChecks = [
      [
        "/dashboard/admin/pengguna",
        admin,
        "Kelola akun SIAKAD",
        "ADMIN",
      ],
      [
        "/dashboard/admin/tautan",
        admin,
        "Kendalikan akses orang tua",
        "ADMIN",
      ],
      [
        "/dashboard/admin/akademik",
        admin,
        "Rekap per mahasiswa",
        "ADMIN",
      ],
      [
        "/dashboard/dosen/mahasiswa",
        dosen,
        "Daftar mahasiswa",
        "DOSEN",
      ],
      [
        "/dashboard/dosen/nilai",
        dosen,
        "Input dan kelola nilai",
        "DOSEN",
      ],
      [
        "/dashboard/dosen/perilaku",
        dosen,
        "Catatan perilaku mahasiswa",
        "DOSEN",
      ],
      [
        "/dashboard/mahasiswa/transkrip",
        mhs1,
        "Transkrip nilai Anda",
        "MAHASISWA",
      ],
      [
        "/dashboard/mahasiswa/perilaku",
        mhs1,
        "Catatan perilaku Anda",
        "MAHASISWA",
      ],
    ];

    for (const [path, cookie, marker, role] of pageChecks) {
      const response = await raw(path, { cookie });
      const html = await response.text();
      check(
        `${role} ${path} render 200 dan memuat penanda`,
        response.status === 200 && html.includes(marker),
        `status=${response.status}`,
      );
    }

    const dosenOnAdminPage = await raw("/dashboard/admin/pengguna", {
      cookie: dosen,
    });
    check(
      "Dosen dialihkan ke /forbidden dari halaman Admin",
      dosenOnAdminPage.status === 307 &&
        urlPath(dosenOnAdminPage) === "/forbidden",
    );

    const ortuOnDosenPage = await raw("/dashboard/dosen/nilai", {
      cookie: ortu,
    });
    check(
      "Orang tua dialihkan ke /forbidden dari halaman Dosen",
      ortuOnDosenPage.status === 307 &&
        urlPath(ortuOnDosenPage) === "/forbidden",
    );
  } finally {
    await cleanup();
  }

  console.log("\n────────────────────────────────────────────");
  if (failures.length === 0) {
    console.log("✅ E2E Tahap 3 terverifikasi.");
  } else {
    console.error(`❌ ${failures.length} verifikasi gagal:`);
    for (const failure of failures) console.error(`   - ${failure}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("E2E Tahap 3 gagal:", error);
  process.exitCode = 1;
});
