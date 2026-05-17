import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { UsageService } from '../usage.service';

@Injectable()
export class UsageInterceptor implements NestInterceptor {
  constructor(private readonly usageService: UsageService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const { apiKey } = req;

    if (!apiKey) return next.handle();

    return next.handle().pipe(
      tap(() => {
        this.usageService.log(apiKey.id, req.path, req.method, res.statusCode);
      }),
    );
  }
}
