import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('grades')
export class Grade {
  @PrimaryColumn({ type: 'varchar', name: 'studentid', length: 50 })
  studentId!: string;

  @PrimaryColumn({ type: 'varchar', name: 'assignmentid', length: 50 })
  assignmentId!: string;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  score!: number;
}
