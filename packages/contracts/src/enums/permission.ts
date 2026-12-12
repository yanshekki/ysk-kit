import { z } from 'zod';
import type { UserRole } from './user-role.js';

export const Permission = {
  USER_CREATE: 'user.create',
  USER_LIST: 'user.list',
  USER_SUSPEND: 'user.suspend',
  AUDIT_READ: 'audit.read',
  FILE_UPLOAD: 'file.upload',
  LLM_USE: 'llm.use',
  BILLING_CHECKOUT: 'billing.checkout',
  ORG_MANAGE: 'org.manage',
  NOTIFICATION_READ: 'notification.read',
  DEVICE_MANAGE: 'device.manage',
  APIKEY_MANAGE: 'apikey.manage',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];
export const PERMISSION_VALUES = Object.values(Permission) as [Permission, ...Permission[]];
export const PermissionSchema = z.enum(PERMISSION_VALUES);

const SELF_SERVICE_PERMISSIONS = [
  Permission.FILE_UPLOAD,
  Permission.LLM_USE,
  Permission.BILLING_CHECKOUT,
  Permission.ORG_MANAGE,
  Permission.NOTIFICATION_READ,
  Permission.DEVICE_MANAGE,
  Permission.APIKEY_MANAGE,
] as const;

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  USER: [...SELF_SERVICE_PERMISSIONS],
  OPS: [
    ...SELF_SERVICE_PERMISSIONS,
    Permission.USER_CREATE,
    Permission.USER_LIST,
    Permission.AUDIT_READ,
  ],
  ADMIN: [
    ...SELF_SERVICE_PERMISSIONS,
    Permission.USER_CREATE,
    Permission.USER_LIST,
    Permission.USER_SUSPEND,
    Permission.AUDIT_READ,
  ],
};

export const roleHasPermission = (role: UserRole, permission: Permission): boolean =>
  ROLE_PERMISSIONS[role].includes(permission);

export const claimsHasPermission = (
  claims: { role: UserRole; permissions?: readonly Permission[] },
  permission: Permission,
): boolean => {
  if (claims.permissions) return claims.permissions.includes(permission);
  return roleHasPermission(claims.role, permission);
};
