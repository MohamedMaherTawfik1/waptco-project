import { ApiProperty } from '@nestjs/swagger';
export class SavePagesHomeDto {
  @ApiProperty({
    description:
      'ISO timestamp from the last read, or null for an unmodified page',
    nullable: true,
    type: String,
  })
  lastUpdatedAt!: string | null;
  @ApiProperty({
    type: Object,
    description: 'All editable section fields; omit source and shared sections',
  })
  content!: Record<string, unknown>;
}
