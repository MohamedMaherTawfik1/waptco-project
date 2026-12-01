import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { SettingsPayload } from '../settings.types';
@Entity('site_settings')
export class SettingsEntity {
  @PrimaryColumn({ type: 'int' }) id!: number;
  @Column({ type: 'json' }) payload!: SettingsPayload;
  @UpdateDateColumn({
    name: 'last_updated_at',
    type: 'datetime',
    precision: 3,
  })
  updatedAt!: Date;
  @Column({ name: 'updated_by_id', type: 'char', length: 36, nullable: true })
  updatedById!: string | null;
}
