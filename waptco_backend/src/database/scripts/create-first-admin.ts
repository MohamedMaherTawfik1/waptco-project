import * as argon2 from 'argon2';
import { isEmail } from 'class-validator';
import dataSource from '../data-source';
import { AdminEntity } from '../../modules/admins/entities/admin.entity';

async function main() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (
    !email ||
    email.length > 255 ||
    !isEmail(email) ||
    !name ||
    name.length > 120 ||
    !password ||
    password.length < 12 ||
    password.length > 1024
  )
    throw new Error(
      'Set a valid BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_NAME and BOOTSTRAP_ADMIN_PASSWORD (12–1024 characters).',
    );
  await dataSource.initialize();
  const runner = dataSource.createQueryRunner();
  await runner.connect();
  let locked = false;
  try {
    const result = (await runner.query(
      "SELECT GET_LOCK('waptco:first-admin', 10) AS acquired",
    )) as Array<{ acquired: number | null }>;
    if (result[0]?.acquired !== 1)
      throw new Error('Could not acquire first-admin lock');
    locked = true;
    await runner.startTransaction();
    if (await runner.manager.count(AdminEntity, { withDeleted: true }))
      throw new Error(
        'An admin already exists; refusing to create another first admin.',
      );
    const admin = runner.manager.create(AdminEntity, {
      email,
      fullName: name,
      passwordHash: await argon2.hash(password),
      status: 'active',
      permissions: [
        'activity-log:read',
        'enquiries:read',
        'enquiries:write',
        'enquiries:delete',
        'settings:read',
        'settings:write',
        'resources:read',
        'resources:write',
        'resources:delete',
        'partners-technologies:read',
        'partners-technologies:write',
        'partners-technologies:delete',
        'trash:read',
        'trash:restore',
        'trash:delete',
        'chemical-catalogue:read',
        'chemical-catalogue:write',
        'chemical-catalogue:delete',
        'admins:read',
        'admins:write',
        'admins:delete',
      ],
      bootstrapKey: 'first',
    });
    await runner.manager.save(admin);
    await runner.commitTransaction();
    process.stdout.write('First admin created.\n');
  } catch (error) {
    if (runner.isTransactionActive) await runner.rollbackTransaction();
    throw error;
  } finally {
    if (locked) await runner.query("SELECT RELEASE_LOCK('waptco:first-admin')");
    await runner.release();
    await dataSource.destroy();
  }
}
void main().catch((error: unknown) => {
  process.stderr.write(
    (error instanceof Error ? error.message : 'Bootstrap failed') + '\n',
  );
  process.exitCode = 1;
});
