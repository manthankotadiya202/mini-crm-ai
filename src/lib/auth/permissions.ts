import type { Role } from "@/generated/prisma/enums";

/**
 * Everything a signed-in user can do, and which roles may do it.
 * Viewers can read everything and generate summaries; only admins can change data.
 */
export const PERMISSIONS = {
  "contacts:read": ["ADMIN", "VIEWER"],
  "contacts:write": ["ADMIN"],
  "donations:write": ["ADMIN"],
  "notes:write": ["ADMIN"],
  "tags:write": ["ADMIN"],
  "insights:generate": ["ADMIN", "VIEWER"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}
