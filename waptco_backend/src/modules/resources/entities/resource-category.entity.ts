import {
  Column,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
export type LocalizedResource = { en: string; ar: string };
@Entity('resource_categories')
export class ResourceCategoryEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'json' }) name!: LocalizedResource;
  @Column({ type: 'varchar', length: 160 }) slug!: string;
  @Column({ name: 'display_order', type: 'int' }) order!: number;
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt!: Date;
  @DeleteDateColumn({
    name: 'deleted_at',
    type: 'datetime',
    precision: 3,
    nullable: true,
  })
  deletedAt!: Date | null;
}
