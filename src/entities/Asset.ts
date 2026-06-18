import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('assets')
export class Asset {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'varchar', length: 50 })
  category!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  serialNumber?: string;

  @Column({ type: 'date' })
  purchaseDate!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  purchasePrice!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  currentValue!: number;

  @Column({ type: 'varchar', length: 30 })
  status!: string;

  @Column({ type: 'varchar', length: 100 })
  location!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  assignedTo?: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}
