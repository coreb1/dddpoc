import { TicketController } from "@/interface/controllers/ticket.controller";

export const dynamic = "force-dynamic";

const controller = new TicketController();

export const GET = () => controller.list();
export const POST = (req: Request) => controller.issue(req);
