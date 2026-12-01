import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
@Entity('enquiry_type_identities')
export class EnquiryTypeIdentity {
  @PrimaryColumn({ type: 'char', length: 36 }) id!: string;
  @Column({ name: 'name_en', type: 'varchar', length: 160 }) nameEn!: string;
  @Column({ name: 'name_ar', type: 'varchar', length: 160 }) nameAr!: string;
  @Column({ type: 'boolean', default: true }) active!: boolean;
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt!: Date;
}
