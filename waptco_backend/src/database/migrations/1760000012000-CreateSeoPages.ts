import { MigrationInterface, QueryRunner } from 'typeorm';
import { defaultSeo, SEO_PAGES } from '../../modules/seo/seo.defaults';
export class CreateSeoPages1760000012000 implements MigrationInterface {
  name = 'CreateSeoPages1760000012000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'CREATE TABLE seo_pages (`key` varchar(20) NOT NULL PRIMARY KEY, content json NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4',
    );
    for (const page of SEO_PAGES)
      await q.query(
        'INSERT IGNORE INTO seo_pages (`key`, content) VALUES (?, ?)',
        [page.key, JSON.stringify(defaultSeo())],
      );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE seo_pages');
  }
}
