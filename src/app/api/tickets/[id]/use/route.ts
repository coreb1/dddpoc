import { getContainer } from "@/composition/container";
import { handle } from "@/interface/http";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/** Check in / use a ticket at the door. */
export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  return handle(() => getContainer().tickets.use(id));
}
