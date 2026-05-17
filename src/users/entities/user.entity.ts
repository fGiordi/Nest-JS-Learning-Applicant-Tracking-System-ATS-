import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Exclude } from 'class-transformer';
import { ApiKey } from '../../api-keys/entities/api-key.entity';
import { Webhook } from '../../webhooks/entities/webhook.entity';
import { Plan } from '../../common/plans';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  email: string;

  @Exclude()
  @Column()
  password: string;

  @Column({ type: 'text', default: Plan.FREE })
  plan: Plan;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => ApiKey, (apiKey) => apiKey.user)
  apiKeys: ApiKey[];

  @OneToMany(() => Webhook, (webhook) => webhook.user)
  webhooks: Webhook[];
}
