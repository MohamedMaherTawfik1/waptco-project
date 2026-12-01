import {
  Column,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
export const ENQUIRY_STATUSES = ['New', 'Reviewed', 'Closed'] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];
@Entity('enquiries')
@Index('idx_enquiries_received_id', ['receivedAt', 'id'])
@Index('idx_enquiries_status_deleted', ['status', 'deletedAt'])
export class EnquiryEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true }) id!: number;
  @Column({ type: 'varchar', length: 120 }) type!: string;
  @Column({ name: 'type_id', type: 'char', length: 36, nullable: true })
  typeId!: string | null;
  @Column({
    name: 'type_name_ar',
    type: 'varchar',
    length: 160,
    nullable: true,
  })
  typeNameAr!: string | null;
  @Column({ name: 'full_name', type: 'varchar', length: 160 })
  fullName!: string;
  @Column({ type: 'varchar', length: 200 }) organisation!: string;
  @Column({ type: 'varchar', length: 255 }) email!: string;
  @Column({ type: 'varchar', length: 40, nullable: true }) telephone!:
    string | null;
  @Column({
    name: 'country_city',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  countryCity!: string | null;
  @Column({ type: 'mediumtext' }) message!: string;
  @Column({ name: 'technical_details', type: 'mediumtext', nullable: true })
  technicalDetails!: string | null;
  @Column({ type: 'varchar', length: 2 }) language!: 'EN' | 'AR';
  @Column({ type: 'varchar', length: 16, default: 'New' })
  status!: EnquiryStatus;
  @Column({ name: 'received_at', type: 'datetime', precision: 3 })
  receivedAt!: Date;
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
