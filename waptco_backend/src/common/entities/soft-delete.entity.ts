import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export abstract class SoftDeleteEntity {
  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'datetime', nullable: true })
  deletedAt!: Date | null;

  @Column({ name: 'created_by_id', type: 'char', length: 36, nullable: true })
  createdById!: string | null;

  @Column({ name: 'updated_by_id', type: 'char', length: 36, nullable: true })
  updatedById!: string | null;

  @Column({ name: 'deleted_by_id', type: 'char', length: 36, nullable: true })
  deletedById!: string | null;
}
