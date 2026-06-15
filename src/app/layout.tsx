import type { ReactNode } from "react";

export const metadata = {
  title: "DDD PoC — Ticketing",
  description: "Clean Architecture / DDD demo in TypeScript",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "ui-sans-serif, system-ui", maxWidth: 760, margin: "2rem auto", padding: "0 1rem" }}>
        {children}
      </body>
    </html>
  );
}
