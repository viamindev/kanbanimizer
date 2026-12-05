import { pgTable, text, timestamp, uuid, boolean, index } from "drizzle-orm/pg-core";
import { sectionsTable } from "./sections";
import { usersTable } from "./users";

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
    },
    (table) => [
        index("boards_section_idx").on(table.sectionId)
    ],
)

export type Board = typeof boardsTable.$inferSelect;