import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('hostel_allocations')
@Index(['schoolId'])
export class HostelAllocation {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 50 })
  studentId!: string;

  @Column({ type: 'varchar', length: 200 })
  studentName!: string;

  @Column({ type: 'varchar', length: 100 })
  hostelName!: string;

  @Column({ type: 'varchar', length: 50 })
  roomNumber!: string;

  @Column({ type: 'varchar', length: 10, nullable: true })
  bedSlot?: string;

  @Column({ type: 'varchar', length: 20 })
  term!: string;

  @Column({ type: 'int' })
  year!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  fee!: number;

  @Column({ type: 'varchar', length: 20, default: 'Active' })
  status!: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  allocatedAt!: Date;

  @Column({ type: 'varchar', length: 100, nullable: true })
  allocatedBy?: string;
}
