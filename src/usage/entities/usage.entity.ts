import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { ApiKey } from '../../api-keys/entities/api-key.entity';

@Entity()
export class Usage {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  apiKeyId: number;

  @ManyToOne(() => ApiKey, (apiKey) => apiKey.usages)
  apiKey: ApiKey;

  @Column()
  endpoint: string;

  @Column()
  method: string;

  @Column({ default: 200 })
  statusCode: number;

  @CreateDateColumn()
  timestamp: Date;
}
