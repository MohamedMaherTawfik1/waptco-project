import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
@Entity('admins')
export class AdminEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'full_name', type: 'varchar', length: 120 })
  fullName!: string;
  @Column({ type: 'varchar', length: 255 }) email!: string;
  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash!: string;
  @Column({ type: 'varchar', length: 16, default: 'active' }) status!:
    'active' | 'disabled';
  @Column({ type: 'json' }) permissions!: string[];
  @Column({
    name: 'bootstrap_key',
    type: 'varchar',
    length: 20,
    nullable: true,
    unique: true,
  })
  bootstrapKey!: string | null;
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt!: Date;
  @Column({
    name: 'last_sign_in_at',
    type: 'datetime',
    precision: 3,
    nullable: true,
  })
  lastSignInAt!: Date | null;
  @DeleteDateColumn({
    name: 'deleted_at',
    type: 'datetime',
    precision: 3,
    nullable: true,
  })
  deletedAt!: Date | null;
}
