import { ParkingSpot as ParkingSpotModel } from "@/types/parking";
import { LegacyLayoutConfig } from "@/types/layout";
import { toSpotData, indexSpotsByNumber } from "./spot-mapping";
import { WiredSpot } from "./wired-spot";

interface GridLayoutRendererProps {
    spots: ParkingSpotModel[];
    onSpotClick: (spot: ParkingSpotModel) => void;
    config: LegacyLayoutConfig;
}

/**
 * Grid layout: a simple responsive grid of every spot. Extracted verbatim from
 * the previous ParkingGrid grid branch so behaviour is unchanged.
 */
export const GridLayoutRenderer = ({
    spots,
    onSpotClick,
}: GridLayoutRendererProps) => {
    const parkingSpots = toSpotData(spots);
    const spotsByNumber = indexSpotsByNumber(spots);

    return (
        <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-3">
                {parkingSpots.map((spot) => (
                    <WiredSpot
                        key={spot.id}
                        data={spot}
                        spotsByNumber={spotsByNumber}
                        onSpotClick={onSpotClick}
                    />
                ))}
            </div>
        </div>
    );
};
