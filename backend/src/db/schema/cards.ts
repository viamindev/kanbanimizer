import { pgTable, text, timestamp, uuid, integer, index } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { boardColumns } from "./columns";

export const boardColumnCards = pgTable(
    "board_column_cards",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        title: text("name").default("Card title").notNull(),
        description: text("description"),
        columnId: uuid("column_id")
                    .notNull()
                    .references(() => boardColumns.id, {
                        onDelete: "cascade"
                    }),
        createdByUserId: uuid("created_by_user_id")
                    .notNull()
                    .references(() => usersTable.id, {
                        onDelete: "restrict"
                    }),
        position: integer("position").default(0).notNull(),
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
                    $onUpdate(() => new Date())
    },
    (table) => [
        index("cards_column_position_idx").on(table.columnId, table.position)
    ],
)