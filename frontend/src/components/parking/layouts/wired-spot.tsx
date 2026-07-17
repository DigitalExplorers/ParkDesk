import { ParkingSpot } from "../parking-spot";
import { ParkingSpot as ParkingSpotModel } from "@/types/parking";
import { SpotCapability } from "@/types/layout";
import { SpotData } from "./spot-mapping";

interface WiredSpotProps {
    data: SpotData;
    spotsByNumber: Map<number, ParkingSpotModel>;
    onSpotClick: (spot: ParkingSpotModel) => void;
    displayCode?: string;
    capabilities?: SpotCapability[];
    contextLabel?: string;
}

/**
 * Renders a single ParkingSpot and wires its click/keyboard activation back to
 * the original spot model, preserving the existing reservation-click workflow.
 */
export const WiredSpot = ({
    data,
    spotsByNumber,
    onSpotClick,
    displayCode,
    capabilities,
    contextLabel,
}: WiredSpotProps) => (
    <ParkingSpot
        {...data}
        displayCode={displayCode}
        capabilities={capabilities}
        contextLabel={contextLabel}
        onClick={() => {
            const original = spotsByNumber.get(data.id);
            if (original) onSpotClick(original);
        }}
    />
);
