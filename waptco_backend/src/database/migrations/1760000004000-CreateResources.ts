import { MigrationInterface, QueryRunner } from 'typeorm';
export class CreateResources1760000004000 implements MigrationInterface {
  name = 'CreateResources1760000004000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'CREATE TABLE resource_mutation_lock (id int NOT NULL PRIMARY KEY) ENGINE=InnoDB',
    );
    await q.query('INSERT INTO resource_mutation_lock (id) VALUES (1)');
    await q.query(
      `CREATE TABLE resource_categories (id char(36) NOT NULL PRIMARY KEY, name json NOT NULL, slug varchar(160) NOT NULL, display_order int NOT NULL, deleted_at datetime(3) NULL, active_order int GENERATED ALWAYS AS (IF(deleted_at IS NULL, display_order, NULL)) STORED, active_slug varchar(160) GENERATED ALWAYS AS (IF(deleted_at IS NULL, slug, NULL)) STORED, UNIQUE KEY uq_category_active_order (active_order), UNIQUE KEY uq_category_active_slug (active_slug)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    );
    await q.query(
      `CREATE TABLE resources (id char(36) NOT NULL PRIMARY KEY, title json NOT NULL, description json NOT NULL, category_id char(36) NOT NULL, format varchar(12) NOT NULL DEFAULT 'PDF', pages int NULL, featured tinyint(1) NOT NULL DEFAULT 0, status varchar(12) NOT NULL DEFAULT 'Published', display_order int NOT NULL, file_en json NULL, file_ar json NULL, deleted_at datetime(3) NULL, active_order int GENERATED ALWAYS AS (IF(deleted_at IS NULL, display_order, NULL)) STORED, UNIQUE KEY uq_resource_active_order (active_order), KEY idx_resource_category (category_id,deleted_at,status), CONSTRAINT fk_resource_category FOREIGN KEY (category_id) REFERENCES resource_categories(id) ON DELETE RESTRICT) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    );
    for (const p of ['resources:read', 'resources:write', 'resources:delete'])
      await q.query(
        "UPDATE admins SET permissions = JSON_ARRAY_APPEND(permissions, '$', ?) WHERE bootstrap_key='first' AND NOT JSON_CONTAINS(permissions, JSON_QUOTE(?))",
        [p, p],
      );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE resources');
    await q.query('DROP TABLE resource_categories');
    await q.query('DROP TABLE resource_mutation_lock');
  }
}
