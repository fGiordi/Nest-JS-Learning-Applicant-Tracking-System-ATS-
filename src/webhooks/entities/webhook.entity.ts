import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity()
export class Webhook {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  url: string;

  @Column({ default: true })
  active: boolean;

  @Column()
  userId: number;

  @ManyToOne(() => User, (user) => user.webhooks)
  user: User;

  @CreateDateColumn()
  createdAt: Date;
}
