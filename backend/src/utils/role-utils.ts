import { RolesEnum } from "../types/graphql";

/**
 * Determines which roles are visible to the current user based on their role.
 * SUPER_ADMIN can see all roles, while other admins can only see ADMIN and FRONT_DESK.
 * 
 * @param userRole - The role of the current user
 * @param requestedRole - Optional specific role to filter by
 * @returns Prisma where clause for role filtering
 */
export const getVisibleRoles = (userRole: string, requestedRole?: string): any => {
    const isSuperAdmin = userRole === RolesEnum.SUPER_ADMIN;

    // SUPER_ADMIN can see all roles
    if (isSuperAdmin) {
        return requestedRole ? requestedRole : undefined;
    }

    // Non-SUPER_ADMIN can only see ADMIN and FRONT_DESK
    const visibleRoles = [RolesEnum.ADMIN, RolesEnum.FRONT_DESK];

    if (!requestedRole) {
        return { in: visibleRoles };
    }

    // If specific role requested, validate it's in visible roles
    return visibleRoles.includes(requestedRole as RolesEnum)
        ? requestedRole
        : { in: [] }; // Return empty if trying to access unauthorized role
};
