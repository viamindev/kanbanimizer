import { index, pgTable, primaryKey, timestamp, uuid } from "drizzle-orm/pg-core"
import { usersTable } from "./users"
import { cardsTable } from "./cards"

export const cardMembersTable = pgTable(
    "card_members",
    {
        cardId: uuid("card_id")
            .notNull()
            .references(() => cardsTable.id, { onDelete: "cascade" }),

        userId: uuid("user_id")
            .notNull()
            .references(() => usersTable.id, {onDelete: "cascade"}),

        assignedAt: timestamp("assigned_at", { withTimezone: true, mode: "date" })
            .defaultNow()
            .notNull()
    },
    (table) => [
        primaryKey({ columns: [table.cardId, table.userId] }),
        index("card_members_user_idx").on(table.userId)
    ]
)