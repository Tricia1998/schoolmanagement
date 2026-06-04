import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('ecd_items')
export class ECDItem {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  id!: string;

  @Column({ type: 'varchar', length: 100 })
  emoji!: string;

  @Column({ type: 'varchar', length: 100 })
  label!: string;

  @Column({ type: 'varchar', length: 50 })
  category!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'text', name: 'funfact', nullable: true })
  funFact?: string;

  @Column({ type: 'timestamp', name: 'createdat', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;

  @Column({ type: 'varchar', name: 'createdby', length: 200, nullable: true })
  createdBy?: string;
}
