/**
 * Pertahanan CSRF ringan untuk request yang mengubah state.
 *
 * Browser modern mengirim Origin dan Sec-Fetch-Site. Jika Origin ada,
 * host-nya wajib sama dengan host aplikasi. Request non-browser (tanpa
 * Origin) tetap diizinkan karena bukan vektor CSRF berbasis browser.
 */
export function isSameOriginRequest(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    return true;
  }

  const host = request.headers.get("host");
  if (!host) {
    return false;
  }

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
