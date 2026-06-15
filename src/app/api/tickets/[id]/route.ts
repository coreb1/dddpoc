import { getContainer } from "@/composition/container";
import { handle } from "@/interface/http";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  return handle(() => getContainer().tickets.get(id));
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  return handle(() => getContainer().tickets.delete(id));
}
