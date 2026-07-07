import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('grades')
@Index(['schoolId'])
export class Grade {
  @PrimaryColumn({ type: 'varchar', name: 'studentid', length: 50 })
  studentId!: string;

  @PrimaryColumn({ type: 'varchar', name: 'assignmentid', length: 50 })
  assignmentId!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  score!: number;
}
