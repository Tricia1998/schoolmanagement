import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('notices')
@Index(['schoolId'])
export class Notice {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 500 })
  title!: string;

  @Column({ type: 'text' })
  body!: string;

  @Column({ type: 'varchar', length: 100 })
  category!: string;

  @Column({ type: 'varchar', length: 100 })
  targetAudience!: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  targetGrade?: string;

  @Column({ type: 'date' })
  startDate!: Date;

  @Column({ type: 'date' })
  endDate!: Date;

  @Column({ type: 'varchar', length: 50, nullable: true, default: 'Normal' })
  priority?: string;

  @Column({ type: 'tinyint', default: 0 })
  pinned!: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  createdBy?: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;
}
