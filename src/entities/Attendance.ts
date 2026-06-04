import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('attendance')
export class Attendance {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id!: string;

  @Column({ type: 'varchar', name: 'studentid', length: 50 })
  studentId!: string;

  @Column({ type: 'date', name: 'attdate' })
  date!: Date;

  @Column({ type: 'varchar', length: 20 })
  status!: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;
}
