"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/client/api";
import type {
  AcademicEventRow,
  AcademicEventTypeValue,
} from "@/lib/dto";
import {
  formatDate,
  formatJakartaDateKey,
  formatJakartaDateTimeInput,
} from "@/lib/format";
import { cn } from "@/lib/utils";

const EVENT_TYPE_LABELS: Record<AcademicEventTypeValue, string> = {
  KRS: "Masa KRS",
  UTS: "UTS",
  UAS: "UAS",
  LIBUR: "Libur",
  EVENT: "Event",
};

const EVENT_TYPE_BADGE: Record<
  AcademicEventTypeValue,
  "purple" | "lime" | "white" | "danger" | "outline"
> = {
  KRS: "purple",
  UTS: "lime",
  UAS: "white",
  LIBUR: "danger",
  EVENT: "outline",
};

const EVENT_TYPE_DOT: Record<AcademicEventTypeValue, string> = {
  KRS: "bg-brand",
  UTS: "bg-lime",
  UAS: "bg-orange-300",
  LIBUR: "bg-red-300",
  EVENT: "bg-white",
};

const EVENT_TYPES = Object.keys(
  EVENT_TYPE_LABELS,
) as AcademicEventTypeValue[];

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

type EventFormState = {
  judul: string;
  tipe: AcademicEventTypeValue;
  mulai: string;
  selesai: string;
  lokasi: string;
  deskripsi: string;
};

type MonthState = { year: number; month: number };

function jakartaMonth(value: Date = new Date()): MonthState {
  const key = formatJakartaDateKey(value);

  return {
    year: Number(key.slice(0, 4)),
    month: Number(key.slice(5, 7)) - 1,
  };
}

