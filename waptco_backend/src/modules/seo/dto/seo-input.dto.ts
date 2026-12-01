import { Localized } from '../../solutions/dto/solution-input.dto';
export class SeoInputDto {
  metaTitle!: Localized;
  metaDescription!: Localized;
  image!: string | null;
  imageName?: string | null;
}
