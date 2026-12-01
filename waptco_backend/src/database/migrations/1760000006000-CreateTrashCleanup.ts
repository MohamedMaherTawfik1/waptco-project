import { MigrationInterface, QueryRunner } from 'typeorm';
export class CreateTrashCleanup1760000006000 implements MigrationInterface {
  name = 'CreateTrashCleanup1760000006000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'ALTER TABLE activity_logs MODIFY item_name varchar(400) NULL',
    );
    await q.query(
      'CREATE TABLE trash_file_cleanup (id char(36) NOT NULL PRIMARY KEY, storage_type varchar(16) NOT NULL, file_data json NOT NULL, created_at datetime(3) NOT NULL) ENGINE=InnoDB',
    );
    for (const permission of ['trash:read', 'trash:restore', 'trash:delete'])
      await q.query(
        "UPDATE admins SET permissions = JSON_ARRAY_APPEND(permissions, '$', ?) WHERE bootstrap_key='first' AND NOT JSON_CONTAINS(permissions, JSON_QUOTE(?))",
        [permission, permission],
      );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query(
      'DROP TABLE trash_file_cleanup',
    ); /* Preserve longer audit names on rollback. */
  }
}
