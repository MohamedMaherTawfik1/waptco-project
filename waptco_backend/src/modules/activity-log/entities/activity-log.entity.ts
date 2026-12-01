import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export const ACTIVITY_TYPES = [
  'content_updated',
  'partner_added',
  'resource_added',
  'partner_updated',
  'resource_updated',
  'resource_category_added',
  'resource_category_updated',
  'item_deleted',
  'item_restored',
  'item_permanently_deleted',
  'enquiry_status_changed_manual',
  'enquiry_deleted',
  'catalogue_row_added',
  'catalogue_updated',
  'seo_updated',
  'admin_added',
  'admin_updated',
  'admin_deleted',
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

@Entity('activity_logs')
@Index('idx_activity_occurred_id', ['occurredAt', 'id'])
@Index('idx_activity_admin_occurred', ['adminId', 'occurredAt'])
export class ActivityLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 48 })
  type!: ActivityType;

  @Column({ name: 'occurred_at', type: 'datetime', precision: 3 })
  occurredAt!: Date;

  // Snapshots, intentionally not foreign keys: account deletion must not erase history.
  @Column({ name: 'admin_id', type: 'char', length: 36 })
  adminId!: string;

  @Column({ name: 'admin_name', type: 'varchar', length: 120 })
  adminName!: string;

  @Column({ name: 'item_type', type: 'varchar', length: 80, nullable: true })
  itemType!: string | null;

  @Column({ name: 'item_id', type: 'varchar', length: 120, nullable: true })
  itemId!: string | null;

  @Column({ name: 'item_name', type: 'varchar', length: 400, nullable: true })
  itemName!: string | null;

  @Column({
    name: 'enquiry_reference',
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  enquiryReference!: string | null;

  @Column({
    name: 'enquiry_status',
    type: 'varchar',
    length: 16,
    nullable: true,
  })
  enquiryStatus!: string | null;
}
