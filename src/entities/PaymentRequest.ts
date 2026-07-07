import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('payment_requests')
@Index(['schoolId'])
export class PaymentRequest {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', name: 'studentid', length: 50 })
  studentId!: string;

  @Column({ type: 'varchar', name: 'submittedby', length: 50 })
  submittedBy!: string;

  @Column({ type: 'varchar', name: 'submittedbyname', length: 200 })
  submittedByName!: string;

  @Column({ type: 'double', default: 0 })
  amount!: number;

  @Column({ type: 'varchar', name: 'receiptfilename', length: 255, nullable: true })
  receiptFileName?: string;

  @Column({ type: 'varchar', name: 'receiptmimetype', length: 100, nullable: true })
  receiptMimeType?: string;

  @Column({ type: 'longtext', name: 'receiptdataurl', nullable: true })
  receiptDataUrl?: string;

  @Column({ type: 'text', nullable: true })
  note?: string;

  @Column({ type: 'varchar', length: 20 })
  status!: string;

  @Column({ type: 'timestamp', name: 'submittedat', default: () => 'CURRENT_TIMESTAMP' })
  submittedAt!: Date;

  @Column({ type: 'timestamp', name: 'reviewedat', nullable: true })
  reviewedAt?: Date;

  @Column({ type: 'varchar', name: 'reviewedby', length: 200, nullable: true })
  reviewedBy?: string;

  @Column({ type: 'text', name: 'reviewnote', nullable: true })
  reviewNote?: string;
}
