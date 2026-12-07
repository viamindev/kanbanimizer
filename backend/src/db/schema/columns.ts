import { pgTable, text, uuid, index, doublePrecision } from "drizzle-orm/pg-core";
import { boardsTable } from "./boards";

export const columnsTable = pgTable(
    "columns",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        boardId: uuid("board_id")
            .notNull()
            .references(() => boardsTable.id, {
                onDelete: "cascade"
        }),
        name: text("name").notNull(),
        color: text("color").notNull().default("#ffe100"),
        position: doublePrecision("position").notNull().default(1000),
    },
    (table) => [
        index("columns_board_position_idx").on(table.boardId, table.position)
    ],
)

export type Column = typeof columnsTable.$inferSelect;