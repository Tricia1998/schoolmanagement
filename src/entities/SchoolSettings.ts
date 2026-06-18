import { Entity, PrimaryColumn, Column } from 'typeorm';

/**
 * Generic key-value settings table for school-wide configuration.
 * e.g. key='term1_closing_date', value='2026-06-27'
 *      key='term1_opening_date', value='2026-08-19'
 */
@Entity('school_settings')
export class SchoolSettings {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  key!: string;

  @Column({ type: 'text', nullable: true })
  value!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  updatedBy?: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  updatedAt!: Date;
}
