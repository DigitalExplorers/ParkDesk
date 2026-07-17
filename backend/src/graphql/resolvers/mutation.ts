import bcryptjs from "bcryptjs";
import jwt from "jsonwebtoken";
import QRCode from "qrcode";
import { prismaClient } from "../../db/prisma-client";
import { withAuth, publicResolver, adminOnly } from "../../utils/resolver-wrapper";
import { ConflictError, InternalServerError, BadRequestError, NotFoundError } from "../../utils/errors";
import { DEFAULT_PARKING_SPOTS, DEFAULT_PRICING_PER_DAY, DEFAULT_REGISTRATION_CODE, SYSTEM_TENANT_CODE, ERROR_MESSAGES } from "../../constants";
import {
    GraphQLContext,
    LoginArgs,
    UpdateParkingSpotArgs,
    CreateReservationArgs,
    UpdateReservationArgs,
    CheckoutReservationArgs,
    UpdateSystemSettingsArgs,
    RolesEnum,
    LayoutTypeEnum,
    CreateLayoutArgs,
    UpdateLayoutArgs,
    SetActiveLayoutArgs,
    DeleteLayoutArgs,
} from "../../types/graphql";
import {
    generateDefaultLayouts,
    validateLayoutConfig,
    calculateTotalSpots,
    syncParkingSpotsWithLayout,
} from "../../utils/layout-utils";
import { calculateTotalAmount, calculateLateFee } from "../../utils/billing-calculator";


