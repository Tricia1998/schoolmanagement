import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('transport_routes')
@Index(['schoolId'])
export class TransportRoute {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 200 })
  routeName!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  driverName?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  vehicleReg?: string;

  @Column({ type: 'int', default: 40 })
  capacity!: number;

  @Column({ type: 'varchar', length: 10, nullable: true })
  morningTime?: string;

  @Column({ type: 'varchar', length: 10, nullable: true })
  afternoonTime?: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  termFee!: number;

  @Column({ type: 'varchar', length: 20, default: 'Active' })
  status!: string;

  @Column({ type: 'text', nullable: true })
  stops?: string;

  @Column({ type: 'text', nullable: true })
  studentIds?: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;
}
