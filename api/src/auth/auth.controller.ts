import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import { LoginDto, RegisterDto } from './dto.js';
import { JwtGuard } from './jwt.guard.js';
import { UserId } from './user-id.decorator.js';

@ApiTags('auth')
@Controller('auth')
// Slows down password guessing: at most AUTH_RATE_LIMIT (default 10) attempts per minute per client.
@Throttle({ default: { limit: () => Number(process.env.AUTH_RATE_LIMIT ?? 10), ttl: 60_000 } })
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(@Body() body: RegisterDto) {
    return this.auth.register(body);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() body: LoginDto) {
    return this.auth.login(body);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  me(@UserId() userId: number) {
    return this.auth.me(userId);
  }
}
