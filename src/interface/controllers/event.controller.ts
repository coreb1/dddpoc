import { z } from "zod";
import { Bootstrap } from "@/composition/bootstrap";
import { Tokens } from "@/di/tokens";
import { ApiController } from "@/interface/api-controller";

const CreateEventSchema = z.object({
  title: z.string().min(3),
  description: z.string().default(""),
  organizerId: z.string().min(1),
  startsAt: z.string().datetime({ message: "startsAt must be an ISO datetime" }),
  endsAt: z.string().datetime({ message: "endsAt must be an ISO datetime" }),
  capacity: z.number().int().positive(),
});

const UpdateEventSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().optional(),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
  capacity: z.number().int().positive().optional(),
});

/** HTTP controller for the Event resource. */
export class EventController extends ApiController {
  private get service() {
    return Bootstrap.web().resolve(Tokens.eventService);
  }

  private get ticketService() {
    return Bootstrap.web().resolve(Tokens.ticketService);
  }

  list() {
    return this.handle(() => this.service.list());
  }

  create(req: Request) {
    return this.handle(async () => {
      const body = await this.parseBody(req, CreateEventSchema);
      return this.service.create(body);
    });
  }

  get(id: string) {
    return this.handle(() => this.service.get(id));
  }

  update(req: Request, id: string) {
    return this.handle(async () => {
      const body = await this.parseBody(req, UpdateEventSchema);
      return this.service.update(id, body);
    });
  }

  delete(id: string) {
    return this.handle(() => this.service.delete(id));
  }

  publish(id: string) {
    return this.handle(() => this.service.publish(id));
  }

  cancel(id: string) {
    return this.handle(() => this.service.cancel(id));
  }

  listTickets(id: string) {
    return this.handle(() => this.ticketService.listByEvent(id));
  }
}
