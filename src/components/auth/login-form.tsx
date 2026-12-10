"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { isValidPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";

type LoginMethod = "email" | "phone";

export function LoginForm() {
  const router = useRouter();
  const [method, setMethod] = useState<LoginMethod>("email");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function switchMethod(next: LoginMethod) {
    setMethod(next);
    setError(null);
    setPassword("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (method === "phone" && !isValidPhone(phone)) {
      setError(
        "Format nomor HP tidak valid. Contoh: 0812-3456-7890 atau 6281234567890.",
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          method === "email"
            ? { email, password }
            : { phone: phone.trim(), password },
        ),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: string;
        redirectTo?: string;
      } | null;

      if (!response.ok) {
        setError(data?.error ?? "Tidak dapat masuk. Silakan coba lagi.");
        return;
      }

      if (!data?.redirectTo) {
        setError("Respons server tidak valid.");
        return;
      }

      router.replace(data.redirectTo);
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server. Periksa koneksi Anda.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {error ? <Alert variant="error">{error}</Alert> : null}

      <div
        role="tablist"
        aria-label="Metode masuk"
        className="grid grid-cols-2 gap-1 rounded-xl border-2 border-ink bg-cream p-1"
      >
        {(
          [
            { value: "email", label: "Email" },
            { value: "phone", label: "Nomor HP" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={method === tab.value}
            onClick={() => switchMethod(tab.value)}
            disabled={isSubmitting}
            className={cn(
              "rounded-lg border-2 px-3 py-1.5 text-xs font-bold transition-colors",
              method === tab.value
                ? "border-ink bg-brand shadow-brutal-sm"
                : "border-transparent text-ink/55 hover:border-ink/30 hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {method === "email" ? (
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="nama@siakad.test"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            disabled={isSubmitting}
            aria-invalid={Boolean(error)}
          />
        </div>
      ) : (
        <div>
          <Label htmlFor="phone">Nomor HP</Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="0812-3456-7890"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            required
            disabled={isSubmitting}
            aria-invalid={Boolean(error)}
          />
          <p className="mt-1.5 text-[11px] leading-5 text-ink/55">
            Gunakan nomor HP yang terdaftar (untuk Dosen, Mahasiswa, atau
            Orang Tua), boleh diawali 08 atau 628.
          </p>
        </div>
      )}

      <div>
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Masukkan password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            disabled={isSubmitting}
            aria-invalid={Boolean(error)}
            className="pr-12"
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-transparent text-ink/60 transition-colors hover:border-ink hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            aria-label={
              showPassword ? "Sembunyikan password" : "Tampilkan password"
            }
            aria-pressed={showPassword}
            tabIndex={-1}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogIn className="h-4 w-4" aria-hidden="true" />
        )}
        {isSubmitting ? "Memverifikasi…" : "Masuk ke dashboard"}
      </Button>

      <p className="text-center text-xs leading-5 text-ink/55">
        Dengan masuk, Anda menyetujui penggunaan data sesuai peran dan
        kewenangan Anda.
      </p>
    </form>
  );
}
