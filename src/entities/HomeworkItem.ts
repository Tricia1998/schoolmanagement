import { Entity, PrimaryColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('homework_items')
@Index(['schoolId'])
export class HomeworkItem {
  @PrimaryColumn({ type: 'varchar', length: 60 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'varchar', length: 100 })
  subject!: string;

  @Column({ type: 'varchar', length: 50 })
  gradeLevel!: string;

  @Column({ type: 'varchar', length: 50 })
  teacherId!: string;

  @Column({ type: 'varchar', length: 200 })
  teacherName!: string;

  @Column({ type: 'date' })
  dueDate!: string;

  @Column({ type: 'longtext', nullable: true })
  fileUrl?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  fileType?: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  fileName?: string;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}
