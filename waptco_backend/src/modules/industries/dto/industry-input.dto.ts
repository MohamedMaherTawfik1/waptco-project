import { Localized } from '../../solutions/dto/solution-input.dto';
export const INDUSTRY_ICONS = [
  'No icon',
  'Target',
  'Loop',
  'Check',
  'Clock',
  'Shield',
  'Drop',
  'Gauge',
  'Leaf',
] as const;
export type IndustryIcon = (typeof INDUSTRY_ICONS)[number];
export class IndustryInputDto {
  name!: Localized;
  sectionHeading!: Localized;
  shortName!: Localized;
  shortDescription!: Localized;
  fullDescription!: Localized;
  image!: string | null;
  imageName?: string | null;
  bullets!: Localized[];
  tagIcon!: IndustryIcon;
  tag!: Localized;
  tagSubtitle!: Localized;
  highlights!: Array<{
    icon: IndustryIcon;
    value: Localized;
    label: Localized;
  }>;
  linkLabel!: Localized;
  buttonLink!: string;
}
