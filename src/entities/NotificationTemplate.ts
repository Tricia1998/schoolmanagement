import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('notification_templates')
@Index(['schoolId'])
export class NotificationTemplate {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 50 })
  type!: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  subject?: string;

  @Column({ type: 'text' })
  message!: string;

  @Column({ type: 'varchar', length: 100 })
  targetAudience!: string;
}
