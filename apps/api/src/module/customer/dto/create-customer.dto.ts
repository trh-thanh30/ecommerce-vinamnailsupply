import { Match } from 'app/common/decorators';
import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateCustomerDto {
  @IsString()
  @IsNotEmpty({
    message: 'Email is required',
  })
  email: string;

  @IsNotEmpty()
  @MinLength(6)
  password: string;

  @IsNotEmpty()
  @Match('password', { message: 'Confirm password does not match' })
  confirmPassword: string;

  @IsString()
  @IsNotEmpty({
    message: 'Username is required',
  })
  username: string;

  @IsString()
  @IsNotEmpty({
    message: 'Full name is required',
  })
  full_name: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsString()
  @IsOptional()
  avatar_url: string;
}
