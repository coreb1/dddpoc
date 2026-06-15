import { z } from "zod";
import { getContainer } from "@/composition/container";
import { handle, parseBody } from "@/interface/http";

export const dynamic = "force-dynamic";

const CreateEvent = z.object({
  title: z.string().min(3),
  description: z.string().default(""),
  organizerId: z.string().min(1),
  startsAt: z.string().datetime({ message: "startsAt must be an ISO datetime" }),
  capacity: z.number().int().positive(),
});

export async function GET() {
  return handle(() => getContainer().events.list());
}

export async function POST(req: Request) {
  return handle(async () => {
    const body = await parseBody(req, CreateEvent);
    return getContainer().events.create(body);
  });
}
