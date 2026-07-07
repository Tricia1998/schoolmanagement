import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('past_papers')
@Index(['schoolId'])
export class PastPaper {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 500 })
  title!: string;

  @Column({ type: 'varchar', length: 255 })
  subject!: string;

  @Column({ type: 'varchar', length: 100 })
  examType!: string;

  @Column({ type: 'varchar', length: 20 })
  year!: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  term?: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  gradeClass?: string;

  @Column({ type: 'longtext', nullable: true })
  fileUrl?: string;

  @Column({ type: 'float', default: 0 })
  fileSize!: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  uploadedBy?: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  uploadedAt!: Date;

  @Column({ type: 'int', default: 0 })
  downloads!: number;
}
