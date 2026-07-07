import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('library_books')
@Index(['schoolId'])
export class LibraryBook {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id!: string;

  @Column({ type: 'varchar', name: 'schoolid', length: 100, default: 'default' })
  schoolId!: string;

  @Column({ type: 'varchar', length: 500 })
  title!: string;

  @Column({ type: 'varchar', length: 255 })
  author!: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  isbn?: string;

  @Column({ type: 'varchar', length: 100 })
  category!: string;

  @Column({ type: 'int', default: 1 })
  copies!: number;

  @Column({ type: 'int', default: 1 })
  available!: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  borrowerId?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  borrowerName?: string;

  @Column({ type: 'date', nullable: true })
  borrowDate?: Date;

  @Column({ type: 'date', nullable: true })
  dueDate?: Date;
}
