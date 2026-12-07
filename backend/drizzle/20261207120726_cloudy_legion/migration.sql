ALTER INDEX "cards_position_idx" RENAME TO "cards_column_position_idx";--> statement-breakpoint
DROP INDEX "cards_column_position_idx";--> statement-breakpoint
CREATE INDEX "cards_column_position_idx" ON "cards" ("column_id","position");