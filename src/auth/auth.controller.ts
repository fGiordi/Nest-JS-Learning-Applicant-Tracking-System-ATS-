import { Controller, Post, Get, Patch, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({ summary: 'Register a new user (starts on free plan)' })
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @ApiOperation({ summary: 'Login and receive a JWT' })
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @ApiOperation({ summary: 'Get the currently authenticated user (includes plan)' })
  @ApiBearerAuth()
  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Request() req: { user: unknown }) {
    return req.user;
  }

  @ApiOperation({ summary: 'Upgrade or downgrade your subscription plan' })
  @ApiBearerAuth()
  @Patch('plan')
  @UseGuards(JwtAuthGuard)
  updatePlan(
    @Request() req: { user: { id: number } },
    @Body() dto: UpdatePlanDto,
  ) {
    return this.authService.updatePlan(req.user.id, dto.plan);
  }
}
