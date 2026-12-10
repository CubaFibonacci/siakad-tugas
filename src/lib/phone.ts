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

export function toLocalPhone(input: string): string | null {
  const normalized = normalizePhone(input);

  if (!normalized) {
    return null;
  }

  return `0${normalized.slice(2)}`;
}

export function formatPhoneDisplay(input: string): string {
  const local = toLocalPhone(input);

  if (!local) {
    return input;
  }

  return local.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}
