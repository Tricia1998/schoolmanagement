import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

/**
 * Generic key-value settings table.
 * Primary key is composite (schoolId + key) so multiple schools can
 * each have their own settings without collisions.
 */
@Entity('school_settings')
@Index(['schoolId'])
export class SchoolSettings {
  @PrimaryColumn({ type: 'varchar', name: 'schoolid', length: 100 })
  schoolId!: string;

  @PrimaryColumn({ type: 'varchar', length: 100 })
  key!: string;

  @Column({ type: 'text', nullable: true })
  value!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  updatedBy?: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  updatedAt!: Date;
}
