import { ZodError } from "zod";
import {
  InvariantViolationError,
  NotFoundError,
  ValidationError,
} from "@/domain/shared/errors";

/**
 * Maps domain errors -> HTTP status codes. This is the ONLY place allowed to
 * translate the domain's transport-agnostic errors into HTTP concerns, keeping
 * the dependency rule intact.
 */
export class ErrorMapper {
  static toResponse(err: unknown): { status: number; message: string } {
    if (err instanceof NotFoundError) return { status: 404, message: err.message };
    if (err instanceof ValidationError) return { status: 422, message: err.message };
    if (err instanceof InvariantViolationError) return { status: 409, message: err.message };
    if (err instanceof ZodError) {
      return { status: 400, message: err.issues.map((i) => i.message).join("; ") };
    }
    console.error("[http] unexpected error", err);
    return { status: 500, message: "Internal server error" };
  }
}
