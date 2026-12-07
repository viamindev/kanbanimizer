LOCK TABLE "boards", "cards" IN ACCESS EXCLUSIVE MODE;--> statement-breakpoint
DO $$
BEGIN
	-- The old cards table has no board reference to derive column_id from.
	IF EXISTS (SELECT FROM "cards") THEN
		RAISE EXCEPTION 'Legacy cards need a board-to-column mapping before this migration';
	END IF;

	IF EXISTS (SELECT FROM "boards" WHERE "status" <> 0) THEN
		RAISE EXCEPTION 'Legacy boards have non-default status values that must be migrated before dropping status';
	END IF;
END;
$$;--> statement-breakpoint
CREATE TABLE "columns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"board_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text DEFAULT '#ffe100' NOT NULL,
	"position" double precision DEFAULT 1000 NOT NULL
);
--> statement-breakpoint
INSERT INTO "columns" ("id", "board_id", "name", "position")
SELECT
	("entry"."value" ->> 'id')::uuid,
	"boards"."id",
	"entry"."value" ->> 'name',
	"entry"."ordinality"::double precision * 1000
FROM "boards"
CROSS JOIN LATERAL jsonb_array_elements("boards"."columns") WITH ORDINALITY AS "entry" ("value", "ordinality");--> statement-breakpoint
ALTER TABLE "cards" ADD COLUMN "column_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "cards" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "cards" DROP COLUMN "icon_path";--> statement-breakpoint
ALTER TABLE "boards" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "boards" DROP COLUMN "columns";--> statement-breakpoint
ALTER TABLE "cards" ALTER COLUMN "name" SET DEFAULT 'Title';--> statement-breakpoint
ALTER TABLE "cards" ALTER COLUMN "description" SET DEFAULT 'Description...';--> statement-breakpoint
CREATE INDEX "board_position_idx" ON "columns" ("board_id","position");--> statement-breakpoint
ALTER TABLE "cards" ADD CONSTRAINT "cards_column_id_columns_id_fkey" FOREIGN KEY ("column_id") REFERENCES "columns"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "columns" ADD CONSTRAINT "columns_board_id_boards_id_fkey" FOREIGN KEY ("board_id") REFERENCES "boards"("id") ON DELETE CASCADE;
