import { AffectedSpotReservation, UnsafeSpotRemovalError } from "../errors";
import { ParkingLayoutConfig } from "./types";
import { getExpectedSpotNumbers } from "./spot-ranges";

interface ExistingSpot {
    id: string;
    spot_number: number;
}

/**
 * Guards against silently deleting parking spots that still matter
 * operationally. A spot is unsafe to remove when a guest record references it
 * and is either not yet checked out (active session) or ends in the future
 * (upcoming reservation). Throws a structured UnsafeSpotRemovalError listing
 * every affected spot/reservation so nothing is deleted out from under a guest.
 */
export async function assertSafeToRemoveSpots(
    prisma: any,
    spots: ExistingSpot[],
    now: Date = new Date()
): Promise<void> {
    if (spots.length === 0) return;

    const spotIds = spots.map((s) => s.id);
    const blocking = await prisma.guest_parking_record.findMany({
        where: {
            spot_id: { in: spotIds },
            OR: [{ checked_out: false }, { end_datetime: { gte: now } }],
        },
        select: {
            id: true,
            spot_id: true,
            guest_first_name: true,
            guest_last_name: true,
        },
    });

    if (blocking.length === 0) return;

    const spotNumberById = new Map(spots.map((s) => [s.id, s.spot_number]));
    const affected: AffectedSpotReservation[] = blocking.map((r: any) => ({
        spot_id: r.spot_id,
        spot_number: spotNumberById.get(r.spot_id) ?? -1,
        reservation_id: r.id,
        guest_name: `${r.guest_first_name} ${r.guest_last_name}`.trim(),
    }));

    throw new UnsafeSpotRemovalError(affected);
}

/**
 * Synchronizes physical parking_spot rows with a layout configuration: creates
 * rows for every configured spot number and removes rows that no longer belong
 * to the layout. Removal is blocked when a spot has an active or upcoming
 * reservation (see assertSafeToRemoveSpots).
 *
 * `prisma` may be the base client or an interactive transaction client; callers
 * that need atomicity across the layout row and its spots should pass a `tx`.
 */
export async function syncParkingSpotsWithLayout(
    prisma: any,
    layoutId: string,
    tenantId: string,
    config: ParkingLayoutConfig,
    now: Date = new Date()
): Promise<void> {
    const expectedSpotNumbers = getExpectedSpotNumbers(config);

    const existingSpots: ExistingSpot[] = await prisma.parking_spot.findMany({
        where: { layout_id: layoutId },
        select: { id: true, spot_number: true },
    });

    const existingSpotNumbers = new Set(existingSpots.map((s) => s.spot_number));

    const spotsToDelete = existingSpots.filter(
        (s) => !expectedSpotNumbers.has(s.spot_number)
    );

    // Never delete spots with active/upcoming reservations.
    await assertSafeToRemoveSpots(prisma, spotsToDelete, now);

    if (spotsToDelete.length > 0) {
        await prisma.parking_spot.deleteMany({
            where: { id: { in: spotsToDelete.map((s) => s.id) } },
        });
    }

    const spotsToCreate = Array.from(expectedSpotNumbers)
        .filter((num) => !existingSpotNumbers.has(num))
        .map((num) => ({
            spot_number: num,
            tenant_id: tenantId,
            layout_id: layoutId,
        }));

    if (spotsToCreate.length > 0) {
        await prisma.parking_spot.createMany({ data: spotsToCreate });
    }
}
