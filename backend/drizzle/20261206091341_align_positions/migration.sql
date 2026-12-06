ALTER TABLE "boards" ALTER COLUMN "position" SET DATA TYPE double precision USING "position"::double precision;--> statement-breakpoint
ALTER TABLE "boards" ALTER COLUMN "position" SET DEFAULT 1000;--> statement-breakpoint
ALTER TABLE "boards" ALTER COLUMN "position" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "cards" ALTER COLUMN "position" SET DATA TYPE double precision USING "position"::double precision;--> statement-breakpoint
ALTER TABLE "cards" ALTER COLUMN "position" SET DEFAULT 1000;--> statement-breakpoint
ALTER TABLE "cards" ALTER COLUMN "position" SET NOT NULL;