import type { AnalysisInput, AnalysisResult, SavedProject } from "../lib/types";

async function getDatabase(): Promise<D1Database> {
  const { env } = await import("cloudflare:workers");
  const database = (env as unknown as { DB?: D1Database }).DB;
  if (!database) throw new Error("D1 database binding is unavailable");
  return database;
}

async function ensureSchema(database: D1Database) {
  await database.batch([
    database.prepare(`CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      owner_email TEXT NOT NULL,
      name TEXT NOT NULL,
      topic TEXT NOT NULL,
      domain TEXT,
      country TEXT NOT NULL,
      language TEXT NOT NULL,
      business_type TEXT NOT NULL,
      audience TEXT NOT NULL,
      goal TEXT NOT NULL,
      articles_per_week INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'ready',
      mode TEXT NOT NULL DEFAULT 'demo',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`),
    database.prepare(`CREATE TABLE IF NOT EXISTS analyses (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )`),
    database.prepare("CREATE INDEX IF NOT EXISTS projects_owner_idx ON projects(owner_email)"),
    database.prepare("CREATE INDEX IF NOT EXISTS projects_updated_idx ON projects(updated_at)"),
    database.prepare("CREATE INDEX IF NOT EXISTS analyses_project_idx ON analyses(project_id)"),
  ]);
}

export async function saveAnalysis(
  ownerEmail: string,
  input: AnalysisInput,
  result: AnalysisResult,
) {
  const database = await getDatabase();
  await ensureSchema(database);
  await database.batch([
    database
      .prepare(`INSERT INTO projects (
        id, owner_email, name, topic, domain, country, language, business_type,
        audience, goal, articles_per_week, status, mode, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(
        result.projectId,
        ownerEmail,
        result.projectName,
        input.topic,
        input.domain || null,
        input.country,
        input.language,
        input.businessType,
        input.audience,
        input.goal,
        input.articlesPerWeek,
        "ready",
        result.mode,
        result.generatedAt,
        result.generatedAt,
      ),
    database
      .prepare("INSERT INTO analyses (id, project_id, payload, created_at) VALUES (?, ?, ?, ?)")
      .bind(result.id, result.projectId, JSON.stringify(result), result.generatedAt),
  ]);
}

export async function listProjects(ownerEmail: string): Promise<SavedProject[]> {
  const database = await getDatabase();
  await ensureSchema(database);
  const response = await database
    .prepare(`SELECT id, name, topic, domain, country, status, mode,
      created_at AS createdAt, updated_at AS updatedAt
      FROM projects WHERE owner_email = ? ORDER BY updated_at DESC LIMIT 50`)
    .bind(ownerEmail)
    .all<SavedProject>();
  return response.results ?? [];
}

export async function getLatestAnalysis(ownerEmail: string): Promise<AnalysisResult | null> {
  const database = await getDatabase();
  await ensureSchema(database);
  const row = await database
    .prepare(`SELECT a.payload AS payload
      FROM analyses a JOIN projects p ON p.id = a.project_id
      WHERE p.owner_email = ? ORDER BY a.created_at DESC LIMIT 1`)
    .bind(ownerEmail)
    .first<{ payload: string }>();
  if (!row?.payload) return null;
  return JSON.parse(row.payload) as AnalysisResult;
}

export async function getProjectAnalysis(
  ownerEmail: string,
  projectId: string,
): Promise<AnalysisResult | null> {
  const database = await getDatabase();
  await ensureSchema(database);
  const row = await database
    .prepare(`SELECT a.payload AS payload
      FROM analyses a JOIN projects p ON p.id = a.project_id
      WHERE p.owner_email = ? AND p.id = ?
      ORDER BY a.created_at DESC LIMIT 1`)
    .bind(ownerEmail, projectId)
    .first<{ payload: string }>();
  if (!row?.payload) return null;
  return JSON.parse(row.payload) as AnalysisResult;
}
