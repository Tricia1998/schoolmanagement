import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('transport_routes')
export class TransportRoute {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  id!: string;

  /** Route / bus name e.g. "Route 1 – Harare North" */
  @Column({ type: 'varchar', length: 200 })
  routeName!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  driverName?: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  vehicleReg?: string;

  /** Capacity of the bus */
  @Column({ type: 'int', default: 40 })
  capacity!: number;

  /** Morning pickup time HH:mm */
  @Column({ type: 'varchar', length: 10, nullable: true })
  morningTime?: string;

  /** Afternoon dropoff time HH:mm */
  @Column({ type: 'varchar', length: 10, nullable: true })
  afternoonTime?: string;

  /** Term fee for day scholars on this route */
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  termFee!: number;

  @Column({ type: 'varchar', length: 20, default: 'Active' })
  status!: string; // Active | Suspended

  /** JSON array of stop names */
  @Column({ type: 'text', nullable: true })
  stops?: string;

  /** JSON array of student IDs assigned to this route */
  @Column({ type: 'text', nullable: true })
  studentIds?: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column({ type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;
}
