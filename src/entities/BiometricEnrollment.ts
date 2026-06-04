import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('biometric_enrollments')
export class BiometricEnrollment {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  id!: string;

  @Column({ type: 'varchar', length: 100 })
  personId!: string;

  @Column({ type: 'varchar', length: 200 })
  personName!: string;

  /** 'student' | 'staff' */
  @Column({ type: 'varchar', length: 20 })
  personType!: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  gradeOrDepartment!: string;

  /** JSON array: e.g. ["fingerprint","face"] */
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

  /** base64 JPEG — can be large, so MEDIUMTEXT */
  @Column({ type: 'mediumtext', nullable: true })
  facePhoto!: string | null;

  /**
   * 128-dimensional face descriptor from face-api.js neural network.
   * Stored as a JSON array of 128 floats for fast similarity lookup.
   * Used instead of reprocessing the photo on every scan.
   */
  @Column({ type: 'text', nullable: true })
  faceDescriptor!: string | null;
}
