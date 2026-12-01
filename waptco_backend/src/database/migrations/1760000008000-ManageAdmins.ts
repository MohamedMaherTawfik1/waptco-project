import { MigrationInterface, QueryRunner } from 'typeorm';
export class ManageAdmins1760000008000 implements MigrationInterface {
  name = 'ManageAdmins1760000008000';
  async up(q: QueryRunner): Promise<void> {
    const duplicates = (await q.query(
      'SELECT LOWER(TRIM(email)) AS normalized_email FROM admins GROUP BY LOWER(TRIM(email)) HAVING COUNT(*) > 1 LIMIT 1',
    )) as unknown as unknown[];
    if (duplicates.length)
      throw new Error(
        'Resolve case-insensitive duplicate admin emails before applying ManageAdmins',
      );
    await q.query(
      'CREATE TABLE admin_mutation_lock (id int NOT NULL PRIMARY KEY) ENGINE=InnoDB',
    );
    await q.query('INSERT INTO admin_mutation_lock (id) VALUES (1)');
    await q.query(
      'ALTER TABLE admins ADD COLUMN deleted_at datetime(3) NULL, ADD COLUMN last_sign_in_at datetime(3) NULL',
    );
    await q.query(
      'ALTER TABLE admins DROP INDEX email, ADD COLUMN active_email varchar(255) GENERATED ALWAYS AS (IF(deleted_at IS NULL, LOWER(TRIM(email)), NULL)) STORED, ADD UNIQUE KEY uq_admin_active_email (active_email)',
    );
    await q.query('CREATE INDEX idx_sessions_admin ON sessions(admin_id)');
  }
  async down(q: QueryRunner): Promise<void> {
    // Refuse to lose recoverable accounts or create an invalid old unique index.
    const rows = (await q.query(
      'SELECT COUNT(*) AS count FROM admins WHERE deleted_at IS NOT NULL',
    )) as unknown as Array<{ count: number }>;
    if (Number(rows[0]?.count) > 0)
      throw new Error(
        'Restore or permanently delete all deleted admins before reverting this migration',
      );
    await q.query('DROP INDEX idx_sessions_admin ON sessions');
    await q.query(
      'ALTER TABLE admins DROP INDEX uq_admin_active_email, DROP COLUMN active_email, ADD UNIQUE KEY email (email), DROP COLUMN last_sign_in_at, DROP COLUMN deleted_at',
    );
    await q.query('DROP TABLE admin_mutation_lock');
  }
}
