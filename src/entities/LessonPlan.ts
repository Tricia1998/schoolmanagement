import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('lesson_plans')
@Index(['schoolId'])
export class LessonPlan {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 255 })
  subject!: string;

  @Column({ type: 'varchar', length: 500 })
  topic!: string;

  @Column({ type: 'varchar', length: 50 })
  gradeLevel!: string;

  @Column({ type: 'text' })
  objectives!: string;

  @Column({ type: 'text', nullable: true })
  materials?: string;

  @Column({ type: 'text' })
  activities!: string;

  @Column({ type: 'text', nullable: true })
  assessment?: string;

  @Column({ type: 'int', default: 60 })
  duration!: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  createdBy?: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;
}
