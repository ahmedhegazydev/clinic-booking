import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, Matches, MinLength } from 'class-validator';

// Egyptian mobile numbers: 010, 011, 012 or 015 followed by 8 digits.
const EGYPT_PHONE = /^01[0125]\d{8}$/;

export class RegisterDto {
  @ApiProperty({ example: 'Ahmed Ali' })
  @IsString()
  @Length(2, 60)
  name: string;

  @ApiProperty({ example: '01012345678' })
  @Matches(EGYPT_PHONE, { message: 'phone must be an Egyptian mobile number' })
  phone: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;
}

export class LoginDto {
  @ApiProperty({ example: '01012345678' })
  @IsString()
  phone: string;

  @ApiProperty()
  @IsString()
  password: string;
}
