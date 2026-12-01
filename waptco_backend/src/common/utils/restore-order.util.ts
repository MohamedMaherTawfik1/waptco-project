import { ObjectLiteral, Repository } from 'typeorm';
export async function adjustRestoredOrder<T extends ObjectLiteral>(
  repo: Repository<T>,
  order: number,
): Promise<{ order: number; message?: string }> {
  const other = await repo.findOne({ where: { order } as never });
  if (!other) return { order };
  const row = await repo
    .createQueryBuilder('item')
    .select('MAX(item.order)', 'maximum')
    .getRawOne<{ maximum: number | null }>();
  const next = Number(row?.maximum ?? 0) + 1;
  return {
    order: next,
    message: `Its order number was taken, so it moved to the end (Order ${next}).`,
  };
}
