import { NextResponse } from "next/server";
import type { ZodTypeAny, z } from "zod";
import { ErrorMapper } from "@/interface/error-mapper";

/**
 * Base class for HTTP controllers. Provides the two cross-cutting concerns
 * every endpoint needs — turning thrown domain errors into JSON responses, and
 * validating request bodies — so concrete controllers stay focused on calling
 * the right application service.
 */
export abstract class ApiController {
  /** Run a use case and serialize the result (or the mapped error) to JSON. */
  protected async handle<T>(fn: () => Promise<T>): Promise<NextResponse> {
    try {
      const data = await fn();
      return NextResponse.json(data ?? { ok: true });
    } catch (err) {
      const { status, message } = ErrorMapper.toResponse(err);
      return NextResponse.json({ error: message }, { status });
    }
  }

  /** Parse + validate a JSON body with a zod schema (throws ZodError -> 400). */
  protected async parseBody<S extends ZodTypeAny>(
    req: Request,
    schema: S,
  ): Promise<z.output<S>> {
    const raw = await req.json().catch(() => ({}));
    return schema.parse(raw);
  }
}
