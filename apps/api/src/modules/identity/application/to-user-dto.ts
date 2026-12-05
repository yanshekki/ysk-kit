import type { UserDto } from '@ysk-kit/contracts';
import type { UserRecord } from '../domain/user';

export const toUserDto = (row: UserRecord): UserDto => ({
  id: row.id,
  email: row.email,
  phone: row.phone,
  displayName: row.displayName,
  role: row.role,
  status: row.status,
  createdAt: row.createdAt.toISOString(),
});
