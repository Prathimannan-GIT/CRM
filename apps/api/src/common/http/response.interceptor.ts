import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

export interface WrappedPayload<T> {
  data: T;
  message?: string;
  meta?: Record<string, unknown>;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, unknown> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    if (req?.url?.includes('/raw-download')) {
      return next.handle();
    }

    return next.handle().pipe(
      map((payload: unknown) => {
        if (
          payload &&
          typeof payload === 'object' &&
          'success' in payload &&
          typeof (payload as { success: unknown }).success === 'boolean'
        ) {
          return payload;
        }

        if (
          payload &&
          typeof payload === 'object' &&
          'data' in payload &&
          ('meta' in payload || 'message' in payload)
        ) {
          const p = payload as WrappedPayload<unknown>;
          return {
            success: true,
            message: p.message || 'Operation completed successfully',
            data: p.data,
            meta: p.meta ?? {},
          };
        }

        return {
          success: true,
          message: 'Operation completed successfully',
          data: payload ?? null,
          meta: {},
        };
      }),
    );
  }
}

