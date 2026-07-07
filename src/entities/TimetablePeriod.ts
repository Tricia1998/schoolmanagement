import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('timetable_periods')
@Index(['schoolId'])
export class TimetablePeriod {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 50 })
  day!: string;

  @Column({ type: 'int' })
  period!: number;

  @Column({ type: 'varchar', length: 255 })
  subject!: string;

  @Column({ type: 'varchar', length: 255 })
  teacher!: string;

  @Column({ type: 'varchar', length: 100 })
  room!: string;

  @Column({ type: 'varchar', length: 10 })
  startTime!: string;

  @Column({ type: 'varchar', length: 10 })
  endTime!: string;

  @Column({ type: 'varchar', length: 50 })
  gradeLevel!: string;
}
