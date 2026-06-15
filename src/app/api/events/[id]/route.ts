import { EventController } from "@/interface/controllers/event.controller";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const controller = new EventController();

export const GET = async (_req: Request, { params }: Params) =>
  controller.get((await params).id);
export const PATCH = async (req: Request, { params }: Params) =>
  controller.update(req, (await params).id);
export const DELETE = async (_req: Request, { params }: Params) =>
  controller.delete((await params).id);
