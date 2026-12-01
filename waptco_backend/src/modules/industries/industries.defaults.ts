import { EntityManager } from 'typeorm';
import { IndustryInputDto, IndustryIcon } from './dto/industry-input.dto';
export const INDUSTRY_KEYS = ['industrial', 'potable', 'process'] as const;
export type IndustryKey = (typeof INDUSTRY_KEYS)[number];
const text = (en = '', ar = '') => ({ en, ar });
export function defaultIndustries(): Record<IndustryKey, IndustryInputDto> {
  const base = (
    key: IndustryKey,
    name: string,
    heading: string,
    short: string,
    shortAr: string,
    bullets: string[],
    link: string,
  ): IndustryInputDto => ({
    name: text(name),
    sectionHeading: text(heading),
    shortName: text(short, shortAr),
    shortDescription: text(),
    fullDescription: text(),
    image: null,
    imageName: null,
    bullets: bullets.map((item) => text(item)),
    tagIcon: 'No icon',
    tag: text(),
    tagSubtitle: text(),
    highlights: [],
    linkLabel: text(link),
    buttonLink: `/industries/#${key}`,
  });
  const highlight = (icon: IndustryIcon, value: string, label: string) => ({
    icon,
    value: text(value),
    label: text(label),
  });
  const industrial = base(
    'industrial',
    'Industrial Water Treatment',
    'Industrial Water Treatment',
    'Industrial',
    'صناعي',
    [
      'Boiler Feed & Steam Generation',
      'Cooling Tower & Process Loops',
      'Wastewater Reuse & ZLD',
    ],
    'Explore industrial applications',
  );
  industrial.tag = text('Heavy-Duty Systems');
  industrial.highlights = [
    highlight(
      'Target',
      'Up to 40%',
      'chemical savings with adaptive dosing & real-time monitoring',
    ),
  ];
  const potable = base(
    'potable',
    'Potable-Water Treatment',
    'Potable Water Treatment',
    'Potable',
    'مياه الشرب',
    [
      'Municipal & Community Supply',
      'Borewell & Surface Water Treatment',
      'Emergency & Mobile Units',
    ],
    'Explore potable-water applications',
  );
  potable.tag = text('Potable Certified');
  potable.highlights = [
    highlight('Check', 'WHO', 'Guideline compliant'),
    highlight('Clock', '24/7', 'Remote monitoring'),
  ];
  const process = base(
    'process',
    'Process Water Applications',
    'Process Water Treatment',
    'Process',
    'مياه العمليات',
    [
      'Ultrapure & High-Purity Systems',
      'Food & Beverage Ingredient Water',
      'Pharma & Microelectronics Grade',
    ],
    'Explore process-water applications',
  );
  process.tagIcon = 'Loop';
  process.tag = text('Closed Loop');
  process.tagSubtitle = text('Recycle • Reuse • Reduce');
  return { industrial, potable, process };
}
export async function seedIndustries(manager: Pick<EntityManager, 'query'>) {
  const defaults = defaultIndustries();
  for (const key of INDUSTRY_KEYS)
    await manager.query(
      'INSERT IGNORE INTO industries (`key`, content) VALUES (?, ?)',
      [key, JSON.stringify(defaults[key])],
    );
}
