import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('past_papers')
export class PastPaper {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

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

  /** Class / grade level e.g. "Form 4" */
  @Column({ type: 'varchar', length: 100, nullable: true })
  gradeClass?: string;

  /** base64 file data — can be very large */
  @Column({ type: 'longtext', nullable: true })
  fileUrl?: string;

  /** File size in MB */
  @Column({ type: 'float', default: 0 })
  fileSize!: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  uploadedBy?: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  uploadedAt!: Date;

  @Column({ type: 'int', default: 0 })
  downloads!: number;
}
