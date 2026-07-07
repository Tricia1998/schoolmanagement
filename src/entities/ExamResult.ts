import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('exam_results')
@Index(['schoolId'])
export class ExamResult {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 255 })
  studentId!: string;

  @Column({ type: 'varchar', length: 50 })
  term!: string;

  @Column({ type: 'int' })
  year!: number;

  @Column({ type: 'varchar', length: 100 })
  examType!: string;

  @Column({ type: 'varchar', length: 255 })
  subject!: string;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  score!: number;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  maxScore!: number;

  @Column({ type: 'varchar', length: 10 })
  grade!: string;

  @Column({ type: 'int' })
  points!: number;

  @Column({ type: 'text', nullable: true })
  remarks?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  teacherName?: string;
}
