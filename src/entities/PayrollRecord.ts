import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('payroll_records')
@Index(['schoolId'])
export class PayrollRecord {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 255 })
  employeeId!: string;

  @Column({ type: 'varchar', length: 255 })
  employeeName!: string;

  @Column({ type: 'varchar', length: 100 })
  period!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount!: number;

  @Column({ type: 'date' })
  paymentDate!: Date;

  @Column({ type: 'varchar', length: 50 })
  status!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  method?: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;
}
