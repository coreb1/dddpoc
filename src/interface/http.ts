import { NextResponse } from "next/server";
import { ZodError, type ZodTypeAny, type z } from "zod";
import {
  InvariantViolationError,
  NotFoundError,
  ValidationError,
} from "@/domain/shared/errors";

/**
 * Interface-layer glue. This is the ONLY layer allowed to know about HTTP.
 * It maps domain errors -> status codes, so services/domain can throw plain
 * domain errors and stay transport-agnostic.
 */
export function errorToStatus(err: unknown): { status: number; message: string } {
  if (err instanceof NotFoundError) return { status: 404, message: err.message };
  if (err instanceof ValidationError) return { status: 422, message: err.message };
  if (err instanceof InvariantViolationError) return { status: 409, message: err.message };
  if (err instanceof ZodError) {
    return { status: 400, message: err.issues.map((i) => i.message).join("; ") };
  }
  console.error("[http] unexpected error", err);
  return { status: 500, message: "Internal server error" };
}

/** Wrap a handler so thrown domain errors become proper JSON responses. */
export async function handle<T>(fn: () => Promise<T>): Promise<NextResponse> {
  try {
    const data = await fn();
    return NextResponse.json(data ?? { ok: true });
  } catch (err) {
    const { status, message } = errorToStatus(err);
    return NextResponse.json({ error: message }, { status });
  }
}

/** Parse + validate a JSON body with a zod schema (throws ZodError -> 400). */
export async function parseBody<S extends ZodTypeAny>(
  req: Request,
  schema: S,
): Promise<z.output<S>> {
  const raw = await req.json().catch(() => ({}));
  return schema.parse(raw);
}
