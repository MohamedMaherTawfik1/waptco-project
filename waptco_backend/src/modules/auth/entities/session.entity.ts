import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { AdminEntity } from '../../admins/entities/admin.entity';
@Entity('sessions')
export class SessionEntity {
  @PrimaryColumn({ type: 'char', length: 64 }) id!: string;
  @Column({ name: 'admin_id', type: 'char', length: 36 }) adminId!: string;
  @ManyToOne(() => AdminEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'admin_id' })
  admin!: AdminEntity;
  @Column({ name: 'csrf_hash', type: 'char', length: 64 }) csrfHash!: string;
  @Column({ name: 'expires_at', type: 'datetime', precision: 3 })
  expiresAt!: Date;
}