function monthKey({ year, month }: MonthState): string {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

function shiftMonth(current: MonthState, delta: number): MonthState {
  const date = new Date(Date.UTC(current.year, current.month + delta, 1));

  return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
}

function fromJakartaInput(value: string): string {
  if (!value) {
    return "";
  }

  return value.length === 16 ? `${value}:00+07:00` : value;
}

function emptyForm(): EventFormState {
  return {
    judul: "",
    tipe: "EVENT",
    mulai: `${formatJakartaDateKey(new Date())}T00:00`,
    selesai: "",
    lokasi: "",
    deskripsi: "",
  };
}

function formFromEvent(event: AcademicEventRow): EventFormState {
  return {
    judul: event.judul,
    tipe: event.tipe,
    mulai: formatJakartaDateTimeInput(event.mulai),
    selesai: event.selesai ? formatJakartaDateTimeInput(event.selesai) : "",
    lokasi: event.lokasi ?? "",
    deskripsi: event.deskripsi ?? "",
  };
}

function eventDateLabel(event: AcademicEventRow): string {
  if (!event.selesai) {
    return formatDate(event.mulai);
  }

  if (formatJakartaDateKey(event.mulai) === formatJakartaDateKey(event.selesai)) {
    return formatDate(event.mulai);
  }

  return `${formatDate(event.mulai)} – ${formatDate(event.selesai)}`;
}

export function AdminCalendarManager({
  events,
  mode = "admin",
}: {
  events: AcademicEventRow[];
  mode?: "admin" | "dosen";
}) {
  const router = useRouter();
  const isDosen = mode === "dosen";
  const basePath = isDosen ? "/api/dosen/events" : "/api/admin/events";
  const [view, setView] = useState<MonthState>(() => jakartaMonth());
  const [form, setForm] = useState<EventFormState>(() => emptyForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const editing = editingId
    ? (events.find((event) => event.id === editingId) ?? null)
    : null;
  const canManage = (event: AcademicEventRow) =>
    !isDosen || event.lecturerId !== null;

  const eventsByDay = useMemo(() => {
    const map = new Map<string, AcademicEventRow[]>();

    for (const event of events) {
      const startKey = formatJakartaDateKey(event.mulai);
      const endKey = event.selesai ? formatJakartaDateKey(event.selesai) : startKey;

      if (!startKey) {
        continue;
      }

      let cursor = new Date(`${startKey}T00:00:00+07:00`);
      let guard = 0;

      while (formatJakartaDateKey(cursor) <= endKey && guard < 120) {
        const key = formatJakartaDateKey(cursor);
        const current = map.get(key) ?? [];
        current.push(event);
        map.set(key, current);
        cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
        guard += 1;
      }
    }

    return map;
  }, [events]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(Date.UTC(view.year, view.month, 1)).getUTCDay();
    const offset = (firstDay + 6) % 7;
    const daysInMonth = new Date(
      Date.UTC(view.year, view.month + 1, 0),
    ).getUTCDate();

    const cells: Array<{
      day: number;
      key: string;
      events: AcademicEventRow[];
    } | null> = [];

    for (let index = 0; index < offset; index += 1) {
      cells.push(null);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = `${view.year}-${String(view.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      cells.push({ day, key, events: eventsByDay.get(key) ?? [] });
    }

    return cells;
  }, [eventsByDay, view]);

  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(view.year, view.month, 1)));

  const monthEvents = events.filter((event) => {
    const start = formatJakartaDateKey(event.mulai);
    const end = event.selesai ? formatJakartaDateKey(event.selesai) : start;
    const startMonth = start.slice(0, 7);
    const endMonth = end.slice(0, 7);
    const target = monthKey(view);

    return startMonth <= target && endMonth >= target;
  });

  const todayKey = formatJakartaDateKey(new Date());

  function updateForm<K extends keyof EventFormState>(
    key: K,
    value: EventFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm());
    setError(null);
  }

  function startEdit(event: AcademicEventRow) {
    setEditingId(event.id);
    setForm(formFromEvent(event));
    setError(null);
    setSuccess(null);

    window.requestAnimationFrame(() => {
      document
        .getElementById("form-event")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      (document.getElementById("event-judul") as HTMLInputElement | null)?.focus(
        { preventScroll: true },
      );
    });
  }

  async function handleSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    setError(null);
    setSuccess(null);

    if (form.judul.trim().length < 3) {
      setError("Judul event minimal 3 karakter.");
      return;
    }
    if (!form.mulai) {
      setError("Tanggal mulai wajib diisi.");
      return;
    }

    const mulai = new Date(fromJakartaInput(form.mulai));
    const selesai = form.selesai
      ? new Date(fromJakartaInput(form.selesai))
      : null;

    if (Number.isNaN(mulai.getTime())) {
      setError("Tanggal mulai tidak valid.");
      return;
    }
    if (selesai && Number.isNaN(selesai.getTime())) {
      setError("Tanggal selesai tidak valid.");
      return;
    }
    if (selesai && selesai < mulai) {
      setError("Tanggal selesai tidak boleh sebelum tanggal mulai.");
      return;
    }

    setIsSubmitting(true);

    const payload = {
      judul: form.judul.trim(),
      tipe: form.tipe,
      mulai: mulai.toISOString(),
      selesai: selesai ? selesai.toISOString() : null,
      lokasi: form.lokasi.trim() || null,
      deskripsi: form.deskripsi.trim() || null,
    };

    const result = await apiFetch<{ id: string }>(
      editingId ? `${basePath}/${editingId}` : basePath,
      {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      },
    );

    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(editingId ? "Event akademik diperbarui." : "Event akademik dibuat.");
    setEditingId(null);
    setForm(emptyForm());
    router.refresh();
  }

  async function removeEvent(event: AcademicEventRow) {
    if (!window.confirm(`Hapus event "${event.judul}"?`)) {
      return;
    }

    setError(null);
    setSuccess(null);
    setBusyId(event.id);

    const result = await apiFetch<{ id: string; deleted: boolean }>(
      `${basePath}/${event.id}`,
      { method: "DELETE" },
    );

    setBusyId(null);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    if (editingId === event.id) {
      setEditingId(null);
      setForm(emptyForm());
    }

    setSuccess(`Event "${event.judul}" dihapus.`);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid gap-5 xl:grid-cols-[0.78fr_1.22fr]">
        <Card id="form-event" className="h-fit scroll-mt-24">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>
                    {editing
                      ? "Edit event"
                      : isDosen
                        ? "Tambah agenda pribadi"
                        : "Tambah event"}
                  </CardTitle>
                  {editing ? <Badge variant="purple">Mode edit</Badge> : null}
                </div>
                <CardDescription>
                  {isDosen
                    ? "Agenda pribadi atau jadwal kelas Anda akan tampil bersama event kampus. Event global hanya dapat diubah Admin."
                    : "Event akan tampil pada kalender akademik dan daftar agenda."}
                </CardDescription>
              </div>
              {editing ? (
                <button
                  type="button"
                  onClick={resetForm}
                  aria-label="Batal edit"
                  className={buttonStyles({
                    variant: "outline",
                    size: "icon",
                    className: "h-8 w-8 shrink-0 rounded-lg",
                  })}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="event-judul">Judul event</Label>
                <Input
                  id="event-judul"
                  value={form.judul}
                  onChange={(event) =>
                    updateForm("judul", event.target.value)
                  }
                  placeholder="Contoh: Masa Pengisian KRS"
                  required
                  minLength={3}
                  maxLength={160}
                />
              </div>

              <div>
                <Label htmlFor="event-tipe">Tipe</Label>
                <Select
                  id="event-tipe"
                  value={form.tipe}
                  onChange={(event) =>
                    updateForm(
                      "tipe",
                      event.target.value as AcademicEventTypeValue,
                    )
                  }
                >
                  {EVENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {EVENT_TYPE_LABELS[type]}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="event-mulai">Mulai</Label>
                  <Input
                    id="event-mulai"
                    type="datetime-local"
                    value={form.mulai}
                    onChange={(event) =>
                      updateForm("mulai", event.target.value)
                    }
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="event-selesai">Selesai (opsional)</Label>
                  <Input
                    id="event-selesai"
                    type="datetime-local"
                    value={form.selesai}
                    onChange={(event) =>
                      updateForm("selesai", event.target.value)
                    }
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="event-lokasi">Lokasi (opsional)</Label>
                <Input
                  id="event-lokasi"
                  value={form.lokasi}
                  onChange={(event) =>
                    updateForm("lokasi", event.target.value)
                  }
                  placeholder="Contoh: Gedung akademik"
                  maxLength={160}
                />
              </div>

              <div>
                <Label htmlFor="event-deskripsi">Deskripsi (opsional)</Label>
                <Textarea
                  id="event-deskripsi"
                  value={form.deskripsi}
                  onChange={(event) =>
                    updateForm("deskripsi", event.target.value)
                  }
                  placeholder="Keterangan singkat event akademik…"
                  maxLength={1000}
                  className="min-h-24"
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : editing ? (
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  )}
                  {editing
                    ? "Simpan perubahan"
                    : isDosen
                      ? "Simpan agenda"
                      : "Buat event"}
                </Button>
                {editing ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    disabled={isSubmitting}
                  >
                    Batal
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Kalender akademik</CardTitle>
                <CardDescription>
                  Klik panah untuk berpindah bulan. Event multi-hari ditandai
                  pada setiap tanggal.
                </CardDescription>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setView((current) => shiftMonth(current, -1))
                  }
                  aria-label="Bulan sebelumnya"
                  className={buttonStyles({
                    variant: "outline",
                    size: "icon",
                    className: "h-8 w-8 rounded-lg",
                  })}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setView(jakartaMonth())}
                  className={buttonStyles({
                    variant: "outline",
                    size: "sm",
                    className: "h-8 rounded-lg px-3",
                  })}
                >
                  Hari ini
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setView((current) => shiftMonth(current, 1))
                  }
                  aria-label="Bulan berikutnya"
                  className={buttonStyles({
                    variant: "outline",
                    size: "icon",
                    className: "h-8 w-8 rounded-lg",
                  })}
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <p className="mt-2 font-display text-lg capitalize">{monthLabel}</p>
          </CardHeader>

          <CardContent>
            <div className="overflow-x-auto">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="rounded-lg bg-cream px-2 py-1.5 text-center text-[10px] font-bold tracking-wide text-ink/45 uppercase"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                <div className="mt-1 grid grid-cols-7 gap-1">
                  {calendarDays.map((cell, index) =>
                    cell ? (
                      <div
                        key={cell.key}
                        className={cn(
                          "min-h-24 rounded-lg border-2 border-ink/15 bg-white p-1.5",
                          cell.key === todayKey &&
                            "border-ink bg-brand/10",
                        )}
                      >
                        <p
                          className={cn(
                            "mb-1 font-mono text-[10px] font-bold text-ink/50",
                            cell.key === todayKey && "text-ink",
                          )}
                        >
                          {cell.day}
                        </p>
                        <div className="space-y-1">
                          {cell.events.slice(0, 2).map((event) => (
                            <div
                              key={`${cell.key}-${event.id}`}
                              title={`${EVENT_TYPE_LABELS[event.tipe]}: ${event.judul}`}
                              className="flex items-center gap-1 rounded border border-ink/20 bg-cream/70 px-1 py-0.5"
                            >
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 shrink-0 rounded-full border border-ink/40",
                                  EVENT_TYPE_DOT[event.tipe],
                                )}
                              />
                              <span className="truncate text-[9px] leading-3 font-bold">
                                {event.judul}
                              </span>
                            </div>
                          ))}
                          {cell.events.length > 2 ? (
                            <p className="pl-1 text-[9px] font-bold text-ink/40">
                              +{cell.events.length - 2} event
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ) : (
                      <div
                        key={`empty-${index}`}
                        className="min-h-24 rounded-lg border-2 border-dashed border-ink/10 bg-cream/30"
                      />
                    ),
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {EVENT_TYPES.map((type) => (
                <span
                  key={type}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink/60"
                >
                  <span
                    className={cn(
                      "h-2.5 w-2.5 rounded-full border border-ink/40",
                      EVENT_TYPE_DOT[type],
                    )}
                  />
                  {EVENT_TYPE_LABELS[type]}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Agenda {monthLabel}</CardTitle>
              <CardDescription>
                {monthEvents.length} event pada bulan ini.{" "}
                {isDosen
                  ? "Event kampus dikelola Admin, agenda pribadi dapat Anda ubah."
                  : "Semua event tersimpan di database dan dapat diedit kapan saja."}
              </CardDescription>
            </div>
            <Badge variant="purple">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {events.length} total event
            </Badge>
          </div>
        </CardHeader>

        <CardContent>
          {monthEvents.length === 0 ? (
            <p className="rounded-xl border-2 border-dashed border-ink/20 bg-cream p-6 text-center text-sm text-ink/50">
              Belum ada event pada bulan ini. Gunakan formulir di atas untuk
              {isDosen ? " menambah agenda." : " menambah event."}
            </p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {monthEvents.map((event) => (
                <li
                  key={event.id}
                  className="rounded-xl border-2 border-ink bg-white p-4 shadow-brutal-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={EVENT_TYPE_BADGE[event.tipe]}>
                          {EVENT_TYPE_LABELS[event.tipe]}
                        </Badge>
                        {isDosen ? (
                          event.lecturerId ? (
                            <Badge variant="lime">Agenda pribadi</Badge>
                          ) : (
                            <Badge variant="outline">Event kampus</Badge>
                          )
                        ) : null}
                        {editingId === event.id ? (
                          <Badge variant="purple">Mode edit</Badge>
                        ) : null}
                      </div>
                      <p className="mt-2 text-sm font-bold">{event.judul}</p>
                      {isDosen && event.lecturerNama && event.lecturerId ? (
                        <p className="mt-0.5 text-[11px] text-ink/45">
                          oleh {event.lecturerNama}
                        </p>
                      ) : null}
                    </div>
                    {canManage(event) ? (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(event)}
                          aria-label={`Edit event ${event.judul}`}
                          title="Edit event"
                          className={buttonStyles({
                            variant: "outline",
                            size: "icon",
                            className: "h-8 w-8 rounded-lg",
                          })}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeEvent(event)}
                          disabled={busyId === event.id}
                          aria-label={`Hapus event ${event.judul}`}
                          title="Hapus event"
                          className={buttonStyles({
                            variant: "danger",
                            size: "icon",
                            className: "h-8 w-8 rounded-lg",
                          })}
                        >
                          {busyId === event.id ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Trash2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-ink/60">
                    <p className="flex items-center gap-2 font-medium">
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {eventDateLabel(event)}
                    </p>
                    {event.lokasi ? (
                      <p className="flex items-center gap-2 font-medium">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        {event.lokasi}
                      </p>
                    ) : null}
                    {event.deskripsi ? (
                      <p className="leading-5 text-ink/55">
                        {event.deskripsi}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
