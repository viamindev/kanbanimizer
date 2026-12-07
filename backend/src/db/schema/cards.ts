import { pgTable, text, timestamp, uuid, index, doublePrecision } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { columnsTable } from "./columns";


export const cardsTable = pgTable(
    "cards",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        columnId: uuid("column_id")
            .notNull()
            .references(() => columnsTable.id, {
                onDelete: "cascade"
            }),
        title: text("name").default("Title").notNull(),
        description: text("description").default("Description..."),
        createdByUserId: uuid("created_by_user_id")
            .notNull()
            .references(() => usersTable.id, {
                onDelete: "restrict"
            }),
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

        position: doublePrecision("position").notNull().default(1000),
        backgroundColor: text("background_color").notNull().default("#FFFFFF"),
        textColor: text("text_color").notNull().default("#000000"),
    },
    (table) => [
        index("cards_column_position_idx").on(table.columnId, table.position)
    ],
)