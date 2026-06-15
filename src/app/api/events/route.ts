import { EventController } from "@/interface/controllers/event.controller";

export const dynamic = "force-dynamic";

const controller = new EventController();

export const GET = () => controller.list();
export const POST = (req: Request) => controller.create(req);
