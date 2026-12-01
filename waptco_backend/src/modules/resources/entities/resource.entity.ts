import {
  Column,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  LocalizedResource,
  ResourceCategoryEntity,
} from './resource-category.entity';
export type ResourceFile = { key: string; name: string; size: number };
@Entity('resources')
export class ResourceEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'json' }) title!: LocalizedResource;
  @Column({ type: 'json' }) description!: LocalizedResource;
  @Column({ name: 'category_id', type: 'char', length: 36 })
  categoryId!: string;
  @ManyToOne(() => ResourceCategoryEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_id' })
  category!: ResourceCategoryEntity;
  @Column({ type: 'varchar', length: 12, default: 'PDF' }) format!:
    'PDF' | 'Listing';
  @Column({ type: 'int', nullable: true }) pages!: number | null;
  @Column({ type: 'boolean', default: false }) featured!: boolean;
  @Column({ type: 'varchar', length: 12, default: 'Published' }) status!:
    'Published' | 'Hidden';
  @Column({ name: 'display_order', type: 'int' }) order!: number;
  @Column({ name: 'file_en', type: 'json', nullable: true })
  fileEn!: ResourceFile | null;
  @Column({ name: 'file_ar', type: 'json', nullable: true })
  fileAr!: ResourceFile | null;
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
