import { z } from "zod";
import { Bootstrap } from "@/composition/bootstrap";
import { Tokens } from "@/di/tokens";
import { ApiController } from "@/interface/api-controller";

const IssueTicketSchema = z.object({
  eventId: z.string().min(1),
  ownerId: z.string().min(1),
  priceCents: z.number().int().nonnegative(),
});

/** HTTP controller for the Ticket resource. */
export class TicketController extends ApiController {
  private get service() {
    return Bootstrap.web().resolve(Tokens.ticketService);
  }

  list() {
    return this.handle(() => this.service.list());
  }

  issue(req: Request) {
    return this.handle(async () => {
      const body = await this.parseBody(req, IssueTicketSchema);
      return this.service.issue(body);
    });
  }

  get(id: string) {
    return this.handle(() => this.service.get(id));
  }

  delete(id: string) {
    return this.handle(() => this.service.delete(id));
  }

  use(id: string) {
    return this.handle(() => this.service.use(id));
  }

  refund(id: string) {
    return this.handle(() => this.service.refund(id));
  }
}
