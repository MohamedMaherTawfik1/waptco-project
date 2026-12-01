import { EntityManager, EntityTarget, ObjectLiteral } from 'typeorm';

/**
 * Calculates the next display order (MAX + 1) for a given entity table.
 */
export async function getNextDisplayOrder<T extends ObjectLiteral>(
  manager: EntityManager,
  entityTarget: EntityTarget<T>,
): Promise<number> {
  const result = await manager
    .createQueryBuilder(entityTarget, 'e')
    .select('MAX(e.displayOrder)', 'max')
    .getRawOne<{ max: string | number | null }>();
  const max = result?.max != null ? Number(result.max) : 0;
  return max > 0 ? max + 1 : 1;
}

/**
 * Shifts existing entities forward when a new entity is inserted at a specific position.
 */
export async function shiftDisplayOrdersForInsert<T extends ObjectLiteral>(
  manager: EntityManager,
  entityTarget: EntityTarget<T>,
  targetOrder: number,
): Promise<void> {
  if (targetOrder <= 0) return;
  await manager
    .createQueryBuilder()
    .update(entityTarget)
    .set({ displayOrder: () => 'display_order + 1' })
    .where('display_order >= :targetOrder', { targetOrder })
    .execute();
}

/**
 * Shifts existing entities when an entity moves from oldOrder to newOrder.
 */
export async function shiftDisplayOrdersForUpdate<T extends ObjectLiteral>(
  manager: EntityManager,
  entityTarget: EntityTarget<T>,
  oldOrder: number,
  newOrder: number,
): Promise<void> {
  if (oldOrder === newOrder || oldOrder <= 0 || newOrder <= 0) return;

  if (newOrder < oldOrder) {
    // Moved to earlier position: shift intermediate items forward
    await manager
      .createQueryBuilder()
      .update(entityTarget)
      .set({ displayOrder: () => 'display_order + 1' })
      .where('display_order >= :newOrder AND display_order < :oldOrder', {
        newOrder,
        oldOrder,
      })
      .execute();
  } else {
    // Moved to later position: shift intermediate items backward
    await manager
      .createQueryBuilder()
      .update(entityTarget)
      .set({ displayOrder: () => 'display_order - 1' })
      .where('display_order > :oldOrder AND display_order <= :newOrder', {
        oldOrder,
        newOrder,
      })
      .execute();
  }
}

/**
 * Shifts subsequent entities backward when an entity is deleted, filling the gap.
 */
export async function shiftDisplayOrdersForDelete<T extends ObjectLiteral>(
  manager: EntityManager,
  entityTarget: EntityTarget<T>,
  deletedOrder: number,
): Promise<void> {
  if (deletedOrder <= 0) return;
  await manager
    .createQueryBuilder()
    .update(entityTarget)
    .set({ displayOrder: () => 'display_order - 1' })
    .where('display_order > :deletedOrder', { deletedOrder })
    .execute();
}
