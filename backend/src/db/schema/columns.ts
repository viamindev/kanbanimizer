import { pgTable, text, timestamp, uuid, integer, index } from "drizzle-orm/pg-core";
import { boardsTable } from "./boards";
import { usersTable } from "./users";

export const boardColumns = pgTable(
    "board_columns",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        title: text("name").notNull().default("default column title"),
        createdByUserId: uuid("created_by_user_id")
                    .notNull()
                    .references(() => usersTable.id, {
                        onDelete: "restrict"
                    }),
        boardId: uuid("board_id")
            .notNull()
            .references(() => boardsTable.id, {
                onDelete:"cascade"
            }),
        position: integer("position").notNull().default(0),
        createdAt:
            timestamp("created_at", {
                withTimezone: true,
                mode: "date",
            }).
                defaultNow().
                notNull(),
        updatedAt:
            timestamp("updated_at",
                {
                    withTimezone: true,
                    mode: "date",
                }).
                    defaultNow().
                    notNull().
                    $onUpdate(() => new Date()),
    },
    (table) => [
        index("boards_columns_board_position_idx").on(table.boardId, table.position)
    ],
)