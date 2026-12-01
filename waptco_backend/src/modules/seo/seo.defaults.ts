import { EntityManager } from 'typeorm';
import { SeoInputDto } from './dto/seo-input.dto';
export const SEO_PAGES = [
  { key: 'home', name: 'Home', path: 'home' },
  { key: 'about', name: 'About', path: 'about/' },
  { key: 'solutions', name: 'Solutions', path: 'solutions/' },
  { key: 'industries', name: 'Industries & Applications', path: 'industries/' },
  { key: 'partners', name: 'Partners & Technologies', path: 'partners/' },
  { key: 'resources', name: 'Resources', path: 'resources/' },
  { key: 'contact', name: 'Contact', path: 'contact/' },
] as const;
export type SeoKey = (typeof SEO_PAGES)[number]['key'];
export function defaultSeo(): SeoInputDto {
  return {
    metaTitle: { en: '', ar: '' },
    metaDescription: { en: '', ar: '' },
    image: null,
    imageName: null,
  };
}
export async function seedSeo(manager: Pick<EntityManager, 'query'>) {
  for (const page of SEO_PAGES)
    await manager.query(
      'INSERT IGNORE INTO seo_pages (`key`, content) VALUES (?, ?)',
      [page.key, JSON.stringify(defaultSeo())],
    );
}
