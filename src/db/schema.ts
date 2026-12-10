import { boolean, pgTable, text, varchar } from "drizzle-orm/pg-core";
import { createId } from "@paralleldrive/cuid2";

function createItemsTable<TName extends string>(tableName: TName) {
  return pgTable(tableName, {
    id: text("id").primaryKey().$defaultFn(createId),
    name: varchar("name", { length: 256 }).notNull().unique(),
    checked: boolean("checked").notNull().default(false),
    recurring: boolean("recurring").notNull().default(false),
  });
}

export const prod_items = createItemsTable("prod_items");
export const dev_items = createItemsTable("dev_items");

export const items =
  process.env.POSTGRES_PREFIX === "prod_" ? prod_items : dev_items;

export type Item = typeof items.$inferSelect;
