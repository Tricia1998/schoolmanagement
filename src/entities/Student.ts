import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('students')
@Index(['schoolId'])
export class Student {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 200 })
  name!: string;

  @Column({ type: 'varchar', name: 'gradelevel', length: 50 })
  gradeLevel!: string;

  @Column({ type: 'varchar', length: 20 })
  gender!: string;

  @Column({ type: 'varchar', name: 'parentname', length: 200, nullable: true })
  parentName?: string;

  @Column({ type: 'varchar', name: 'parentemail', length: 200, nullable: true })
  parentEmail?: string;

  @Column({ type: 'varchar', name: 'parentphone', length: 50, nullable: true })
  parentPhone?: string;

  @Column({ type: 'decimal', name: 'totalfees', precision: 10, scale: 2, default: 3200 })
  totalFees!: number;

  @Column({ type: 'decimal', name: 'paidfees', precision: 10, scale: 2, default: 0 })
  paidFees!: number;

  @Column({ type: 'varchar', length: 20, default: 'Active' })
  status!: string;

  @Column({ type: 'text', name: 'medicalconditions', nullable: true })
  medicalConditions?: string;

  @Column({ type: 'text', nullable: true })
  allergies?: string;

  @Column({ type: 'varchar', name: 'emergencycontact', length: 200, nullable: true })
  emergencyContact?: string;
}