export const Mutation = {
    login: publicResolver(async (_: unknown, { username, password }: LoginArgs) => {
        const user = await prismaClient.user.findUnique({
            where: { username: username.trim() },
            include: { tenant: true }
        });
        if (!user) throw new BadRequestError("Invalid login");

        const ok = await bcryptjs.compare(password.trim(), user.password_hash);
        if (!ok) throw new BadRequestError("Invalid login");

        if (!user.is_active) {
            throw new BadRequestError(ERROR_MESSAGES.ACCOUNT_SUSPENDED);
        }

        const token = jwt.sign(
            { userId: user.id, tenantId: user.tenant_id, role: user.role },
            process.env.JWT_SECRET!,
            { expiresIn: "7d" }
        );
        return { token, user };
    }, ERROR_MESSAGES.LOGIN_MUTATION),

    // COMMENTED OUT: Signup functionality disabled - can be restored if needed in future
    // register: publicResolver(async (_: unknown, { username, password }: LoginArgs) => {
    //     const tenant = await prismaClient.tenant.findUnique({
    //         where: { registration_code: DEFAULT_REGISTRATION_CODE },
    //     });

    //     if (!tenant) {
    //         throw new InternalServerError("Default tenant not found. Please contact administrator.");
    //     }

    //     const existingUser = await prismaClient.user.findUnique({
    //         where: { username },
    //     });

    //     if (existingUser) {
    //         throw new ConflictError("Username already exists. Please choose a different username.");
    //     }

    //     const passwordHash = await bcryptjs.hash(password, 10);

    //     const user = await prismaClient.user.create({
    //         data: {
    //             username,
    //             password_hash: passwordHash,
    //             role: RolesEnum.FRONT_DESK,
    //             tenant_id: tenant.id,
    //         },
    //         include: { tenant: true },
    //     });

    //     const token = jwt.sign(
    //         { userId: user.id, tenantId: user.tenant_id, role: user.role },
    //         process.env.JWT_SECRET!,
    //         { expiresIn: "7d" }
    //     );

    //     return { token, user };
    // }, ERROR_MESSAGES.REGISTER_MUTATION),

    createTenant: withAuth(async (_: unknown, { code, name, type }: { code: string; name: string; type: string }, ctx: GraphQLContext) => {
        const existingTenant = await prismaClient.tenant.findUnique({
            where: { registration_code: code },
        });

        if (existingTenant) {
            throw new ConflictError("Tenant with this registration code already exists");
        }

        const tenant = await prismaClient.tenant.create({
            data: {
                registration_code: code,
                name,
                type: type as any,
            },
        });

        // Create default system settings for the new tenant
        await prismaClient.system_settings.create({
            data: {
                tenant_id: tenant.id,
                price_per_day: DEFAULT_PRICING_PER_DAY,
                total_spots: DEFAULT_PARKING_SPOTS,
            },
        });


        // Create default U-shaped layout
        try {
            const defaultLayouts = generateDefaultLayouts();
            const uShapeConfig = defaultLayouts[LayoutTypeEnum.U_SHAPE];

            if (uShapeConfig) {
                const layout = await prismaClient.parking_layout.create({
                    data: {
                        name: uShapeConfig.name,
                        layout_type: LayoutTypeEnum.U_SHAPE,
                        config: uShapeConfig.config as any,
                        total_spots: calculateTotalSpots(uShapeConfig.config),
                        tenant_id: tenant.id,
                        is_active: true,
                    },
                });

                await syncParkingSpotsWithLayout(prismaClient, layout.id, tenant.id, uShapeConfig.config);
            }
        } catch (e: any) {
            throw new Error(`DEBUG ERROR: ${e.message} - ${JSON.stringify(e)}`);
        }

        return tenant;
        // }, { requireTenant: false, requireSameTenant: false, roles: [RolesEnum.SUPER_ADMIN.toString()], errorMessage: "You must be a super admin to create tenants" }),
    }, { requireTenant: false, requireSameTenant: false }), // REVERT THIS: Removed super admin requirement for testing

    updateTenant: withAuth(async (_: unknown, { id, name, type }: { id: string; name?: string; type?: string }, ctx: GraphQLContext) => {
        // Check if trying to update the System tenant
        const tenant = await prismaClient.tenant.findUnique({
            where: { id },
        });

        if (!tenant) {
            throw new NotFoundError("Tenant not found");
        }

        if (tenant.registration_code === SYSTEM_TENANT_CODE) {
            throw new BadRequestError("Cannot modify the System tenant. This tenant is reserved for system administration.");
        }

        const updateData: any = {};
        if (name !== undefined) updateData.name = name;
        if (type !== undefined) updateData.type = type;

        const updatedTenant = await prismaClient.tenant.update({
            where: { id },
            data: updateData,
        });

        return updatedTenant;
    }, { requireTenant: false, requireSameTenant: false, roles: [RolesEnum.SUPER_ADMIN.toString()], errorMessage: "You must be a super admin to update tenants" }),

    deleteTenant: withAuth(async (_: unknown, { id }: { id: string }, ctx: GraphQLContext) => {
        // Check if trying to delete the System tenant
        const tenant = await prismaClient.tenant.findUnique({
            where: { id },
        });

        if (!tenant) {
            throw new NotFoundError("Tenant not found");
        }

        if (tenant.registration_code === SYSTEM_TENANT_CODE) {
            throw new BadRequestError("Cannot delete the System tenant. This tenant is reserved for system administration.");
        }

        // Check if tenant has any users
        const userCount = await prismaClient.user.count({
            where: { tenant_id: id },
        });

        if (userCount > 0) {
            throw new BadRequestError(`Cannot delete tenant with ${userCount} existing user(s). Please delete or reassign users first.`);
        }

        // Check if tenant has any parking spots
        const spotCount = await prismaClient.parking_spot.count({
            where: { tenant_id: id },
        });

        if (spotCount > 0) {
            throw new BadRequestError(`Cannot delete tenant with ${spotCount} existing parking spot(s). Please delete spots first.`);
        }

        // Delete system settings first (if exists)
        await prismaClient.system_settings.deleteMany({
            where: { tenant_id: id },
        });

        // Delete tenant
        await prismaClient.tenant.delete({
            where: { id },
        });

        return true;
    }, { requireTenant: false, requireSameTenant: false, roles: [RolesEnum.SUPER_ADMIN.toString()], errorMessage: "You must be a super admin to delete tenants" }),

    createAdmin: withAuth(async (_: unknown, { tenantId, username, password, name, role }: { tenantId: string; username: string; password: string; name?: string; role: string }, ctx: GraphQLContext) => {
        username = username.trim();
        password = password.trim();

        if (!password || password.length < 6) {
            throw new BadRequestError("Password must be at least 6 characters long");
        }

        // Only allow creating ADMIN role users
        if (role !== RolesEnum.ADMIN) {
            throw new BadRequestError("Can only create users with ADMIN role");
        }

        const existingUser = await prismaClient.user.findUnique({
            where: { username },
        });

        if (existingUser) {
            throw new ConflictError("Username already exists");
        }

        // Verify tenant exists
        const tenant = await prismaClient.tenant.findUnique({
            where: { id: tenantId },
        });

        if (!tenant) {
            throw new NotFoundError("Tenant not found");
        }

        const passwordHash = await bcryptjs.hash(password, 10);

        const user = await prismaClient.user.create({
            data: {
                username,
                password_hash: passwordHash,
                name,
                role: role as RolesEnum,
                tenant_id: tenantId,
                is_active: true,
            },
            include: { tenant: true },
        });

        return user;
    }, { requireTenant: false, requireSameTenant: false, roles: [RolesEnum.SUPER_ADMIN.toString()], errorMessage: "You must be a super admin to create admin users" }),

    updateAdmin: withAuth(async (_: unknown, { userId, name, username, tenantId, isActive }: { userId: string; name?: string; username?: string; tenantId?: string; isActive?: boolean }, ctx: GraphQLContext) => {
        if (username) username = username.trim();
        const user = await prismaClient.user.findUnique({
            where: { id: userId },
        });

        if (!user) {
            throw new NotFoundError("User not found");
        }

        // Only allow updating ADMIN role users
        if (user.role !== RolesEnum.ADMIN) {
            throw new BadRequestError("Can only update users with ADMIN role");
        }

        const updateData: any = {};
        if (name !== undefined) updateData.name = name;
        if (isActive !== undefined) updateData.is_active = isActive;

        if (username && username !== user.username) {
            const existingUser = await prismaClient.user.findUnique({
                where: { username },
            });
            if (existingUser) {
                throw new ConflictError("Username already exists");
            }
            updateData.username = username;
        }

        if (tenantId && tenantId !== user.tenant_id) {
            const tenant = await prismaClient.tenant.findUnique({
                where: { id: tenantId },
            });
            if (!tenant) {
                throw new NotFoundError("Tenant not found");
            }
            updateData.tenant_id = tenantId;
        }

        updateData.updated_at = new Date();

        const updatedUser = await prismaClient.user.update({
            where: { id: userId },
            data: updateData,
            include: { tenant: true },
        });

        return updatedUser;
    }, { requireTenant: false, requireSameTenant: false, roles: [RolesEnum.SUPER_ADMIN.toString()], errorMessage: "You must be a super admin to update admin users" }),

    deleteAdmin: withAuth(async (_: unknown, { userId }: { userId: string }, ctx: GraphQLContext) => {
        const user = await prismaClient.user.findUnique({
            where: { id: userId },
        });

        if (!user) {
            throw new NotFoundError("User not found");
        }

        // Only allow deleting ADMIN role users
        if (user.role !== RolesEnum.ADMIN) {
            throw new BadRequestError("Can only delete users with ADMIN role");
        }

        await prismaClient.user.delete({
            where: { id: userId },
        });

        return true;
    }, { requireTenant: false, requireSameTenant: false, roles: [RolesEnum.SUPER_ADMIN.toString()], errorMessage: "You must be a super admin to delete admin users" }),

    updateParkingSpot: withAuth(async (_: unknown, { id, status }: UpdateParkingSpotArgs, ctx: GraphQLContext) => {
        return prismaClient.parking_spot.update({
            where: { id },
            data: { status },
        });
    }, { errorMessage: ERROR_MESSAGES.UPDATE_PARKING_SPOT_MUTATION }),

    createReservation: withAuth(async (_: unknown, args: CreateReservationArgs, ctx: GraphQLContext) => {
        const { parking_spot_id, ...restArgs } = args;

        const existingLicensePlateReservation = await prismaClient.guest_parking_record.findFirst({
            where: {
                license_plate: args.license_plate,
                tenant_id: ctx.tenant!.id,
                checked_out: false,
            },
            include: {
                parking_spot: true
            }
        });

        if (existingLicensePlateReservation) {
            throw new ConflictError(
                `License plate "${args.license_plate}" already has an active reservation at spot #${existingLicensePlateReservation.parking_spot?.spot_number}`
            );
        }

        const overlappingReservation = await prismaClient.guest_parking_record.findFirst({
            where: {
                spot_id: parking_spot_id,
                tenant_id: ctx.tenant!.id,
                checked_out: false,
                AND: [
                    { start_datetime: { lt: new Date(args.end_datetime) } },
                    { end_datetime: { gt: new Date(args.start_datetime) } }
                ]
            },
            include: {
                parking_spot: true
            }
        });

        if (overlappingReservation) {
            throw new ConflictError(
                `Parking spot #${overlappingReservation.parking_spot?.spot_number} is already booked from ${new Date(overlappingReservation.start_datetime).toLocaleString()} to ${new Date(overlappingReservation.end_datetime).toLocaleString()}`
            );
        }

        // Get system settings for rates
        const settings = await prismaClient.system_settings.findUnique({
            where: { tenant_id: ctx.tenant!.id },
        });

        const dailyRate = Number(settings?.price_per_day ?? DEFAULT_PRICING_PER_DAY);
        const hourlyRate = Number(settings?.price_per_hour ?? 5.00);

        // Calculate initial total amount based on billing mode
        const billingMode = (args as any).billing_mode || 'DAILY';
        const { totalAmount } = calculateTotalAmount(
            new Date(args.start_datetime),
            new Date(args.end_datetime),
            billingMode,
            dailyRate,
            hourlyRate
        );

        // Get parking spot details for QR code
        const parkingSpot = parking_spot_id ? await prismaClient.parking_spot.findUnique({
            where: { id: parking_spot_id }
        }) : null;

        // Create the reservation with billing information
        const reservation = await prismaClient.guest_parking_record.create({
            data: {
                ...restArgs,
                spot_id: parking_spot_id,
                tenant_id: ctx.tenant!.id,
                billing_mode: billingMode as any,
                hourly_rate: hourlyRate,
                total_amount: totalAmount,
            },
        });

        // Generate QR code data
        const qrData = {
            reservationId: reservation.id,
            guestName: `${reservation.guest_first_name} ${reservation.guest_last_name}`,
            guestMobile: reservation.guest_mobile_number,
            roomNumber: reservation.room_number,
            vehicle: {
                make: reservation.vehicle_make,
                model: reservation.vehicle_model,
                color: reservation.vehicle_color,
                licensePlate: reservation.license_plate,
            },
            parkingSpot: parkingSpot ? parkingSpot.spot_number : null,
            startDate: reservation.start_datetime.toISOString(),
            endDate: reservation.end_datetime.toISOString(),
        };

        // Generate QR code as base64 string
        const qrCodeBase64 = await QRCode.toDataURL(JSON.stringify(qrData), {
            errorCorrectionLevel: 'M',
            type: 'image/png',
            width: 300,
        });

        // Update reservation with QR code
        const updatedReservation = await prismaClient.guest_parking_record.update({
            where: { id: reservation.id },
            data: { qr_code: qrCodeBase64 },
        });

        return updatedReservation;
    }, { errorMessage: ERROR_MESSAGES.CREATE_RESERVATION_MUTATION }),

    updateReservation: withAuth(async (_: unknown, { id, ...data }: UpdateReservationArgs, ctx: GraphQLContext) => {
        const { start_datetime, end_datetime, parking_spot_id, license_plate, reservation_number } = data;
        const billing_mode = (data as any).billing_mode;

        // Fetch existing reservation
        const existingReservation = await prismaClient.guest_parking_record.findUnique({
            where: { id },
            include: { parking_spot: true }
        });

        if (!existingReservation) {
            throw new NotFoundError("Reservation not found");
        }

        // 1. License Plate Conflict Check
        // Only check if license plate is changing
        if (license_plate && license_plate !== existingReservation.license_plate) {
            const existingLicensePlateReservation = await prismaClient.guest_parking_record.findFirst({
                where: {
                    license_plate: license_plate,
                    tenant_id: ctx.tenant!.id,
                    checked_out: false,
                    id: { not: id } // Exclude self
                },
                include: { parking_spot: true }
            });

            if (existingLicensePlateReservation) {
                throw new ConflictError(
                    `License plate "${license_plate}" already has an active reservation at spot #${existingLicensePlateReservation.parking_spot?.spot_number}`
                );
            }
        }

        // 2. Overlap Check
        // Check if spot or times are changing
        const isTimeChanging = start_datetime || end_datetime;
        const isSpotChanging = parking_spot_id && parking_spot_id !== existingReservation.spot_id;

        const targetSpotId = parking_spot_id || existingReservation.spot_id;
        const targetStart = start_datetime ? new Date(start_datetime) : existingReservation.start_datetime;
        const targetEnd = end_datetime ? new Date(end_datetime) : existingReservation.end_datetime;

        if (isTimeChanging || isSpotChanging) {

            if (targetSpotId) {
                const overlappingReservation = await prismaClient.guest_parking_record.findFirst({
                    where: {
                        spot_id: targetSpotId,
                        tenant_id: ctx.tenant!.id,
                        checked_out: false,
                        id: { not: id }, // Exclude self
                        AND: [
                            { start_datetime: { lt: targetEnd } },
                            { end_datetime: { gt: targetStart } }
                        ]
                    },
                    include: {
                        parking_spot: true
                    }
                });

                if (overlappingReservation) {
                    throw new ConflictError(
                        `Parking spot #${overlappingReservation.parking_spot?.spot_number} is already booked during this time.`
                    );
                }
            }
        }

        // Prepare update data
        const updateData: any = { ...data };

        // 3. Recalculate Total Amount if needed
        // If billing_mode, start_datetime, or end_datetime changes, we need to recalculate total
        const isBillingModeChanging = billing_mode && billing_mode !== existingReservation.billing_mode;

        if (isTimeChanging || isBillingModeChanging) {
            // Get system settings for rates
            const settings = await prismaClient.system_settings.findUnique({
                where: { tenant_id: ctx.tenant!.id },
            });

            const dailyRate = Number(settings?.price_per_day ?? DEFAULT_PRICING_PER_DAY);
            // Use existing hourly rate if not present in settings, or default
            const hourlyRate = Number(settings?.price_per_hour ?? 5.00);

            const targetBillingMode = isBillingModeChanging ? billing_mode : (existingReservation.billing_mode as string);

            const { totalAmount } = calculateTotalAmount(
                targetStart,
                targetEnd,
                targetBillingMode as any,
                dailyRate,
                hourlyRate
            );

            updateData.total_amount = totalAmount;

            // If billing mode changed, we should probably update it in the DB too
            if (isBillingModeChanging) {
                updateData.billing_mode = billing_mode;
            }
        }

        // Remove parking_spot_id from data passed to Prisma and map to spot_id if present
        if (parking_spot_id) {
            delete updateData.parking_spot_id;
            updateData.spot_id = parking_spot_id;
        }

        return prismaClient.guest_parking_record.update({
            where: { id },
            data: updateData,
        });
    }, { errorMessage: ERROR_MESSAGES.UPDATE_RESERVATION_MUTATION }),

    checkoutReservation: withAuth(async (_: unknown, args: any, ctx: GraphQLContext) => {
        const { id, actual_checkout_datetime } = args;

        const record = await prismaClient.guest_parking_record.findFirst({
            where: { id, tenant_id: ctx.tenant!.id },
            include: { parking_spot: true }
        });

        if (!record) throw new NotFoundError("Reservation not found");
        if (record.checked_out) throw new BadRequestError("Reservation already checked out");

        // Default to scheduled end_datetime if no actual checkout time provided
        const actualCheckout = actual_checkout_datetime
            ? new Date(actual_checkout_datetime)
            : new Date(record.end_datetime);

        // Get hourly rate (use snapshot from reservation or fetch from settings)
        const hourlyRate = record.hourly_rate
            ? Number(record.hourly_rate)
            : await prismaClient.system_settings.findUnique({
                where: { tenant_id: ctx.tenant!.id },
            }).then(s => Number(s?.price_per_hour ?? 5.00));

        // Calculate late fee if checked out late
        const lateFee = calculateLateFee(
            new Date(record.end_datetime),
            actualCheckout,
            hourlyRate
        );

        // Calculate final total: original amount + late fee
        const originalAmount = Number(record.total_amount ?? 0);
        const finalTotal = originalAmount + lateFee;

        return prismaClient.guest_parking_record.update({
            where: { id },
            data: {
                checked_out: true,
                total_amount: finalTotal,
                actual_checkout_datetime: actualCheckout,
                checked_out_spot_no: record.parking_spot?.spot_number || null,
            },
        });
    }, { errorMessage: ERROR_MESSAGES.CHECKOUT_RESERVATION_MUTATION }),

    updateSystemSettings: adminOnly(async (_: unknown, args: any, ctx: GraphQLContext) => {
        const { price_per_day, price_per_hour } = args;

        const updateData: any = {};
        if (price_per_day !== undefined) updateData.price_per_day = price_per_day;
        if (price_per_hour !== undefined) updateData.price_per_hour = price_per_hour;

        const updatedSettings = await prismaClient.system_settings.upsert({
            where: { tenant_id: ctx.tenant!.id },
            update: updateData,
            create: {
                tenant_id: ctx.tenant!.id,
                price_per_day: price_per_day ?? DEFAULT_PRICING_PER_DAY,
                total_spots: DEFAULT_PARKING_SPOTS,
            },
        });

        const actualSpotCount = await prismaClient.parking_spot.count({
            where: { tenant_id: ctx.tenant!.id }
        });

        return {
            ...updatedSettings,
            total_spots: actualSpotCount,
        };
    }, ERROR_MESSAGES.UPDATE_SYSTEM_SETTINGS_MUTATION),

    createUser: adminOnly(async (_: unknown, { username, password, name, role }: { username: string; password: string; name?: string; role: string }, ctx: GraphQLContext) => {
        username = username.trim();
        password = password.trim();

        if (!password || password.length < 6) {
            throw new BadRequestError("Password must be at least 6 characters long");
        }

        if (role === RolesEnum.SUPER_ADMIN && ctx.user!.role !== RolesEnum.SUPER_ADMIN) {
            throw new BadRequestError("Only SUPER_ADMIN can create SUPER_ADMIN users");
        }

        const existingUser = await prismaClient.user.findUnique({
            where: { username },
        });

        if (existingUser) {
            throw new ConflictError("Username already exists");
        }

        const passwordHash = await bcryptjs.hash(password, 10);

        const user = await prismaClient.user.create({
            data: {
                username,
                password_hash: passwordHash,
                name,
                role: role as RolesEnum,
                tenant_id: ctx.tenant!.id,
                is_active: true,
            },
            include: { tenant: true },
        });

        return user;
    }, "You must be an admin to create users"),

    updateUserRole: adminOnly(async (_: unknown, { userId, role }: { userId: string; role: string }, ctx: GraphQLContext) => {
        const user = await prismaClient.user.findFirst({
            where: {
                id: userId,
                tenant_id: ctx.tenant!.id
            },
        });

        if (!user) {
            throw new NotFoundError("User not found");
        }

        if ((user.role === RolesEnum.SUPER_ADMIN || role === RolesEnum.SUPER_ADMIN) && ctx.user!.role !== RolesEnum.SUPER_ADMIN) {
            throw new BadRequestError("Only SUPER_ADMIN can modify SUPER_ADMIN users");
        }

        const updatedUser = await prismaClient.user.update({
            where: { id: userId },
            data: {
                role: role as RolesEnum,
                updated_at: new Date(),
            },
            include: { tenant: true },
        });

        return updatedUser;
    }, "You must be an admin to update user roles"),

    updateUserStatus: adminOnly(async (_: unknown, { userId, isActive }: { userId: string; isActive: boolean }, ctx: GraphQLContext) => {
        const user = await prismaClient.user.findFirst({
            where: {
                id: userId,
                tenant_id: ctx.tenant!.id
            },
        });

        if (!user) {
            throw new NotFoundError("User not found");
        }

        if (user.role === RolesEnum.SUPER_ADMIN && ctx.user!.role !== RolesEnum.SUPER_ADMIN) {
            throw new BadRequestError("Only SUPER_ADMIN can modify SUPER_ADMIN users");
        }

        const updatedUser = await prismaClient.user.update({
            where: { id: userId },
            data: {
                is_active: isActive,
                updated_at: new Date(),
            },
            include: { tenant: true },
        });

        return updatedUser;
    }, "You must be an admin to update user status"),

    updateUser: adminOnly(async (_: unknown, { userId, username, name, role }: { userId: string; username?: string; name?: string; role?: string }, ctx: GraphQLContext) => {
        if (username) username = username.trim();
        const user = await prismaClient.user.findFirst({
            where: {
                id: userId,
                tenant_id: ctx.tenant!.id
            },
        });

        if (!user) {
            throw new NotFoundError("User not found");
        }

        if ((user.role === RolesEnum.SUPER_ADMIN || (role && role === RolesEnum.SUPER_ADMIN)) && ctx.user!.role !== RolesEnum.SUPER_ADMIN) {
            throw new BadRequestError("Only SUPER_ADMIN can modify SUPER_ADMIN users");
        }

        const updateData: any = {};
        if (name !== undefined) updateData.name = name;
        if (role !== undefined) updateData.role = role as RolesEnum;

        if (username && username !== user.username) {
            const existingUser = await prismaClient.user.findUnique({
                where: { username },
            });
            if (existingUser) {
                throw new ConflictError("Username already exists");
            }
            updateData.username = username;
        }

        updateData.updated_at = new Date();

        const updatedUser = await prismaClient.user.update({
            where: { id: userId },
            data: updateData,
            include: { tenant: true },
        });

        return updatedUser;
    }, "You must be an admin to update users"),

    deleteUser: adminOnly(async (_: unknown, { userId }: { userId: string }, ctx: GraphQLContext) => {
        const user = await prismaClient.user.findFirst({
            where: {
                id: userId,
                tenant_id: ctx.tenant!.id
            },
        });

        if (!user) {
            throw new NotFoundError("User not found");
        }

        if (user.role === RolesEnum.SUPER_ADMIN && ctx.user!.role !== RolesEnum.SUPER_ADMIN) {
            throw new BadRequestError("Only SUPER_ADMIN can delete SUPER_ADMIN users");
        }

        await prismaClient.user.delete({
            where: { id: userId },
        });

        return true;
    }, "You must be an admin to delete users"),

    createLayout: adminOnly(async (_: unknown, args: CreateLayoutArgs, ctx: GraphQLContext) => {
        const { tenant_id, name, layout_type, config } = args;

        // Validate layout configuration
        const validation = validateLayoutConfig(config);
        if (!validation.valid) {
            throw new BadRequestError(`Invalid layout configuration: ${validation.error}`);
        }

        // Calculate total spots from config
        const totalSpots = calculateTotalSpots(config);

        // Check if this is the first layout for the tenant
        const existingLayouts = await prismaClient.parking_layout.findMany({
            where: { tenant_id },
        });

        const isFirstLayout = existingLayouts.length === 0;

        // Create the layout
        const layout = await prismaClient.parking_layout.create({
            data: {
                name,
                layout_type,
                config,
                total_spots: totalSpots,
                tenant_id,
                is_active: isFirstLayout, // First layout is automatically active, others are inactive
            },
        });

        // Only sync parking spots if this is the active layout
        if (isFirstLayout) {
            await syncParkingSpotsWithLayout(prismaClient, layout.id, tenant_id, config);
        }

        return layout;
    }, "You must be an admin to create layouts"),

    updateLayout: adminOnly(async (_: unknown, args: UpdateLayoutArgs, ctx: GraphQLContext) => {
        const { id, name, config } = args;

        // Find existing layout
        const existingLayout = await prismaClient.parking_layout.findUnique({
            where: { id },
        });

        if (!existingLayout) {
            throw new NotFoundError("Layout not found");
        }

        const updateData: any = {};
        if (name !== undefined) updateData.name = name;

        if (config !== undefined) {
            // Validate new configuration
            const validation = validateLayoutConfig(config);
            if (!validation.valid) {
                throw new BadRequestError(`Invalid layout configuration: ${validation.error}`);
            }

            updateData.config = config;
            updateData.total_spots = calculateTotalSpots(config);
        }

        // Run the layout update and spot synchronization atomically. Sync also
        // blocks the change (UnsafeSpotRemovalError) if it would delete spots
        // that still have active or upcoming reservations, so nothing is
        // partially applied.
        const updatedLayout = await prismaClient.$transaction(async (tx: any) => {
            const layout = await tx.parking_layout.update({
                where: { id },
                data: updateData,
            });

            // Physical spots only exist for the active layout (spot numbers are
            // unique per tenant, not per layout). Syncing an inactive layout
            // would collide with the active layout's spots — its spots are
            // (re)created when it is activated. Matches createLayout.
            if (config !== undefined && existingLayout.is_active) {
                await syncParkingSpotsWithLayout(
                    tx,
                    layout.id,
                    layout.tenant_id,
                    config
                );
            }

            return layout;
        });

        return updatedLayout;
    }, "You must be an admin to update layouts"),

    setActiveLayout: adminOnly(async (_: unknown, args: SetActiveLayoutArgs, ctx: GraphQLContext) => {
        const { id } = args;

        // Find the layout to activate
        const layout = await prismaClient.parking_layout.findUnique({
            where: { id },
        });

        if (!layout) {
            throw new NotFoundError("Layout not found");
        }

        // Check for active reservations before switching layouts
        const activeReservations = await prismaClient.guest_parking_record.count({
            where: {
                tenant_id: layout.tenant_id,
                checked_out: false,
            },
        });

        if (activeReservations > 0) {
            throw new BadRequestError(
                `Cannot switch layouts with ${activeReservations} active reservation(s). Please check out all guests first.`
            );
        }

        // Get the currently active layout
        const currentActiveLayout = await prismaClient.parking_layout.findFirst({
            where: {
                tenant_id: layout.tenant_id,
                is_active: true,
            },
        });

        // Delete parking spots from the old active layout
        if (currentActiveLayout) {
            await prismaClient.parking_spot.deleteMany({
                where: { layout_id: currentActiveLayout.id },
            });

            // Deactivate the old layout
            await prismaClient.parking_layout.update({
                where: { id: currentActiveLayout.id },
                data: { is_active: false },
            });
        }

        // Activate the new layout
        const activatedLayout = await prismaClient.parking_layout.update({
            where: { id },
            data: { is_active: true },
        });

        // Create parking spots for the new active layout
        await syncParkingSpotsWithLayout(
            prismaClient,
            activatedLayout.id,
            activatedLayout.tenant_id,
            activatedLayout.config as any
        );

        return activatedLayout;
    }, "You must be an admin to activate layouts"),

    deleteLayout: adminOnly(async (_: unknown, args: DeleteLayoutArgs, ctx: GraphQLContext) => {
        const { id } = args;

        // Find the layout
        const layout = await prismaClient.parking_layout.findUnique({
            where: { id },
        });

        if (!layout) {
            throw new NotFoundError("Layout not found");
        }

        // Prevent deletion of active layout
        if (layout.is_active) {
            throw new BadRequestError(
                "Cannot delete the active layout. Please activate a different layout first."
            );
        }

        // Delete the layout (parking spots will be cascade deleted)
        await prismaClient.parking_layout.delete({
            where: { id },
        });

        return true;
    }, "You must be an admin to delete layouts"),
};
