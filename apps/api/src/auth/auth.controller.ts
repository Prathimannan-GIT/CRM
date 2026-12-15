import { Body, Controller, Delete, Get, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '@zara/validation';
import { z } from 'zod';
import {
  AuthenticatedUser,
  CurrentUser,
  Public,
  SkipTenantCheck,
} from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('register')
  async register(@Body(new ZodValidationPipe(registerSchema)) body: z.infer<typeof registerSchema>) {
    const data = await this.authService.register(body);
    return { message: 'Account registered. Please verify your email.', data };
  }

  @Public()
  @Post('verify-email')
  async verifyEmail(@Body(new ZodValidationPipe(verifyEmailSchema)) body: z.infer<typeof verifyEmailSchema>) {
    const data = await this.authService.verifyEmail(body.token);
    return { message: 'Email verified successfully', data };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('resend-verification')
  async resendVerification(
    @Body(new ZodValidationPipe(resendVerificationSchema)) body: z.infer<typeof resendVerificationSchema>,
  ) {
    const data = await this.authService.resendVerification(body.email);
    return { message: 'If the account is pending verification, a new token has been issued.', data };
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('login')
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: z.infer<typeof loginSchema>,
    @Req() req: Request,
  ) {
    const data = await this.authService.login(body, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return { message: data.mfaRequired ? 'MFA verification required' : 'Login successful', data };
  }

  @Public()
  @Post('refresh')
  async refresh(@Body('refreshToken') refreshToken: string) {
    const data = await this.authService.refreshTokens(refreshToken);
    return { message: 'Token refreshed', data };
  }

  @ApiBearerAuth()
  @SkipTenantCheck()
  @Post('logout')
  async logout(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.authService.logoutSession(user.sessionId, user.userId);
    return { message: 'Logged out of current session', data };
  }

  @ApiBearerAuth()
  @SkipTenantCheck()
  @Post('logout-all')
  async logoutAll(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.authService.logoutAllDevices(user.userId);
    return { message: 'Logged out from all devices', data };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('forgot-password')
  async forgotPassword(@Body(new ZodValidationPipe(forgotPasswordSchema)) body: z.infer<typeof forgotPasswordSchema>) {
    const data = await this.authService.forgotPassword(body.email);
    return { message: 'If an account exists, reset instructions have been issued.', data };
  }

  @Public()
  @Post('reset-password')
  async resetPassword(@Body(new ZodValidationPipe(resetPasswordSchema)) body: z.infer<typeof resetPasswordSchema>) {
    const data = await this.authService.resetPassword(body.token, body.newPassword);
    return { message: 'Password reset successfully', data };
  }

  @ApiBearerAuth()
  @SkipTenantCheck()
  @Post('mfa/setup')
  async setupMfa(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.authService.setupMfa(user.userId);
    return { message: 'MFA setup initialized', data };
  }

  @ApiBearerAuth()
  @SkipTenantCheck()
  @Post('mfa/verify')
  async verifyMfa(@CurrentUser() user: AuthenticatedUser, @Body('code') code: string) {
    const data = await this.authService.verifyMfaSetup(user.userId, code || '');
    return { message: 'MFA enabled successfully', data };
  }

  @ApiBearerAuth()
  @SkipTenantCheck()
  @Post('mfa/disable')
  async disableMfa(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.authService.disableMfa(user.userId);
    return { message: 'MFA disabled', data };
  }

  @ApiBearerAuth()
  @SkipTenantCheck()
  @Get('sessions')
  async sessions(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.authService.getSessions(user.userId);
    return { message: 'Active sessions retrieved', data };
  }

  @ApiBearerAuth()
  @SkipTenantCheck()
  @Delete('sessions/:id')
  async revokeSession(@CurrentUser() user: AuthenticatedUser, @Param('id') sessionId: string) {
    const data = await this.authService.logoutSession(sessionId, user.userId);
    return { message: 'Session revoked', data };
  }

  @ApiBearerAuth()
  @SkipTenantCheck()
  @Get('me')
  async me(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.authService.getMe(user.userId);
    return { message: 'Profile retrieved', data };
  }
}

