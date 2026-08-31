import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable(
  "projects",
  {
    id: text("id").primaryKey(),
    ownerEmail: text("owner_email").notNull(),
    name: text("name").notNull(),
    topic: text("topic").notNull(),
    domain: text("domain"),
    country: text("country").notNull(),
    language: text("language").notNull(),
    businessType: text("business_type").notNull(),
    audience: text("audience").notNull(),
    goal: text("goal").notNull(),
    articlesPerWeek: integer("articles_per_week").notNull(),
    status: text("status").notNull().default("ready"),
    mode: text("mode").notNull().default("demo"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("projects_owner_idx").on(table.ownerEmail),
    index("projects_updated_idx").on(table.updatedAt),
  ],
);

export const analyses = sqliteTable(
  "analyses",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    payload: text("payload").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("analyses_project_idx").on(table.projectId)],
);
