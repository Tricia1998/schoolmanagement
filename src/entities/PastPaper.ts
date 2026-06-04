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

  @Column({ type: 'text', nullable: true })
  fileUrl?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  uploadedBy?: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  uploadedAt!: Date;

  @Column({ type: 'int', default: 0 })
  downloads!: number;
}
