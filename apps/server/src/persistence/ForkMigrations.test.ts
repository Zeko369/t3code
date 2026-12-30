import { assert, it } from "@effect/vitest";
import * as NodeSqliteClient from "@t3tools/shared/nodeSqliteClient";
import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

import { hasPendingForkMigrations, runDatabaseMigrations } from "./ForkMigrations.ts";
import { migrationManifest, runMigrations } from "./Migrations.ts";

it.effect.each(["upstream", "local preview", "previous fork"] as const)(
  "upgrades %s and keeps the histories independent",
  (source) =>
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      yield* runMigrations({ toMigrationInclusive: 127 });
      yield* sql`
        INSERT INTO projection_projects (project_id, title, workspace_root, scripts_json, created_at, updated_at)
        VALUES ('test-project', 'Test', '/tmp/test-project', '[]', '2026-01-01', '2026-01-01')
      `;
      if (source === "local preview") {
        yield* sql`ALTER TABLE projection_projects ADD COLUMN project_view TEXT`;
        yield* sql`UPDATE projection_projects SET project_view = 'work'`;
        yield* sql`
          INSERT INTO effect_sql_migrations (migration_id, name) VALUES (128, 'ProjectionProjectsView')
        `;
      }

      if (source === "previous fork") {
        yield* runMigrations();
        yield* sql`CREATE TABLE fork_schema_migrations (migration_id INTEGER PRIMARY KEY, name TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`;
        yield* sql`INSERT INTO fork_schema_migrations (migration_id, name) VALUES (1, 'ProjectViews')`;
        yield* sql`CREATE TABLE fork_project_views (project_id TEXT PRIMARY KEY, project_view TEXT NOT NULL)`;
        yield* sql`INSERT INTO fork_project_views VALUES ('test-project', 'home')`;
      }

      assert.isTrue(yield* hasPendingForkMigrations());
      yield* runDatabaseMigrations();
      assert.isFalse(yield* hasPendingForkMigrations());
      yield* runDatabaseMigrations();

      assert.deepEqual(
        (yield* sql<{ readonly id: number; readonly name: string }>`
          SELECT migration_id AS id, name FROM effect_sql_migrations ORDER BY migration_id
        `).map(({ id, name }) => [id, name] as const),
        migrationManifest,
      );
      assert.deepEqual(yield* sql`SELECT migration_id, name FROM fork_schema_migrations`, [
        { migration_id: 1, name: "ProjectViews" },
        { migration_id: 2, name: "NamedViews" },
      ]);
      assert.deepEqual(
        yield* sql`SELECT project_id, names_json FROM fork_project_views`,
        source === "upstream"
          ? []
          : [
              {
                project_id: "test-project",
                names_json: source === "local preview" ? '["Work"]' : '["Home"]',
              },
            ],
      );
      assert.deepEqual(
        yield* sql`SELECT name FROM pragma_table_info('projection_projects') WHERE name = 'project_view'`,
        [],
      );
    }).pipe(Effect.provide(NodeSqliteClient.layer({ filename: ":memory:" }))),
);
