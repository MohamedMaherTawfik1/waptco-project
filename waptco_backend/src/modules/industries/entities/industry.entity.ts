import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { IndustryInputDto } from '../dto/industry-input.dto';
@Entity('industries')
export class IndustryEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 }) key!: string;
  @Column({ type: 'json' }) content!: IndustryInputDto;
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt!: Date;
}
