import { MigrationInterface, QueryRunner } from 'typeorm';
import {
  defaultSolutions,
  SOLUTION_KEYS,
} from '../../modules/solutions/solutions.defaults';
export class CreateSolutions1760000010000 implements MigrationInterface {
  name = 'CreateSolutions1760000010000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'CREATE TABLE solutions (`key` varchar(20) NOT NULL PRIMARY KEY, content json NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4',
    );
    const defaults = defaultSolutions();
    for (const key of SOLUTION_KEYS)
      await q.query(
        'INSERT IGNORE INTO solutions (`key`, content) VALUES (?, ?)',
        [key, JSON.stringify(defaults[key])],
      );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE solutions');
  }
}
