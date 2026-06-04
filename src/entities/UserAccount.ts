import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('user_accounts')
export class UserAccount {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id!: string;

  @Column({ type: 'varchar', length: 200 })
  name!: string;

  @Column({ type: 'varchar', length: 50 })
  role!: string;

  @Column({ type: 'varchar', length: 10, nullable: true })
  initials?: string;

  @Column({ type: 'varchar', name: 'avatarcolor', length: 100, nullable: true })
  avatarColor?: string;

  @Column({ type: 'varchar', length: 200, unique: true })
  email!: string;

  @Column({ type: 'varchar', name: 'linkedstudentid', length: 50, nullable: true })
  linkedStudentId?: string;

  @Column({ type: 'varchar', name: 'subjectarea', length: 100, nullable: true })
  subjectArea?: string;

  @Column({ type: 'text', name: 'employeeprofile', nullable: true })
  employeeProfile?: string;
}
