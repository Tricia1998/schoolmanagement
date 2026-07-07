import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('user_accounts')
@Index(['schoolId'])
export class UserAccount {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 200 })
  name!: string;

  @Column({ type: 'varchar', length: 50 })
  role!: string;

  @Column({ type: 'varchar', length: 10, nullable: true })
  initials?: string;

  @Column({ type: 'varchar', name: 'avatarcolor', length: 100, nullable: true })
  avatarColor?: string;

  @Column({ type: 'varchar', length: 200 })
  email!: string;

  @Column({ type: 'varchar', name: 'linkedstudentid', length: 50, nullable: true })
  linkedStudentId?: string;

  @Column({ type: 'varchar', name: 'subjectarea', length: 100, nullable: true })
  subjectArea?: string;

  @Column({ type: 'text', name: 'employeeprofile', nullable: true })
  employeeProfile?: string;

  // Subscription / expiry
  @Column({ type: 'varchar', name: 'accounttype', length: 30, nullable: true })
  accountType?: string;

  @Column({ type: 'varchar', name: 'subscriptionplan', length: 30, nullable: true })
  subscriptionPlan?: string;

  @Column({ type: 'date', name: 'subscriptionexpiry', nullable: true })
  subscriptionExpiry?: string;

  @Column({ type: 'datetime', name: 'registeredat', nullable: true })
  registeredAt?: string;
}
