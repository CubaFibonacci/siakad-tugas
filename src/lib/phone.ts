/**
 * Normalisasi nomor HP Indonesia ke format internasional tanpa tanda baca.
 * Contoh: "0812-3456-7890" -> "6281234567890".
 *
 * Fungsi ini sengaja tidak memakai "server-only" agar dapat dipakai
 * oleh form login (client) dan API login (server).
 */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");

  if (!digits) {
    return null;
  }

  let normalized = digits;

  if (normalized.startsWith("0")) {
    normalized = `62${normalized.slice(1)}`;
  } else if (normalized.startsWith("8")) {
    normalized = `62${normalized}`;
  }

  if (!/^628[1-9]\d{6,11}$/.test(normalized)) {
    return null;
  }

  return normalized;
}

export function isValidPhone(input: string): boolean {
  return normalizePhone(input) !== null;
}

export function formatPhoneDisplay(input: string): string {
  const normalized = normalizePhone(input);

  if (!normalized) {
    return input;
  }

  const local = `0${normalized.slice(2)}`;
  return local.replace(
    /^(\d{4})(\d{4})(\d+)$/,
    "$1-$2-$3",
  );
}
