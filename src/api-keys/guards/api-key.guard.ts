import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiKeysService } from '../api-keys.service';
import { UsageService } from '../../usage/usage.service';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly logger = new Logger(ApiKeyGuard.name);

  constructor(
    private readonly apiKeysService: ApiKeysService,
    private readonly usageService: UsageService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const rawKey = request.headers['x-api-key'] as string | undefined;

    if (!rawKey) throw new UnauthorizedException('x-api-key header required');

    const apiKey = await this.apiKeysService.findByKey(rawKey);
    if (!apiKey) throw new UnauthorizedException('Invalid or inactive API key');

    const limited = await this.usageService.isRateLimited(apiKey);
    this.logger.log(`key="${apiKey.name}" userId=${apiKey.userId} limited=${limited}`);

    if (limited) {
      this.logger.warn(`Rate limit hit — firing webhooks for userId=${apiKey.userId}`);
      await this.usageService.handleLimitExceeded(apiKey);
      throw new HttpException('Daily usage limit reached for your plan', HttpStatus.TOO_MANY_REQUESTS);
    }

    request.apiKey = apiKey;
    return true;
  }
}
