import { pgTable, text, timestamp, uuid, boolean, index, real, jsonb, doublePrecision } from "drizzle-orm/pg-core";
import { sectionsTable } from "./sections";
import { usersTable } from "./users";

type CardStatus = {
    id: string;
    name: string;
}

export const boardsTable = pgTable(
    "boards",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        createdByUserId: uuid("created_by_user_id")
            .notNull()
            .references(() => usersTable.id, {
                onDelete: "restrict"
            }),
        sectionId: uuid("section_id")
            .notNull()
            .references(() => sectionsTable.id, {
                onDelete: "cascade"
        }),
        name: text("name").notNull(),
        description: text("description"),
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
        isCompleted: boolean("is_completed").default(false).notNull(),
        position: doublePrecision("position").notNull().default(1000),
        state: real("status").notNull().default(0.0),
        statuses: jsonb("card_statuses").$type<CardStatus[]>().notNull().default([]),
        backgroundColor: text("background_color").notNull().default("#FFFFFF"),
        textColor: text("text_color").notNull().default("#000000"),
        icon: text("icon_path")
    },
    (table) => [
        index("boards_section_idx").on(table.sectionId)
    ],
)

export type Board = typeof boardsTable.$inferSelect;
