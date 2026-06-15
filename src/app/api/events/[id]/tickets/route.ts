import { EventController } from "@/interface/controllers/event.controller";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const controller = new EventController();

/** List tickets issued for a given event. */
export const GET = async (_req: Request, { params }: Params) =>
  controller.listTickets((await params).id);
