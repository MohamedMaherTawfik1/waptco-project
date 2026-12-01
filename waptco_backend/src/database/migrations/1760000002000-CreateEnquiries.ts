import { MigrationInterface, QueryRunner } from 'typeorm';
export class CreateEnquiries1760000002000 implements MigrationInterface {
  name = 'CreateEnquiries1760000002000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE enquiries (
      id int unsigned NOT NULL AUTO_INCREMENT PRIMARY KEY,
      type varchar(120) NOT NULL, full_name varchar(160) NOT NULL,
      organisation varchar(200) NOT NULL, email varchar(255) NOT NULL,
      telephone varchar(40) NULL, country_city varchar(200) NULL,
      message mediumtext NOT NULL, technical_details mediumtext NULL,
      language varchar(2) NOT NULL, status varchar(16) NOT NULL DEFAULT 'New',
      received_at datetime(3) NOT NULL, deleted_at datetime(3) NULL,
      INDEX idx_enquiries_received_id (received_at, id),
      INDEX idx_enquiries_status_deleted (status, deleted_at)
    ) ENGINE=InnoDB AUTO_INCREMENT=1000 DEFAULT CHARSET=utf8mb4`);
    for (const permission of [
      'enquiries:read',
      'enquiries:write',
      'enquiries:delete',
    ]) {
      await q.query(
        `UPDATE admins SET permissions = JSON_ARRAY_APPEND(permissions, '$', ?) WHERE bootstrap_key = 'first' AND NOT JSON_CONTAINS(permissions, JSON_QUOTE(?))`,
        [permission, permission],
      );
    }
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE enquiries');
  }
}
