import { MigrationInterface, QueryRunner } from 'typeorm';
export class CreateChemicalCatalogue1760000007000 implements MigrationInterface {
  name = 'CreateChemicalCatalogue1760000007000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'CREATE TABLE chemical_catalogue_state (id int NOT NULL PRIMARY KEY, updated_at datetime(3) NULL) ENGINE=InnoDB',
    );
    await q.query(
      'INSERT INTO chemical_catalogue_state (id, updated_at) VALUES (1, NULL)',
    );
    await q.query(
      'CREATE TABLE chemical_catalogue_rows (id char(36) NOT NULL PRIMARY KEY, category json NOT NULL, families json NOT NULL, availability varchar(20) NOT NULL, display_order int NOT NULL, deleted_at datetime(3) NULL, active_order int GENERATED ALWAYS AS (IF(deleted_at IS NULL, display_order, NULL)) STORED, UNIQUE KEY uq_chemical_catalogue_active_order (active_order)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4',
    );
    for (const permission of [
      'chemical-catalogue:read',
      'chemical-catalogue:write',
      'chemical-catalogue:delete',
    ])
      await q.query(
        "UPDATE admins SET permissions = JSON_ARRAY_APPEND(permissions, '$', ?) WHERE bootstrap_key='first' AND NOT JSON_CONTAINS(permissions, JSON_QUOTE(?))",
        [permission, permission],
      );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE chemical_catalogue_rows');
    await q.query('DROP TABLE chemical_catalogue_state');
  }
}
