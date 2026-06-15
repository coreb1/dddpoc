import { UserController } from "@/interface/controllers/user.controller";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const controller = new UserController();

export const POST = async (_req: Request, { params }: Params) =>
  controller.disable((await params).id);
