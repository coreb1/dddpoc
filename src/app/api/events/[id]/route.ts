import { z } from "zod";
import { getContainer } from "@/composition/container";
import { handle, parseBody } from "@/interface/http";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const UpdateEvent = z.object({
  title: z.string().min(3).optional(),
  description: z.string().optional(),
  startsAt: z.string().datetime().optional(),
  capacity: z.number().int().positive().optional(),
});

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  return handle(() => getContainer().events.get(id));
}

export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  return handle(async () => {
    const body = await parseBody(req, UpdateEvent);
    return getContainer().events.update(id, body);
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  return handle(() => getContainer().events.delete(id));
}
