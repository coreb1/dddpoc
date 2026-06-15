import { TicketController } from "@/interface/controllers/ticket.controller";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const controller = new TicketController();

export const POST = async (_req: Request, { params }: Params) =>
  controller.refund((await params).id);
