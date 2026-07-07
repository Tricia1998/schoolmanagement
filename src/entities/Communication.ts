import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('communications')
@Index(['schoolId'])
export class Communication {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', name: 'studentid', length: 50 })
  studentId!: string;

  @Column({ type: 'varchar', name: 'studentname', length: 200, nullable: true })
  studentName?: string;

  @Column({ type: 'varchar', name: 'recipientname', length: 200, nullable: true })
  recipientName?: string;

  @Column({ type: 'varchar', name: 'recipientemail', length: 200, nullable: true })
  recipientEmail?: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  subject?: string;

  @Column({ type: 'text', nullable: true })
  body?: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  sentat!: Date;

  @Column({ type: 'varchar', length: 50, nullable: true })
  category?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  tone?: string;
}
