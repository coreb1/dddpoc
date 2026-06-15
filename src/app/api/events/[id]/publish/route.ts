import { EventController } from "@/interface/controllers/event.controller";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const controller = new EventController();

export const POST = async (_req: Request, { params }: Params) =>
  controller.publish((await params).id);
