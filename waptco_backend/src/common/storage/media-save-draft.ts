import { randomUUID } from 'crypto';
import { EntityManager } from 'typeorm';

// Drafts are never read by public APIs. Expired drafts are safe to discard: a
// request cannot publish after it has lost its committed draft.
export async function createMediaDraft(
  manager: EntityManager,
  module:
    'settings' | 'partner' | 'solutions' | 'industries' | 'seo' | 'pages-home',
  payload: unknown,
): Promise<string> {
  await manager.query('DELETE FROM media_save_drafts WHERE created_at < ?', [
    new Date(Date.now() - 24 * 60 * 60 * 1000),
  ]);
  const id = randomUUID();
  await manager.query(
    'INSERT INTO media_save_drafts (id, module, payload, created_at) VALUES (?, ?, ?, ?)',
    [id, module, JSON.stringify(payload), new Date()],
  );
  return id;
}

export async function consumeMediaDraft(manager: EntityManager, id: string) {
  const result = await manager.query<{ affectedRows: number }>(
    'DELETE FROM media_save_drafts WHERE id = ?',
    [id],
  );
  if (result.affectedRows !== 1) throw new Error('Media save draft expired');
}
