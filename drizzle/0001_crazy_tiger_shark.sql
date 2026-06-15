-- Add ends_at. Done in three steps so the migration is safe even when the
-- events table already has rows: add nullable, backfill (startsAt + 3h), then
-- enforce NOT NULL to match the schema.
ALTER TABLE "events" ADD COLUMN "ends_at" timestamp with time zone;--> statement-breakpoint
UPDATE "events" SET "ends_at" = "starts_at" + interval '3 hours' WHERE "ends_at" IS NULL;--> statement-breakpoint
ALTER TABLE "events" ALTER COLUMN "ends_at" SET NOT NULL;
