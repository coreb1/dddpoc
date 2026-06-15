import { z } from "zod";
import { Bootstrap } from "@/composition/bootstrap";
import { Tokens } from "@/di/tokens";
import { ApiController } from "@/interface/api-controller";

const CreateUserSchema = z.object({
  name: z.string().min(2, "name must be at least 2 characters"),
  email: z.string().email("invalid email"),
  phone: z.string().min(8, "phone is too short"),
});

/** HTTP controller for the User resource. Route handlers delegate here. */
export class UserController extends ApiController {
  private get service() {
    return Bootstrap.web().resolve(Tokens.userService);
  }

  list() {
    return this.handle(() => this.service.list());
  }

  create(req: Request) {
    return this.handle(async () => {
      const body = await this.parseBody(req, CreateUserSchema);
      return this.service.register(body);
    });
  }

  get(id: string) {
    return this.handle(() => this.service.get(id));
  }

  delete(id: string) {
    return this.handle(() => this.service.delete(id));
  }

  disable(id: string) {
    return this.handle(() => this.service.disable(id));
  }

  enable(id: string) {
    return this.handle(() => this.service.enable(id));
  }
}
