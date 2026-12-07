export const SEMESTER_OPTIONS = [1, 2, 3, 4, 5] as const;

export function semesterOptionsFor(activeSemester: number): number[] {
  const highest = Math.max(5, activeSemester);
  return Array.from({ length: highest }, (_, index) => index + 1);
}

export function parseSemesterParam(
  value: string | string[] | undefined,
  fallback: number,
): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw);

  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 14) {
    return fallback;
  }

  return parsed;
}
