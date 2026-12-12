import { z } from 'zod';

export const UserRole = {
  USER: 'USER',
  ADMIN: 'ADMIN',
  OPS: 'OPS',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];
export const USER_ROLE_VALUES = Object.values(UserRole) as [UserRole, ...UserRole[]];
export const UserRoleSchema = z.enum(USER_ROLE_VALUES);

const USER_ROLE_RANK: Record<UserRole, number> = {
  USER: 0,
  OPS: 1,
  ADMIN: 2,
};

/** Actor may assign `target` only when their rank is greater or equal. */
export const canAssignUserRole = (actor: UserRole, target: UserRole): boolean =>
  USER_ROLE_RANK[actor] >= USER_ROLE_RANK[target];

export const USER_ROLE_LABELS: Record<UserRole, { 'zh-HK': string; en: string }> = {
  USER: { 'zh-HK': '用戶', en: 'User' },
  ADMIN: { 'zh-HK': '管理員', en: 'Admin' },
  OPS: { 'zh-HK': '營運', en: 'Ops' },
};
