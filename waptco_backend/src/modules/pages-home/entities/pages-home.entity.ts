import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
@Entity('pages_home')
export class PagesHomeEntity {
  @PrimaryColumn({ type: 'varchar', length: 32 }) key!: string;
  @Column({ type: 'json' }) content!: Record<string, unknown>;
  @UpdateDateColumn({
    name: 'last_updated_at',
    type: 'datetime',
    precision: 3,
  })
  updatedAt!: Date;
  @Column({ name: 'updated_by_id', type: 'char', length: 36, nullable: true })
  updatedById!: string | null;
}
