import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, IsString, Matches } from 'class-validator';

export class SlotsQuery {
  @ApiProperty({ example: '2026-12-06', description: 'Date in the clinic time zone' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date: string;
}

export class BookDto {
  @ApiProperty({ description: 'Doctor id (Strapi documentId)' })
  @IsString()
  doctorId: string;

  @ApiProperty({ example: '2026-12-06T15:00:00.000Z', description: 'startsAt of a slot from /doctors/:id/slots' })
  @IsISO8601({ strict: true })
  startsAt: string;
}
