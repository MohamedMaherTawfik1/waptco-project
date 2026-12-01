import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateActivityLogs1760000000000 implements MigrationInterface {
  name = 'CreateActivityLogs1760000000000';
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE activity_logs (
      id char(36) NOT NULL,
      type varchar(48) NOT NULL,
      occurred_at datetime(3) NOT NULL,
      admin_id char(36) NOT NULL,
      admin_name varchar(120) NOT NULL,
      item_type varchar(80) NULL,
      item_id varchar(120) NULL,
      item_name varchar(255) NULL,
      enquiry_reference varchar(120) NULL,
      enquiry_status varchar(16) NULL,
      PRIMARY KEY (id),
      INDEX idx_activity_occurred_id (occurred_at, id),
      INDEX idx_activity_admin_occurred (admin_id, occurred_at)
    ) ENGINE=InnoDB`);
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE activity_logs');
  }
}
