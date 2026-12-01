import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUpdatedAt1760000014000 implements MigrationInterface {
  name = 'AddUpdatedAt1760000014000';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of [
      'admins',
      'chemical_catalogue_rows',
      'enquiries',
      'industries',
      'partners',
      'technology_categories',
      'resource_categories',
      'resources',
      'enquiry_type_identities',
      'seo_pages',
      'solutions',
    ]) {
      await queryRunner.query(
        `ALTER TABLE \`${table}\` ADD COLUMN updated_at datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)`,
      );
    }

    for (const table of ['pages_home', 'site_settings']) {
      await queryRunner.query(
        `UPDATE \`${table}\` SET last_updated_at = CURRENT_TIMESTAMP(3) WHERE last_updated_at IS NULL`,
      );
      await queryRunner.query(
        `ALTER TABLE \`${table}\` MODIFY COLUMN last_updated_at datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)`,
      );
    }

    await queryRunner.query(
      'UPDATE chemical_catalogue_state SET updated_at = CURRENT_TIMESTAMP(3) WHERE updated_at IS NULL',
    );
    await queryRunner.query(
      'ALTER TABLE chemical_catalogue_state MODIFY COLUMN updated_at datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE chemical_catalogue_state MODIFY COLUMN updated_at datetime(3) NULL DEFAULT NULL',
    );
    for (const table of ['pages_home', 'site_settings']) {
      await queryRunner.query(
        `ALTER TABLE \`${table}\` MODIFY COLUMN last_updated_at datetime(3) NULL DEFAULT NULL`,
      );
    }
    for (const table of [
      'admins',
      'chemical_catalogue_rows',
      'enquiries',
      'industries',
      'partners',
      'technology_categories',
      'resource_categories',
      'resources',
      'enquiry_type_identities',
      'seo_pages',
      'solutions',
    ]) {
      await queryRunner.query(
        `ALTER TABLE \`${table}\` DROP COLUMN updated_at`,
      );
    }
  }
}
