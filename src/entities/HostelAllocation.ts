import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('hostel_allocations')
export class HostelAllocation {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  id!: string;

  @Column({ type: 'varchar', length: 50 })
  studentId!: string;

  @Column({ type: 'varchar', length: 200 })
  studentName!: string;

  /** Hostel building name e.g. "Block A", "Girls' Hostel" */
  @Column({ type: 'varchar', length: 100 })
  hostelName!: string;

  /** Room number / identifier */
  @Column({ type: 'varchar', length: 50 })
  roomNumber!: string;

  /** Bed slot: A, B, C, D */
  @Column({ type: 'varchar', length: 10, nullable: true })
  bedSlot?: string;

  /** Term: Term 1 | Term 2 | Term 3 */
  @Column({ type: 'varchar', length: 20 })
  term!: string;

  @Column({ type: 'int' })
  year!: number;

  /** Monthly/term fee */
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  fee!: number;

  @Column({ type: 'varchar', length: 20, default: 'Active' })
  status!: string; // Active | Suspended | Vacated

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  allocatedAt!: Date;

  @Column({ type: 'varchar', length: 100, nullable: true })
  allocatedBy?: string;
}
