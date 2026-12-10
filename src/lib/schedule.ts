export const DAY_LABELS = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

export const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export const TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export function dayLabel(day: number): string {
  return DAY_LABELS[day] ?? `Hari ${day}`;
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export type ScheduleSlot = {
  hari: number;
  mulai: string;
  selesai: string;
  ruang: string;
};

export function schedulesOverlap(
  a: Pick<ScheduleSlot, "hari" | "mulai" | "selesai">,
  b: Pick<ScheduleSlot, "hari" | "mulai" | "selesai">,
): boolean {
  if (a.hari !== b.hari) {
    return false;
  }

  return (
    timeToMinutes(a.mulai) < timeToMinutes(b.selesai) &&
    timeToMinutes(a.selesai) > timeToMinutes(b.mulai)
  );
}
