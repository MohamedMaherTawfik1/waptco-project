import { MigrationInterface, QueryRunner } from 'typeorm';
import { defaultSettings } from '../../modules/settings/settings.types';
export class CreateSettings1760000003000 implements MigrationInterface {
  name = 'CreateSettings1760000003000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'CREATE TABLE site_settings (id int NOT NULL PRIMARY KEY, payload json NOT NULL, last_updated_at datetime(3) NULL, updated_by_id char(36) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4',
    );
    await q.query('INSERT INTO site_settings (id, payload) VALUES (1, ?)', [
      JSON.stringify(defaultSettings()),
    ]);
    await q.query(
      'CREATE TABLE enquiry_type_identities (id char(36) NOT NULL PRIMARY KEY, name_en varchar(160) NOT NULL, name_ar varchar(160) NOT NULL, active tinyint(1) NOT NULL DEFAULT 1) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4',
    );
    await q.query(
      'ALTER TABLE enquiries ADD COLUMN type_id char(36) NULL, ADD COLUMN type_name_ar varchar(160) NULL, ADD INDEX idx_enquiries_type_id (type_id)',
    );
    for (const permission of ['settings:read', 'settings:write'])
      await q.query(
        "UPDATE admins SET permissions = JSON_ARRAY_APPEND(permissions, '$', ?) WHERE bootstrap_key = 'first' AND NOT JSON_CONTAINS(permissions, JSON_QUOTE(?))",
        [permission, permission],
      );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query(
      'ALTER TABLE enquiries DROP INDEX idx_enquiries_type_id, DROP COLUMN type_id, DROP COLUMN type_name_ar',
    );
    await q.query('DROP TABLE enquiry_type_identities');
    await q.query('DROP TABLE site_settings');
  }
}
