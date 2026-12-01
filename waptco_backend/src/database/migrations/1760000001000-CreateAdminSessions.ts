import { MigrationInterface, QueryRunner } from 'typeorm';
export class CreateAdminSessions1760000001000 implements MigrationInterface {
  name = 'CreateAdminSessions1760000001000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      `CREATE TABLE admins (id char(36) NOT NULL PRIMARY KEY, full_name varchar(120) NOT NULL, email varchar(255) NOT NULL UNIQUE, password_hash varchar(255) NOT NULL, status varchar(16) NOT NULL DEFAULT 'active', permissions json NOT NULL, bootstrap_key varchar(20) NULL UNIQUE, created_at datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)) ENGINE=InnoDB`,
    );
    await q.query(
      `CREATE TABLE sessions (id char(64) NOT NULL PRIMARY KEY, admin_id char(36) NOT NULL, csrf_hash char(64) NOT NULL, expires_at datetime(3) NOT NULL, INDEX idx_session_expiry (expires_at), CONSTRAINT fk_session_admin FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE) ENGINE=InnoDB`,
    );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE sessions');
    await q.query('DROP TABLE admins');
  }
}
