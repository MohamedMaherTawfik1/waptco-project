import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { SeoInputDto } from '../dto/seo-input.dto';
@Entity('seo_pages')
export class SeoPageEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 }) key!: string;
  @Column({ type: 'json' }) content!: SeoInputDto;
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt!: Date;
}
