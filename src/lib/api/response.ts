import { NextResponse } from "next/server";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie",
} as const;

export function jsonError(
  message: string,
  status: number,
  extraHeaders?: HeadersInit,
) {
  const headers = new Headers(NO_STORE_HEADERS);
  if (extraHeaders) {
    new Headers(extraHeaders).forEach((value, key) => {
      headers.set(key, value);
    });
  }

  return NextResponse.json({ error: message }, { status, headers });
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(
    { data },
    { status, headers: NO_STORE_HEADERS },
  );
}

export function methodNotAllowed(allow: string) {
  return new NextResponse(null, {
    status: 405,
    headers: { Allow: allow, "Cache-Control": "no-store" },
  });
}
