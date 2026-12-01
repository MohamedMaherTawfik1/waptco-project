import { SetMetadata } from '@nestjs/common';
export const PERMISSION_KEY = 'required-permission';
export const RequirePermission = (permission: string) =>
  SetMetadata(PERMISSION_KEY, permission);
