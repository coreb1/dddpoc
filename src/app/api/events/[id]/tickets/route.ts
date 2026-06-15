import { getContainer } from "@/composition/container";
import { handle } from "@/interface/http";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/** List tickets issued for a given event. */
export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  return handle(() => getContainer().tickets.listByEvent(id));
}
