import { EntityManager } from 'typeorm';
import { Localized, SolutionInputDto } from './dto/solution-input.dto';

export const SOLUTION_KEYS = ['technologies', 'chemicals', 'support'] as const;
export type SolutionKey = (typeof SOLUTION_KEYS)[number];
const text = (en = '', ar = ''): Localized => ({ en, ar });
const link = (label: string, url: string, ar = '') => ({
  label: text(label, ar),
  link: url,
});
export function defaultSolutions(): Record<SolutionKey, SolutionInputDto> {
  const base = (
    name: string,
    heading: string,
    short: string,
    menu: string,
    tag: string,
  ): SolutionInputDto => ({
    name: text(name),
    sectionHeading: text(heading),
    shortName: text(short),
    menuLabel: text(menu),
    cardTag: text(tag),
    shortDescription: text(),
    fullDescription: text(),
    note: text(),
    image: null,
    imageName: null,
    imageBadge: { title: text(), subtitle: text() },
    buttons: [],
    homeCardLinks: [
      link('Specs', '/resources/?category=technical-data-sheets', 'المواصفات'),
      link(
        'SOPs',
        '/resources/?category=technical-publications',
        'إجراءات التشغيل',
      ),
    ],
  });
  const technologies = base(
    'Water Treatment Technologies',
    'Water Treatment Technologies',
    'Technologies',
    'Core Systems',
    'Tech',
  );
  technologies.imageBadge.title = text('Closed Loop System');
  technologies.buttons = [link('View Technologies', '/partners/')];
  technologies.technologies = [
    'Ultrafiltration',
    'RO Systems',
    'IX Resins',
    'Clarifiers',
  ].map((v) => text(v));
  const chemicals = base(
    'Treatment Chemical Supply',
    'Industrial Chemicals',
    'Chemicals',
    'Chemical Programme',
    'Chemical',
  );
  chemicals.imageBadge = {
    title: text('Dosing Skid • 400L'),
    subtitle: text('Auto proportional control'),
  };
  chemicals.buttons = [
    link('Browse Catalogue', '/solutions/#catalogue'),
    link('MSDS Library', '/resources/?category=safety-documentation'),
  ];
  chemicals.productCategories = [
    ['Antiscalants', 'RO', 'Boiler'],
    ['Biocides', 'Oxidizing', 'Non-oxidizing'],
    ['Coagulants', 'Organic', 'Inorganic'],
    ['Cleaners', 'Acid', 'Alkaline'],
  ].map(([name, ...subTypes]) => ({
    name: text(name),
    subTypes: subTypes.map((v) => text(v)),
  }));
  const support = base(
    'Technical Support',
    'Technical Support',
    'Support',
    'Lifecycle Services',
    'Support',
  );
  support.buttons = [
    link('Schedule Technical Review', '/contact/?type=technical-support'),
  ];
  support.supportSteps = [
    'Site Audit & Lab Analysis',
    'Commissioning & Training',
    'Ongoing Optimization',
  ].map((v) => ({ title: text(v), description: text() }));
  return { technologies, chemicals, support };
}
export async function seedSolutions(manager: Pick<EntityManager, 'query'>) {
  const defaults = defaultSolutions();
  for (const key of SOLUTION_KEYS)
    await manager.query(
      'INSERT IGNORE INTO solutions (`key`, content) VALUES (?, ?)',
      [key, JSON.stringify(defaults[key])],
    );
}
