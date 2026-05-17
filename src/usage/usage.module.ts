import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usage } from './entities/usage.entity';
import { UsageService } from './usage.service';
import { UsageController } from './usage.controller';
import { UsageInterceptor } from './interceptors/usage.interceptor';
import { WebhooksModule } from '../webhooks/webhooks.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [TypeOrmModule.forFeature([Usage]), WebhooksModule, UsersModule],
  controllers: [UsageController],
  providers: [UsageService, UsageInterceptor],
  exports: [UsageService, UsageInterceptor],
})
export class UsageModule {}