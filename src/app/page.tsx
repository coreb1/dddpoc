import { config } from "@/config";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <main>
      <h1>DDD PoC — Ticketing API</h1>
      <p>
        Clean Architecture / DDD demo. Active persistence backend:{" "}
        <strong>{config.persistence.toUpperCase()}</strong> (set <code>PERSISTENCE</code> in
        <code>.env</code>).
      </p>
      <p>This app is API-only. See <code>README.md</code> for a full walkthrough.</p>
      <h2>Endpoints</h2>
      <ul>
        <li><code>GET/POST /api/users</code> · <code>GET/DELETE /api/users/:id</code> · <code>POST /api/users/:id/disable|enable</code></li>
        <li><code>GET/POST /api/events</code> · <code>GET/PATCH/DELETE /api/events/:id</code> · <code>POST /api/events/:id/publish|cancel</code></li>
        <li><code>GET /api/events/:id/tickets</code></li>
        <li><code>GET/POST /api/tickets</code> · <code>GET/DELETE /api/tickets/:id</code> · <code>POST /api/tickets/:id/use|refund</code></li>
        <li><code>GET /api/health</code></li>
      </ul>
    </main>
  );
}
