import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('notification_logs')
export class NotificationLog {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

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
