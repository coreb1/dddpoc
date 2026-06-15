import { z } from "zod";
import { getContainer } from "@/composition/container";
import { handle, parseBody } from "@/interface/http";

export const dynamic = "force-dynamic";

const IssueTicket = z.object({
  eventId: z.string().min(1),
  ownerId: z.string().min(1),
  priceCents: z.number().int().nonnegative(),
});

export async function GET() {
  return handle(() => getContainer().tickets.list());
}

export async function POST(req: Request) {
  return handle(async () => {
    const body = await parseBody(req, IssueTicket);
    return getContainer().tickets.issue(body);
  });
}
