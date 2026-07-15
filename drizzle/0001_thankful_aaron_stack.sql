ALTER TABLE "tags" ALTER COLUMN "namespace" SET DEFAULT 'general';--> statement-breakpoint
ALTER TABLE "folders" ADD COLUMN "hidden" boolean DEFAULT false NOT NULL;