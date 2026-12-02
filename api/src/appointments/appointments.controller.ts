import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard.js';
import { UserId } from '../auth/user-id.decorator.js';
import { AppointmentsService } from './appointments.service.js';
import { BookDto, SlotsQuery } from './dto.js';

@ApiTags('appointments')
@Controller()
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  // Public: anyone can see free times before signing in.
  @Get('doctors/:id/slots')
  slots(@Param('id') doctorId: string, @Query() query: SlotsQuery) {
    return this.appointments.slots(doctorId, query.date);
  }

  @Post('appointments')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  book(@UserId() userId: number, @Body() body: BookDto) {
    return this.appointments.book(userId, body.doctorId, body.startsAt);
  }

  @Get('appointments/me')
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  mine(@UserId() userId: number) {
    return this.appointments.mine(userId);
  }

  @Post('appointments/:id/cancel')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtGuard)
  cancel(@UserId() userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.appointments.cancel(userId, id);
  }
}
