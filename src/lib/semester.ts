export const MIN_SEMESTER = 1;
export const MAX_SEMESTER = 14;

export const SEMESTER_OPTIONS: number[] = Array.from(
  { length: MAX_SEMESTER - MIN_SEMESTER + 1 },
  (_, index) => MIN_SEMESTER + index,
);

export function isSemesterInRange(value: number): boolean {
  return (
    Number.isInteger(value) && value >= MIN_SEMESTER && value <= MAX_SEMESTER
  );
}

export function semesterOptionsFor(activeSemester: number): number[] {
  const requested = Number.isFinite(activeSemester)
    ? Math.trunc(activeSemester)
    : MIN_SEMESTER;
  const highest = Math.min(MAX_SEMESTER, Math.max(5, requested));

  return Array.from(
    { length: highest - MIN_SEMESTER + 1 },
    (_, index) => MIN_SEMESTER + index,
  );
}

export function parseSemesterParam(
  value: string | string[] | undefined,
  fallback: number,
): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw);

  if (!isSemesterInRange(parsed)) {
    return fallback;
  }

  return parsed;
}
