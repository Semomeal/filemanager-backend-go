import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const payload =
      exception instanceof HttpException
        ? exception.getResponse()
        : { message: 'Internal server error' };

    const error = this.extractErrorMessage(payload);
    response.status(status).json({ error });
  }

  private extractErrorMessage(payload: string | object): string {
    if (typeof payload === 'string') {
      return payload;
    }

    if (payload && typeof payload === 'object') {
      const candidate = (payload as { message?: unknown }).message;
      if (Array.isArray(candidate)) {
        return candidate.join(', ');
      }

      if (typeof candidate === 'string') {
        return candidate;
      }
    }

    return 'Internal server error';
  }
}
