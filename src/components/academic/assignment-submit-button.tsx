"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/client/api";

export function AssignmentSubmitButton({
  assignmentId,
  late = false,
}: {
  assignmentId: string;
  late?: boolean;
}) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitAssignment() {
    setError(null);
    setIsSubmitting(true);

    const result = await apiFetch<{ assignmentId: string }>(
      `/api/mahasiswa/assignments/${assignmentId}/submissions`,
      { method: "POST" },
    );

    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    router.refresh();
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        size="sm"
        variant={late ? "outline" : "primary"}
        onClick={submitAssignment}
        disabled={isSubmitting}
        className="h-8 rounded-lg px-3"
      >
        {isSubmitting ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {late ? "Kumpulkan (terlambat)" : "Kumpulkan tugas"}
      </Button>
      {error ? (
        <span className="text-right text-[10px] font-bold text-red-600">
          {error}
        </span>
      ) : null}
    </div>
  );
}
