import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { SolutionInputDto } from '../dto/solution-input.dto';

@Entity('solutions')
export class SolutionEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 }) key!: string;
  @Column({ type: 'json' }) content!: SolutionInputDto;
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt!: Date;
}
