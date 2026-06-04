import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('payroll_records')
export class PayrollRecord {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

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
