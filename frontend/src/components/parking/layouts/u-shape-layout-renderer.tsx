import { LogIn, TreePine, Car } from "lucide-react";
import { ParkingSpot as ParkingSpotModel } from "@/types/parking";
import { LegacyLayoutConfig } from "@/types/layout";
import { DirectionLabel } from "../direction-label";
import { Compass } from "../Compass";
import { HotelBuilding } from "../hotel-building";
import { toSpotData, indexSpotsByNumber, SpotData } from "./spot-mapping";
import { WiredSpot } from "./wired-spot";

interface UShapeLayoutRendererProps {
    spots: ParkingSpotModel[];
    onSpotClick: (spot: ParkingSpotModel) => void;
    config: LegacyLayoutConfig;
}

/**
 * U-Shape layout. Extracted verbatim from the previous ParkingGrid U-Shape
 * branch (map-like north row / west–building–east middle / south row) so the
 * existing visual behaviour is preserved.
 */
export const UShapeLayoutRenderer = ({
    spots,
    onSpotClick,
    config,
}: UShapeLayoutRendererProps) => {
    const parkingSpots = toSpotData(spots);
    const spotsByNumber = indexSpotsByNumber(spots);

    const sectionSpots = (name: "north" | "east" | "south" | "west"): SpotData[] => {
        const aliases: Record<string, string[]> = {
            north: ["north", "row1"],
            east: ["east"],
            south: ["south", "row3"],
            west: ["west"],
        };
        const section = config.sections.find((s) => aliases[name].includes(s.name));
        if (!section) return [];
        return parkingSpots.filter(
            (s) => s.id >= section.startNumber && s.id < section.startNumber + section.spots
        );
    };

    const northSpots = sectionSpots("north");
    const eastSpots = sectionSpots("east");
    const southSpots = sectionSpots("south");
    const westSpots = sectionSpots("west");

    return (
        <div>
            <div className="relative max-w-5xl mx-auto">
                <div className="absolute inset-0 grid-pattern opacity-30 rounded-3xl" />

                <div className="relative bg-card/50 rounded-3xl border border-border p-8">
                    <div className="absolute top-8 right-8">
                        <Compass />
                    </div>

                    {/* North Direction & Main Gate */}
                    <div className="flex flex-col items-center gap-4 mb-6">
                        <DirectionLabel direction="north" label="MAIN ENTRANCE" />
                        <div className="flex items-center gap-2 bg-primary/20 px-4 py-2 rounded-full border border-primary/30">
                            <LogIn className="w-5 h-5 text-primary" />
                            <span className="text-sm font-medium text-primary">Main Gate</span>
                        </div>

                        <div className="w-40 h-8 bg-road rounded flex items-center justify-center gap-2">
                            <Car className="w-4 h-4 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground font-mono">DRIVEWAY</span>
                        </div>
                    </div>

                    {/* North Parking Row */}
                    <div className="flex justify-center gap-2 mb-6">
                        {northSpots.map((spot) => (
                            <WiredSpot
                                key={spot.id}
                                data={spot}
                                spotsByNumber={spotsByNumber}
                                onSpotClick={onSpotClick}
                            />
                        ))}
                    </div>

                    {/* Middle Section - West, Hotel, East */}
                    <div className="flex items-center justify-between gap-6 my-8">
                        <div className="flex flex-col items-center gap-4">
                            <DirectionLabel direction="west" label="WEST WING" className="mb-2" />
                            <div className="flex flex-col gap-2">
                                {westSpots.map((spot) => (
                                    <WiredSpot
                                        key={spot.id}
                                        data={spot}
                                        spotsByNumber={spotsByNumber}
                                        onSpotClick={onSpotClick}
                                    />
                                ))}
                            </div>
                            <div className="flex items-center gap-1 mt-2 text-grass">
                                <TreePine className="w-4 h-4" />
                                <span className="text-xs font-mono">Garden</span>
                            </div>
                        </div>

                        <div className="flex-1 flex justify-center">
                            <HotelBuilding />
                        </div>

                        <div className="flex flex-col items-center gap-4">
                            <DirectionLabel direction="east" label="EAST WING" className="mb-2" />
                            <div className="flex flex-col gap-2">
                                {eastSpots.map((spot) => (
                                    <WiredSpot
                                        key={spot.id}
                                        data={spot}
                                        spotsByNumber={spotsByNumber}
                                        onSpotClick={onSpotClick}
                                    />
                                ))}
                            </div>
                            <div className="flex items-center gap-1 mt-2 text-grass">
                                <TreePine className="w-4 h-4" />
                                <span className="text-xs font-mono">Park Area</span>
                            </div>
                        </div>
                    </div>

                    {/* South Parking Row */}
                    <div className="flex justify-center gap-2 mt-6">
                        {southSpots.map((spot) => (
                            <WiredSpot
                                key={spot.id}
                                data={spot}
                                spotsByNumber={spotsByNumber}
                                onSpotClick={onSpotClick}
                            />
                        ))}
                    </div>

                    {/* South Direction & Back Gate */}
                    <div className="flex flex-col items-center gap-4 mt-6">
                        <div className="w-32 h-6 bg-road rounded flex items-center justify-center">
                            <span className="text-xs text-muted-foreground font-mono">SERVICE ROAD</span>
                        </div>
                        <div className="flex items-center gap-2 bg-secondary px-4 py-2 rounded-full border border-border">
                            <LogIn className="w-4 h-4 text-muted-foreground rotate-180" />
                            <span className="text-sm text-muted-foreground">Service Exit</span>
                        </div>
                        <DirectionLabel direction="south" label="BACK SIDE" />
                    </div>
                </div>
            </div>
        </div>
    );
};
