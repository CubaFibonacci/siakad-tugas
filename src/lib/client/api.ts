import { pushToast } from "@/lib/client/toast";

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number };

export async function apiFetch<T>(
  input: string,
  init: RequestInit = {},
): Promise<ApiResult<T>> {
  try {
    const headers = new Headers(init.headers);
    const method = (init.method ?? "GET").toUpperCase();

    if (init.body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(input, {
      ...init,
      headers,
      credentials: "same-origin",
      cache: "no-store",
    });

    const payload = (await response.json().catch(() => null)) as {
      data?: T;
      error?: string;
    } | null;

    if (!response.ok) {
      return {
        ok: false,
        error: payload?.error ?? "Permintaan gagal.",
        status: response.status,
      };
    }

    if (method === "POST" || method === "PATCH" || method === "PUT") {
      pushToast({ message: "Data berhasil disimpan." });
    } else if (method === "DELETE") {
      pushToast({ message: "Data berhasil dihapus." });
    }

    return { ok: true, data: payload?.data as T };
  } catch {
    return {
      ok: false,
      error: "Tidak dapat menghubungi server. Periksa koneksi Anda.",
      status: 0,
    };
  }
}
