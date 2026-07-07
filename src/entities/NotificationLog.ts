import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('notification_logs')
@Index(['schoolId'])
export class NotificationLog {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 255 })
  templateId!: string;

  @Column({ type: 'varchar', length: 255 })
  templateName!: string;

  @Column({ type: 'varchar', length: 500 })
  recipient!: string;

  @Column({ type: 'varchar', length: 50 })
  channel!: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  sentAt!: Date;

  @Column({ type: 'varchar', length: 50 })
  status!: string;

  @Column({ type: 'text', nullable: true })
  error?: string;
}
