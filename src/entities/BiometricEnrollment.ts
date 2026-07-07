import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('biometric_enrollments')
@Index(['schoolId'])
export class BiometricEnrollment {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 100 })
  personId!: string;

  @Column({ type: 'varchar', length: 200 })
  personName!: string;

  @Column({ type: 'varchar', length: 20 })
  personType!: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  gradeOrDepartment!: string;

  @Column({ type: 'text' })
  enrolledModes!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  enrolledAt!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  enrolledBy!: string;

  @Column({ type: 'tinyint', default: 1 })
  active!: number;

  @Column({ type: 'text', nullable: true })
  notes!: string;

  @Column({ type: 'mediumtext', nullable: true })
  facePhoto!: string | null;

  @Column({ type: 'text', nullable: true })
  faceDescriptor!: string | null;
}
