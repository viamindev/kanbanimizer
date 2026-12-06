import { pgTable, text, timestamp, uuid, index, pgEnum, doublePrecision } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const statusEnum = pgEnum(
  "status",
  ["todo", "in progress", "in review", "done"],
)

export const cards = pgTable(
    "cards",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        status: statusEnum("status").default("todo").notNull(),
        title: text("name").default("Card title").notNull(),
        description: text("description"),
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
        icon: text("icon_path")
    },
    (table) => [
        index("cards_column_position_idx").on(table.position)
    ],
)