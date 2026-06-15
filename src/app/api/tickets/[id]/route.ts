import { TicketController } from "@/interface/controllers/ticket.controller";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const controller = new TicketController();

export const GET = async (_req: Request, { params }: Params) =>
  controller.get((await params).id);
export const DELETE = async (_req: Request, { params }: Params) =>
  controller.delete((await params).id);
