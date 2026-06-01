import { prismaClient } from "../../db/prisma-client";
import { withAuth, adminOnly } from "../../utils/resolver-wrapper";
import { getVisibleRoles } from "../../utils/role-utils";
import {
    GraphQLContext,
    ParkingSpotArgs,
    ReservationArgs,
    RolesEnum,
    ComprehensiveReportArgs,
    UsersArgs,
} from "../../types/graphql";
import { Prisma } from "../../generated/prisma";
import { ERROR_MESSAGES, SYSTEM_TENANT_CODE, LONG_TERM_THRESHOLD_DAYS } from "../../constants";
import { generateDefaultLayouts } from "../../utils/layout-utils";
import { BadRequestError } from "../../utils/errors";

export const Query = {
    tenants: withAuth(async (_: unknown, __: unknown, ctx: GraphQLContext) => {
        return prismaClient.tenant.findMany({
            where: {
                registration_code: {
                    not: SYSTEM_TENANT_CODE,
                },
            },
        });
    }, { requireTenant: false, requireSameTenant: false, roles: [RolesEnum.SUPER_ADMIN.toString()], errorMessage: ERROR_MESSAGES.TENANTS_QUERY }),

    tenant: withAuth(async (_: unknown, { id }: { id: string }, ctx: GraphQLContext) => {
        return prismaClient.tenant.findUnique({
            where: { id },
        });
    }, { requireTenant: false, requireSameTenant: false, roles: [RolesEnum.SUPER_ADMIN.toString()], errorMessage: "You must be a super admin to view tenant details" }),

    adminUsers: withAuth(async (_: unknown, { tenantId }: { tenantId?: string }, ctx: GraphQLContext) => {
        const whereClause: Prisma.userWhereInput = {
            role: RolesEnum.ADMIN,
        };

        if (tenantId) {
            whereClause.tenant_id = tenantId;
        }

        return prismaClient.user.findMany({
            where: whereClause,
            include: { tenant: true },
            orderBy: { created_at: 'desc' }
        });
    }, { requireTenant: false, requireSameTenant: false, roles: [RolesEnum.SUPER_ADMIN.toString()], errorMessage: "You must be a super admin to view admin users" }),

    parkingSpots: withAuth(async (_: unknown, __: unknown, ctx: GraphQLContext) => {
        return prismaClient.parking_spot.findMany({
            where: { tenant_id: ctx.tenant!.id },
            orderBy: { spot_number: 'asc' },
        });
    }, { errorMessage: ERROR_MESSAGES.PARKING_SPOTS_QUERY }),

    parkingSpot: withAuth(async (_: unknown, { id }: ParkingSpotArgs, ctx: GraphQLContext) => {
        return prismaClient.parking_spot.findFirst({
            where: { id, tenant_id: ctx.tenant!.id },
        });
    }, { errorMessage: ERROR_MESSAGES.PARKING_SPOT_QUERY }),

    reservations: withAuth(async (_: unknown, { checked_out, limit = 500, offset = 0 }: { checked_out?: boolean, limit?: number, offset?: number }, ctx: GraphQLContext) => {
        const where: Record<string, unknown> = { tenant_id: ctx.tenant!.id };
        if (checked_out !== undefined) where.checked_out = checked_out;
        return prismaClient.guest_parking_record.findMany({
            where,
            take: Math.min(limit, 1000),
            skip: offset,
            orderBy: { start_datetime: 'desc' },
        });
    }, { errorMessage: ERROR_MESSAGES.RESERVATIONS_QUERY }),

    reservation: withAuth(async (_: unknown, { id }: ReservationArgs, ctx: GraphQLContext) => {
        return prismaClient.guest_parking_record.findFirst({
            where: { id, tenant_id: ctx.tenant!.id },
        });
    }, { errorMessage: ERROR_MESSAGES.RESERVATION_QUERY }),

    activeGuests: withAuth(async (_: unknown, __: unknown, ctx: GraphQLContext) => {
        return prismaClient.guest_parking_record.findMany({
            where: {
                tenant_id: ctx.tenant!.id,
                checked_out: false,
            },
        });
    }, { errorMessage: ERROR_MESSAGES.ACTIVE_GUESTS_QUERY }),



    comprehensiveReport: withAuth(
        async (
            _: unknown,
            { start, end }: ComprehensiveReportArgs,
            ctx: GraphQLContext
        ) => {

            /**
             * 1️⃣ Normalize incoming date range
             * We expand the selected days to full-day boundaries
             */
            const startDate = new Date(start);
            const endDate = new Date(end);

            if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
                throw new BadRequestError("Invalid date range: start and end must be valid dates");
            }

            if (endDate <= startDate) {
                throw new BadRequestError("Invalid date range: end must be after start");
            }

            const MAX_RANGE_DAYS = 366;
            const rangeDays = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
            if (rangeDays > MAX_RANGE_DAYS) {
                throw new BadRequestError(`Date range must not exceed ${MAX_RANGE_DAYS} days`);
            }

            const s = new Date(
                startDate.getFullYear(),
                startDate.getMonth(),
                startDate.getDate(),
                0, 0, 0, 0
            );

            const e = new Date(
                endDate.getFullYear(),
                endDate.getMonth(),
                endDate.getDate(),
                23, 59, 59, 999
            );

            /**
             * 2️⃣ Revenue Records
             * Revenue is recognized ONLY when a vehicle actually checks out
             * So we use `actual_checkout_datetime`
             */
            const revenueRecords =
                await prismaClient.guest_parking_record.findMany({
                    where: {
                        tenant_id: ctx.tenant!.id,
                        checked_out: true,
                        actual_checkout_datetime: {
                            gte: s,
                            lte: e
                        }
                    },
                    include: { parking_spot: true },
                    orderBy: { actual_checkout_datetime: "desc" }
                });

            /**
             * 3️⃣ Total Revenue
             * Simple sum of finalized parking charges
             */
            const totalRevenue = revenueRecords.reduce(
                (sum, r) => sum + (Number(r.total_amount) || 0),
                0
            );

            /**
             * 4️⃣ Revenue grouped by checkout date
             * This is what powers day-wise revenue charts
             */
            const revenueByDayMap = new Map<string, number>();

            revenueRecords.forEach(r => {
                if (!r.actual_checkout_datetime) return;

                const dateKey =
                    r.actual_checkout_datetime.toISOString().split("T")[0];

                revenueByDayMap.set(
                    dateKey,
                    (revenueByDayMap.get(dateKey) || 0) +
                    (Number(r.total_amount) || 0)
                );
            });

            const revenueByDay = Array.from(revenueByDayMap.entries())
                .map(([date, revenue]) => ({ date, revenue }))
                .sort((a, b) => a.date.localeCompare(b.date));

            /**
             * 5️⃣ Occupancy Records
             * Any parking session that overlaps the report window
             */
            const overlappingRecords =
                await prismaClient.guest_parking_record.findMany({
                    where: {
                        tenant_id: ctx.tenant!.id,
                        start_datetime: { lte: e },
                        OR: [
                            { actual_checkout_datetime: { gte: s } },
                            { checked_out: false }
                        ]
                    }
                });

            /**
             * 6️⃣ Occupancy Percentage Calculation
             * Occupancy = occupied minutes / total possible minutes
             */
            const totalSpots =
                await prismaClient.parking_spot.count({
                    where: { tenant_id: ctx.tenant!.id }
                });

            let totalOccupiedMinutes = 0;
            const totalMinutesInPeriod =
                (e.getTime() - s.getTime()) / (1000 * 60);

            overlappingRecords.forEach(r => {
                const effectiveStart =
                    new Date(r.start_datetime) < s
                        ? s
                        : new Date(r.start_datetime);

                const effectiveEnd = r.actual_checkout_datetime
                    ? new Date(r.actual_checkout_datetime)
                    : new Date(); // still parked

                const boundedEnd =
                    effectiveEnd > e ? e : effectiveEnd;

                const durationMinutes =
                    (boundedEnd.getTime() -
                        effectiveStart.getTime()) / (1000 * 60);

                if (durationMinutes > 0)
                    totalOccupiedMinutes += durationMinutes;
            });

            const occupancyPercentage =
                totalSpots > 0 && totalMinutesInPeriod > 0
                    ? (totalOccupiedMinutes /
                        (totalSpots * totalMinutesInPeriod)) *
                    100
                    : 0;

            /**
             * 7️⃣ Average Parking Duration (hours)
             * Uses actual checkout time for accuracy
             */
            let totalDurationHours = 0;

            revenueRecords.forEach(r => {
                if (!r.actual_checkout_datetime) return;

                const durationHours =
                    (new Date(r.actual_checkout_datetime).getTime() -
                        new Date(r.start_datetime).getTime()) /
                    (1000 * 60 * 60);

                if (durationHours > 0)
                    totalDurationHours += durationHours;
            });

            const averageDurationHours =
                revenueRecords.length > 0
                    ? totalDurationHours / revenueRecords.length
                    : 0;

            /**
             * 8️⃣ Spot Usage Statistics
             * Counts usage & revenue per parking spot
             */
            const spotUsageMap = new Map<
                number,
                { count: number; revenue: number }
            >();

            revenueRecords.forEach(r => {
                const spotNum = (r as any).checked_out_spot_no ?? r.parking_spot?.spot_number;
                if (!spotNum) return;

                const current =
                    spotUsageMap.get(spotNum) ||
                    { count: 0, revenue: 0 };

                spotUsageMap.set(spotNum, {
                    count: current.count + 1,
                    revenue:
                        current.revenue +
                        (Number(r.total_amount) || 0)
                });
            });

            const spotUsage = Array.from(spotUsageMap.entries())
                .map(([spot_number, data]) => ({
                    spot_number,
                    usage_count: data.count,
                    revenue: data.revenue
                }))
                .sort((a, b) => b.usage_count - a.usage_count);

            /**
             * 9️⃣ Long-Term Parkers
             * Detects vehicles staying beyond threshold
             */
            const longTermParkers = overlappingRecords.filter(r => {
                const endTime = r.actual_checkout_datetime
                    ? new Date(r.actual_checkout_datetime)
                    : new Date();

                const durationHours =
                    (endTime.getTime() -
                        new Date(r.start_datetime).getTime()) /
                    (1000 * 60 * 60);

                return (
                    durationHours >
                    LONG_TERM_THRESHOLD_DAYS * 24
                );
            });

            /**
             * 🔟 Final Response
             */
            return {
                start,
                end,
                total_revenue: totalRevenue,
                total_reservations: revenueRecords.length,
                active_reservations:
                    overlappingRecords.filter(r => !r.checked_out)
                        .length,
                occupancy_percentage:
                    Math.round(occupancyPercentage * 100) / 100,
                average_duration_hours:
                    Math.round(averageDurationHours * 100) / 100,
                revenue_by_day: revenueByDay,
                spot_usage: spotUsage,
                long_term_parkers: longTermParkers,
                reservations: revenueRecords
            };
        },
        { errorMessage: "Failed to generate comprehensive report" }
    ),

    systemSettings: withAuth(async (_: unknown, __: unknown, ctx: GraphQLContext) => {
        const settings = await prismaClient.system_settings.findUnique({
            where: { tenant_id: ctx.tenant!.id },
        });

        if (!settings) return null;

        const actualSpotCount = await prismaClient.parking_spot.count({
            where: { tenant_id: ctx.tenant!.id }
        });

        return {
            ...settings,
            total_spots: actualSpotCount,
        };
    }, { errorMessage: ERROR_MESSAGES.SYSTEM_SETTINGS_QUERY }),

    users: adminOnly(async (_: unknown, args: UsersArgs, ctx: GraphQLContext) => {
        const { page = 1, pageSize = 10, filters = {} } = args;
        const { search, role, status } = filters;

        const whereClause: Prisma.userWhereInput = {
            tenant_id: ctx.tenant!.id,
            role: getVisibleRoles(ctx.user!.role, role)
        };

        if (status && status !== 'all') {
            whereClause.is_active = status === 'active';
        }

        if (search?.trim()) {
            whereClause.OR = [
                { username: { contains: search, mode: 'insensitive' } },
                { name: { contains: search, mode: 'insensitive' } }
            ];
        }

        const total = await prismaClient.user.count({ where: whereClause });

        const totalPages = Math.ceil(total / pageSize);
        const skip = (page - 1) * pageSize;

        const users = await prismaClient.user.findMany({
            where: whereClause,
            include: { tenant: true },
            skip,
            take: pageSize,
            orderBy: { created_at: 'desc' }
        });

        return {
            users,
            pagination: {
                total,
                page,
                pageSize,
                totalPages
            }
        };
    }, "You must be an admin to view users"),

    user: adminOnly(async (_: unknown, { id }: { id: string }, ctx: GraphQLContext) => {
        const user = await prismaClient.user.findFirst({
            where: {
                id,
                tenant_id: ctx.tenant!.id
            },
            include: { tenant: true },
        });

        if (user && user.role === RolesEnum.SUPER_ADMIN && ctx.user!.role !== RolesEnum.SUPER_ADMIN) {
            return null;
        }

        return user;
    }, "You must be an admin to view user details"),

    parkingLayouts: adminOnly(async (_: unknown, __: unknown, ctx: GraphQLContext) => {
        return prismaClient.parking_layout.findMany({
            where: { tenant_id: ctx.tenant!.id },
            orderBy: [
                { is_active: 'desc' },
                { created_at: 'desc' }
            ],
        });
    }, "You must be an admin to view parking layouts"),

    activeLayout: withAuth(async (_: unknown, __: unknown, ctx: GraphQLContext) => {
        return prismaClient.parking_layout.findFirst({
            where: {
                tenant_id: ctx.tenant!.id,
                is_active: true,
            },
        });
    }, { errorMessage: "You must be authenticated to view active layout" }),

    layoutPresets: adminOnly(async () => {
        const presets = generateDefaultLayouts();
        return Object.values(presets);
    }, "You must be an admin to view layout presets"),
};
