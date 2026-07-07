import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('practice_questions')
@Index(['schoolId'])
export class PracticeQuestion {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 255 })
  subject!: string;

  @Column({ type: 'varchar', length: 255 })
  topic!: string;

  @Column({ type: 'varchar', length: 50 })
  difficulty!: string;

  @Column({ type: 'text' })
  question!: string;

  @Column({ type: 'json' })
  options!: string;

  @Column({ type: 'varchar', length: 10 })
  correctAnswer!: string;

  @Column({ type: 'text', nullable: true })
  explanation?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  createdBy?: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;
}
