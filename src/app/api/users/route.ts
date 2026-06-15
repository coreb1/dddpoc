import { z } from "zod";
import { getContainer } from "@/composition/container";
import { handle, parseBody } from "@/interface/http";

export const dynamic = "force-dynamic";

const CreateUser = z.object({
  name: z.string().min(2, "name must be at least 2 characters"),
  email: z.string().email("invalid email"),
  phone: z.string().min(8, "phone is too short"),
});

export async function GET() {
  return handle(() => getContainer().users.list());
}

export async function POST(req: Request) {
  return handle(async () => {
    const body = await parseBody(req, CreateUser);
    return getContainer().users.register(body);
  });
}
