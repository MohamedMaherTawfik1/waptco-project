export type Localized = { en: string; ar: string };
export type SolutionLink = { label: Localized; link: string };
export type ProductCategory = { name: Localized; subTypes: Localized[] };
export type SupportStep = { title: Localized; description: Localized };
export class SolutionInputDto {
  name!: Localized;
  sectionHeading!: Localized;
  shortName!: Localized;
  menuLabel!: Localized;
  cardTag!: Localized;
  shortDescription!: Localized;
  fullDescription!: Localized;
  note!: Localized;
  imageBadge!: { title: Localized; subtitle: Localized };
  buttons!: SolutionLink[];
  homeCardLinks!: SolutionLink[];
  technologies?: Localized[];
  productCategories?: ProductCategory[];
  supportSteps?: SupportStep[];
  image!: string | null;
  imageName?: string | null;
}
