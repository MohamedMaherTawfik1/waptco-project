import * as argon2 from 'argon2';
import dataSource from '../data-source';
import { AdminEntity } from '../../modules/admins/entities/admin.entity';
import { ADMIN_PERMISSIONS } from '../../modules/auth/permission-catalog';

const DEV_ADMIN_EMAIL = (process.env.DEV_ADMIN_EMAIL || 'waptco@gmail.com')
  .trim()
  .toLowerCase();
const DEV_ADMIN_NAME = (process.env.DEV_ADMIN_NAME || 'WAPTCO Admin').trim();
const DEV_ADMIN_PASSWORD = process.env.DEV_ADMIN_PASSWORD || 'w@ptcosite123';

async function seedAdmin() {
  await dataSource.initialize();
  const runner = dataSource.createQueryRunner();
  await runner.connect();

  let locked = false;
  try {
    const lockResult = (await runner.query(
      "SELECT GET_LOCK('waptco:seed-admin', 10) AS acquired",
    )) as Array<{ acquired: number | null }>;

    if (lockResult[0]?.acquired !== 1) {
      throw new Error('Could not acquire seed-admin database lock');
    }
    locked = true;

    await runner.startTransaction();

    const permissions = [...ADMIN_PERMISSIONS, '*'];
    const passwordHash = await argon2.hash(DEV_ADMIN_PASSWORD);

    // Look for existing admin with this email (including soft-deleted)
    let admin = await runner.manager.findOne(AdminEntity, {
      where: { email: DEV_ADMIN_EMAIL },
      withDeleted: true,
    });

    if (admin) {
      // Idempotent update: ensure active, restore if deleted, update password hash & permissions
      admin.fullName = DEV_ADMIN_NAME;
      admin.passwordHash = passwordHash;
      admin.status = 'active';
      admin.permissions = permissions;
      admin.deletedAt = null;
      if (!admin.bootstrapKey) {
        admin.bootstrapKey = 'waptco-dev-admin';
      }
      await runner.manager.save(admin);
      process.stdout.write(
        `Development admin '${DEV_ADMIN_EMAIL}' updated successfully.\n`,
      );
    } else {
      // Create new admin
      admin = runner.manager.create(AdminEntity, {
        email: DEV_ADMIN_EMAIL,
        fullName: DEV_ADMIN_NAME,
        passwordHash,
        status: 'active',
        permissions,
        bootstrapKey: 'waptco-dev-admin',
      });
      await runner.manager.save(admin);
      process.stdout.write(
        `Development admin '${DEV_ADMIN_EMAIL}' created successfully.\n`,
      );
    }

    await runner.commitTransaction();
  } catch (error) {
    if (runner.isTransactionActive) {
      await runner.rollbackTransaction();
    }
    throw error;
  } finally {
    if (locked) {
      await runner.query("SELECT RELEASE_LOCK('waptco:seed-admin')");
    }
    await runner.release();
    await dataSource.destroy();
  }
}

seedAdmin()
  .then(() => {
    process.exit(0);
  })
  .catch((error: unknown) => {
    process.stderr.write(
      (error instanceof Error ? error.message : 'Admin seeder failed') + '\n',
    );
    process.exit(1);
  });
