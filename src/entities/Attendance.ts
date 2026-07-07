import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('attendance')
@Index(['schoolId'])
export class Attendance {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', name: 'studentid', length: 50 })
  studentId!: string;

  @Column({ type: 'date', name: 'attdate' })
  date!: Date;

  @Column({ type: 'varchar', length: 20 })
  status!: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;
}
