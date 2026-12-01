import {
  Column,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
export type Text = { en: string; ar: string };
export type Relationship =
  | 'Group company'
  | 'Authorised partner'
  | 'Technology partner';
@Entity('partners')
export class PartnerEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'json' }) name!: Text;
  @Column({ type: 'json' }) sector!: Text;
  @Column({ type: 'json' }) description!: Text;
  @Column({ type: 'json' }) group!: Text;
  @Column({ name: 'based_in', type: 'json' }) basedIn!: Text;
  @Column({ name: 'link_label', type: 'json' }) linkLabel!: Text;
  @Column({ name: 'source_note', type: 'json' }) sourceNote!: Text;
  @Column({ name: 'relationship_type', type: 'varchar', length: 32 })
  relationshipType!: Relationship;
  @Column({ name: 'external_link', type: 'text', nullable: true })
  externalLink!: string | null;
  @Column({ type: 'varchar', length: 255 }) logo!: string;
  @Column({ type: 'boolean', default: true }) published!: boolean;
  @Column({ name: 'show_in_hero', type: 'boolean', default: false })
  showInHero!: boolean;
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
