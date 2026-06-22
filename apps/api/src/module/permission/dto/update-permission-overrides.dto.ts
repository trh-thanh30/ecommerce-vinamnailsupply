import { IsObject } from 'class-validator';

export class UpdatePermissionOverridesDto {
  @IsObject()
  overrides: Record<string, boolean | null>;
}
