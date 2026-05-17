import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Usage } from '../../usage/entities/usage.entity';

@Entity()
export class ApiKey {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  key: string;

  @Column({ default: 'My API Key' })
  name: string;

  @Column({ default: true })
  active: boolean;

  @Column()
  userId: number;

  @ManyToOne(() => User, (user) => user.apiKeys)
  user: User;

  @OneToMany(() => Usage, (usage) => usage.apiKey)
  usages: Usage[];

  @CreateDateColumn()
  createdAt: Date;
}
