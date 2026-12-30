import * as Effect from "effect/Effect";
import * as Migrator from "effect/sql/Migrator";
import * as SqlClient from "effect/sql/SqlClient";

import { migrationManifest, runMigrations } from "./Migrations.ts";

const previewLedgerEntry = {
  id: 128,
  name: "ProjectionProjectsView",
};

const hasPreviewMigration = Effect.fn("ForkMigrations.hasPreviewMigration")(function* () {
  if (
    migrationManifest.some(
      ([id, name]) => id === previewLedgerEntry.id && name === previewLedgerEntry.name,
    )
  ) {
    return false;
  }
  const sql = yield* SqlClient.SqlClient;
  const ledger = yield* sql`
    SELECT 1 FROM sqlite_schema WHERE name = 'effect_sql_migrations' AND type = 'table'
  `;
  if (ledger.length === 0) return false;
  const preview = yield* sql`
    SELECT 1 FROM effect_sql_migrations
    WHERE migration_id = ${previewLedgerEntry.id} AND name = ${previewLedgerEntry.name}
  `;
  return preview.length > 0;
});

const migrations = {
  "1_ProjectViews": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE fork_project_views (
        project_id TEXT NOT NULL PRIMARY KEY REFERENCES projection_projects(project_id) ON DELETE CASCADE,
        project_view TEXT NOT NULL CHECK (project_view IN ('home', 'work'))
      )
    `;
    if (yield* hasPreviewMigration()) {
      yield* sql`
        INSERT INTO fork_project_views (project_id, project_view)
        SELECT project_id, project_view FROM projection_projects WHERE project_view IN ('home', 'work')
      `;
    }
  }),
  "2_NamedViews": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE fork_project_views RENAME TO fork_legacy_project_views`;
    yield* sql`
      CREATE TABLE fork_project_views (
        project_id TEXT NOT NULL PRIMARY KEY REFERENCES projection_projects(project_id) ON DELETE CASCADE,
        names_json TEXT NOT NULL
      )
    `;
    yield* sql`
      INSERT INTO fork_project_views (project_id, names_json)
      SELECT project_id, json_array(CASE project_view WHEN 'home' THEN 'Home' ELSE 'Work' END)
      FROM fork_legacy_project_views
    `;
    yield* sql`DROP TABLE fork_legacy_project_views`;
  }),
};

const runForkMigrations = Migrator.make({})({
  loader: Migrator.fromRecord(migrations),
  table: "fork_schema_migrations",
});

export const hasPendingForkMigrations = Effect.fn("ForkMigrations.hasPending")(function* () {
  const sql = yield* SqlClient.SqlClient;
  const ledger = yield* sql`
    SELECT 1 FROM sqlite_schema WHERE name = 'fork_schema_migrations' AND type = 'table'
  `;
  if (ledger.length === 0) return true;
  const [head] = yield* sql<{ readonly id: number | null }>`
    SELECT MAX(migration_id) AS id FROM fork_schema_migrations
  `;
  return (head?.id ?? 0) < Object.keys(migrations).length || (yield* hasPreviewMigration());
});

export const runDatabaseMigrations = Effect.fn("ForkMigrations.runDatabaseMigrations")(
  function* () {
    if (yield* hasPreviewMigration()) {
      // Move the preview's data before freeing migration 128 for the upstream schema.
      yield* runForkMigrations;
      const sql = yield* SqlClient.SqlClient;
      yield* sql.withTransaction(
        Effect.gen(function* () {
          yield* sql`ALTER TABLE projection_projects DROP COLUMN project_view`;
          yield* sql`
          DELETE FROM effect_sql_migrations
          WHERE migration_id = ${previewLedgerEntry.id} AND name = ${previewLedgerEntry.name}
        `;
        }),
      );
    }
    yield* runMigrations();
    if (yield* hasPendingForkMigrations()) yield* runForkMigrations;
  },
);
