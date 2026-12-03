import { ApiProperty } from '@nestjs/swagger';

export class GlobalLocalizedDto {
  @ApiProperty() en!: string;
  @ApiProperty() ar!: string;
}
export class GlobalBrandingDto {
  @ApiProperty({
    type: String,
    nullable: true,
    example: '/uploads/settings/logo.svg',
  })
  logo!: string | null;
}
export class GlobalSolutionDto {
  @ApiProperty({ enum: ['technologies', 'chemicals', 'support'] }) key!: string;
  @ApiProperty({ example: '#technologies' }) anchor!: string;
  @ApiProperty({ type: GlobalLocalizedDto }) name!: GlobalLocalizedDto;
}
export class HeaderSolutionDto extends GlobalSolutionDto {
  @ApiProperty({ type: GlobalLocalizedDto }) menuLabel!: GlobalLocalizedDto;
}
export class HeaderDataDto {
  @ApiProperty({ type: GlobalBrandingDto }) branding!: GlobalBrandingDto;
  @ApiProperty({ type: [HeaderSolutionDto] }) solutions!: HeaderSolutionDto[];
}
export class GlobalSocialDto {
  @ApiProperty() linkedin!: string;
  @ApiProperty() x!: string;
  @ApiProperty() instagram!: string;
  @ApiProperty() youtube!: string;
  @ApiProperty() facebook!: string;
}
export class FooterContentDto {
  @ApiProperty({ type: GlobalLocalizedDto }) tagline!: GlobalLocalizedDto;
  @ApiProperty({ type: GlobalLocalizedDto }) enquiriesText!: GlobalLocalizedDto;
  @ApiProperty({ type: GlobalLocalizedDto }) copyright!: GlobalLocalizedDto;
}
export class FooterDataDto {
  @ApiProperty({ type: GlobalBrandingDto }) branding!: GlobalBrandingDto;
  @ApiProperty({ type: FooterContentDto }) content!: FooterContentDto;
  @ApiProperty({ type: GlobalSocialDto }) socialLinks!: GlobalSocialDto;
  @ApiProperty({ type: [GlobalSolutionDto] }) solutions!: GlobalSolutionDto[];
}
export class HeaderResponseDto {
  @ApiProperty({ type: HeaderDataDto }) data!: HeaderDataDto;
}
export class FooterResponseDto {
  @ApiProperty({ type: FooterDataDto }) data!: FooterDataDto;
}
