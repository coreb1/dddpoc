# Postman collection

Import `dddpoc.postman_collection.json` into Postman (or the VS Code REST/Postman extension).

- **Variables** are bundled in the collection (`baseUrl`, `userId`, `eventId`, `ticketId`) — no separate environment needed. Change `baseUrl` if your API isn't on `http://localhost:3000`.
- **IDs auto-chain:** `Create user`, `Create event`, and `Issue ticket` capture the returned `id` into collection variables via test scripts, so later requests just work.

## Happy path (run in order)

1. **Users → Create user** → sets `{{userId}}`
2. **Events → Create event** → uses `{{userId}}`, sets `{{eventId}}`
3. **Events → Publish event**
4. **Tickets → Issue ticket** → uses `{{eventId}}` + `{{userId}}`, sets `{{ticketId}}`
5. **Tickets → Use / Refund ticket**

You can also run the whole collection at once with the Postman **Collection Runner**.

Prereqs: `pnpm dev` (API on :3000) and `pnpm worker` running, with `pnpm infra:up` done. Watch the worker logs to see each write fan out through Kafka → BullMQ.
