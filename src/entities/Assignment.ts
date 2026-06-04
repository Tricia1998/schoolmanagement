import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('assignments')
export class Assignment {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id!: string;

  @Column({ type: 'varchar', length: 100 })
  subject!: string;

  @Column({ type: 'varchar', length: 300 })
  title!: string;

  @Column({ type: 'date' })
  duedate!: Date;

  @Column({ type: 'int' })
  maxpoints!: number;
}
