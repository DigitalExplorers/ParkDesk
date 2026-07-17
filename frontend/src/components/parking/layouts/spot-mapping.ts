import { ParkingSpot as ParkingSpotModel } from "@/types/parking";
import { SpotStatus } from "../parking-spot";
import { PARKING_SPOT_STATUS, UI_SPOT_STATUS } from "@/utils/constants";

/** Flattened, display-ready view of a parking spot used by all renderers. */
export interface SpotData {
    id: number;
    status: SpotStatus;
    licensePlate?: string;
    guestName?: string;
    startDatetime?: Date;
    endDatetime?: Date;
}

/**
 * Maps API spot models into the flat SpotData the ParkingSpot component
 * consumes. Identical mapping shared by every renderer so behaviour stays
 * consistent between layout types.
 */
export function toSpotData(spots: ParkingSpotModel[]): SpotData[] {
    return spots.map((spot) => {
        const firstName = spot.reservation?.guestFirstName || "";
        const lastName = spot.reservation?.guestLastName || "";
        const fullName = `${firstName} ${lastName}`.trim();

        return {
            id: spot.spotNumber,
            status:
                spot.status === PARKING_SPOT_STATUS.OUT_OF_SERVICE
                    ? UI_SPOT_STATUS.DISABLED
                    : (spot.status as SpotStatus),
            licensePlate: spot.reservation?.licensePlate,
            guestName: fullName || undefined,
            startDatetime: spot.reservation?.startDatetime,
            endDatetime: spot.reservation?.endDatetime,
        };
    });
}

/** Index the original spot models by their numeric spot number. */
export function indexSpotsByNumber(
    spots: ParkingSpotModel[]
): Map<number, ParkingSpotModel> {
    return new Map(spots.map((s) => [s.spotNumber, s]));
}
