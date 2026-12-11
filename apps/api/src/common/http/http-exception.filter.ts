import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: Array<{ field?: string; message: string; code?: string }> = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const obj = body as Record<string, unknown>;
        message = typeof obj.message === 'string' ? obj.message : message;
        if (Array.isArray(obj.errors)) {
          errors = obj.errors as Array<{ field?: string; message: string }>;
        } else if (Array.isArray(obj.message)) {
          message = 'Validation failed';
          errors = obj.message.map((m) => ({ message: String(m) }));
        }
      }
    } else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
      if (process.env.NODE_ENV !== 'production') {
        errors = [{ message: exception.message }];
      }
    }

    res.status(status).json({
      success: false,
      message,
      errors,
    });
  }
}

