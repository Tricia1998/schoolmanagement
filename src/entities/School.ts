import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

/**
 * Central registry of all schools using this platform.
 * Each school has a unique schoolId (slug) used to scope every data table.
 */
@Entity('schools')
export class School {
  /** Unique slug used as the schoolId on every scoped table. e.g. "greenview-primary" */
  @PrimaryColumn({ type: 'varchar', length: 100 })
  id!: string;

  @Column({ type: 'varchar', length: 200 })
  name!: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  address?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  phone?: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  email?: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  principalName?: string;

  /** Subscription plan: trial | basic | standard | premium */
  @Column({ type: 'varchar', length: 30, default: 'trial' })
  plan!: string;

  /** ISO date YYYY-MM-DD when the subscription expires. Null = never expires. */
  @Column({ type: 'date', nullable: true })
  planExpiry?: string;

  /** active | suspended | cancelled */
  @Column({ type: 'varchar', length: 20, default: 'active' })
  status!: string;

  /** Hashed password for school-level API authentication */
  @Column({ type: 'varchar', length: 255 })
  passwordHash!: string;

  @Column({ type: 'int', default: 0 })
  studentCount!: number;

  @Column({ type: 'int', default: 0 })
  staffCount!: number;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @Column({ type: 'varchar', length: 200, nullable: true })
  createdBy?: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;
}
