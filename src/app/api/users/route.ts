import { UserController } from "@/interface/controllers/user.controller";

export const dynamic = "force-dynamic";

const controller = new UserController();

export const GET = () => controller.list();
export const POST = (req: Request) => controller.create(req);
