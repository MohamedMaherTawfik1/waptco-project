import { MigrationInterface, QueryRunner } from 'typeorm';
import {
  defaultIndustries,
  INDUSTRY_KEYS,
} from '../../modules/industries/industries.defaults';
export class CreateIndustries1760000011000 implements MigrationInterface {
  name = 'CreateIndustries1760000011000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'CREATE TABLE industries (`key` varchar(20) NOT NULL PRIMARY KEY, content json NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4',
    );
    const defaults = defaultIndustries();
    for (const key of INDUSTRY_KEYS)
      await q.query(
        'INSERT IGNORE INTO industries (`key`, content) VALUES (?, ?)',
        [key, JSON.stringify(defaults[key])],
      );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE industries');
  }
}
