import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMediaSaveDrafts1760000009000 implements MigrationInterface {
  name = 'CreateMediaSaveDrafts1760000009000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE media_save_drafts (
      id char(36) NOT NULL PRIMARY KEY,
      module varchar(32) NOT NULL,
      payload json NOT NULL,
      created_at datetime(3) NOT NULL,
      INDEX idx_media_save_drafts_created (created_at)
    ) ENGINE=InnoDB`);
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE media_save_drafts');
  }
}
