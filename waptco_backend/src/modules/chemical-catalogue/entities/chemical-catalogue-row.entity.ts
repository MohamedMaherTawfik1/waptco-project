import {
  Column,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
export type LocalizedText = { en: string; ar: string };
export const AVAILABILITIES = ['On enquiry', 'In stock', 'Custom'] as const;
export type Availability = (typeof AVAILABILITIES)[number];
@Entity('chemical_catalogue_rows')
export class ChemicalCatalogueRowEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'json' }) category!: LocalizedText;
  @Column({ type: 'json' }) families!: LocalizedText[];
  @Column({ type: 'varchar', length: 20 }) availability!: Availability;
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
