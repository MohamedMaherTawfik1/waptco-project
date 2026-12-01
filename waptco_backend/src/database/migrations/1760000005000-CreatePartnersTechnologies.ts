import { MigrationInterface, QueryRunner } from 'typeorm';
export class CreatePartnersTechnologies1760000005000 implements MigrationInterface {
  name = 'CreatePartnersTechnologies1760000005000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'CREATE TABLE partners_mutation_lock (id int NOT NULL PRIMARY KEY) ENGINE=InnoDB',
    );
    await q.query('INSERT INTO partners_mutation_lock (id) VALUES (1)');
    await q.query(
      `CREATE TABLE partners (id char(36) NOT NULL PRIMARY KEY, name json NOT NULL, sector json NOT NULL, description json NOT NULL, \`group\` json NOT NULL, based_in json NOT NULL, link_label json NOT NULL, source_note json NOT NULL, relationship_type varchar(32) NOT NULL, external_link text NULL, logo varchar(255) NOT NULL, published tinyint(1) NOT NULL DEFAULT 1, show_in_hero tinyint(1) NOT NULL DEFAULT 0, display_order int NOT NULL, deleted_at datetime(3) NULL, active_order int GENERATED ALWAYS AS (IF(deleted_at IS NULL, display_order, NULL)) STORED, UNIQUE KEY uq_partner_active_order (active_order)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    );
    await q.query(
      `CREATE TABLE technology_categories (id char(36) NOT NULL PRIMARY KEY, name json NOT NULL, description json NOT NULL, display_order int NOT NULL, deleted_at datetime(3) NULL, active_order int GENERATED ALWAYS AS (IF(deleted_at IS NULL, display_order, NULL)) STORED, UNIQUE KEY uq_technology_category_active_order (active_order)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    );
    for (const permission of [
      'partners-technologies:read',
      'partners-technologies:write',
      'partners-technologies:delete',
    ])
      await q.query(
        "UPDATE admins SET permissions = JSON_ARRAY_APPEND(permissions, '$', ?) WHERE bootstrap_key='first' AND NOT JSON_CONTAINS(permissions, JSON_QUOTE(?))",
        [permission, permission],
      );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE technology_categories');
    await q.query('DROP TABLE partners');
    await q.query('DROP TABLE partners_mutation_lock');
  }
}
