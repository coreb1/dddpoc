import { TicketController } from "@/interface/controllers/ticket.controller";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const controller = new TicketController();

/** Check in / use a ticket at the door. */
export const POST = async (_req: Request, { params }: Params) =>
  controller.use((await params).id);
