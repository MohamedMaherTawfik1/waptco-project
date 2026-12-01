import { MigrationInterface, QueryRunner } from 'typeorm';
import {
  PAGES,
  defaultContent,
} from '../../modules/pages-home/pages-home.defaults';
export class CreatePagesHome1760000013000 implements MigrationInterface {
  name = 'CreatePagesHome1760000013000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'CREATE TABLE IF NOT EXISTS pages_home (`key` varchar(32) NOT NULL PRIMARY KEY, content json NOT NULL, last_updated_at datetime(3) NULL, updated_by_id char(36) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4',
    );
    for (const page of PAGES)
      await q.query(
        'INSERT IGNORE INTO pages_home (`key`, content) VALUES (?, ?)',
        [page.key, JSON.stringify(defaultContent(page))],
      );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE pages_home');
  }
}
