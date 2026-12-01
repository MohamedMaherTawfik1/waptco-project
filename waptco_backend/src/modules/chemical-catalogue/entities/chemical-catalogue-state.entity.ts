import { Column, Entity, PrimaryColumn } from 'typeorm';
@Entity('chemical_catalogue_state')
export class ChemicalCatalogueStateEntity {
  @PrimaryColumn({ type: 'int' }) id!: number;
  @Column({
    name: 'updated_at',
    type: 'datetime',
    precision: 3,
  })
  updatedAt!: Date;
}
