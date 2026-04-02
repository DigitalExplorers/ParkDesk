import { ParkingSpot, SpotStatus } from "./parking-spot";
import { DirectionLabel } from "./direction-label";
import { Compass } from "./Compass";
import { HotelBuilding } from "./hotel-building";
import { LogIn, TreePine, Car, LayoutGrid } from "lucide-react";
import { BackendSpotStatus, PARKING_SPOT_STATUS, UI_SPOT_STATUS } from "@/utils/constants";
import { ParkingLayoutEngine } from "@/lib/layout-engine";
import { LayoutConfig } from "@/types/layout";
import { ParkingSpot as ParkingSpotModel } from "@/types/parking";

interface SpotData {
    id: number;
    status: SpotStatus;
    licensePlate?: string;
    guestName?: string;
    startDatetime?: Date;
    endDatetime?: Date;
}

interface ParkingGridProps {
    spots: ParkingSpotModel[];
    onSpotClick: (spot: ParkingSpotModel) => void;
    layoutConfig?: LayoutConfig;
}

export const ParkingGrid = ({ spots, onSpotClick, layoutConfig }: ParkingGridProps) => {
    const parkingSpots: SpotData[] = spots.map((spot) => {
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

    // Distribute spots based on layout config
    if (!layoutConfig || !layoutConfig.sections) {
        // No layout configured - show a message
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                    <LayoutGrid className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Layout Configured</h3>
                    <p className="text-muted-foreground">
                        Please contact your administrator to set up a parking layout.
                    </p>
                </div>
            </div>
        );
    }

    // Find sections by name and map spots
    const northSection = layoutConfig.sections.find(s => s.name === 'north' || s.name === 'row1');
    const eastSection = layoutConfig.sections.find(s => s.name === 'east');
    const southSection = layoutConfig.sections.find(s => s.name === 'south' || s.name === 'row3');
    const westSection = layoutConfig.sections.find(s => s.name === 'west');

    const northSpots = northSection 
        ? parkingSpots.filter(s => s.id >= northSection.startNumber && s.id < northSection.startNumber + northSection.spots)
        : [];
    const eastSpots = eastSection 
        ? parkingSpots.filter(s => s.id >= eastSection.startNumber && s.id < eastSection.startNumber + eastSection.spots)
        : [];
    const southSpots = southSection 
        ? parkingSpots.filter(s => s.id >= southSection.startNumber && s.id < southSection.startNumber + southSection.spots)
        : [];
    const westSpots = westSection 
        ? parkingSpots.filter(s => s.id >= westSection.startNumber && s.id < westSection.startNumber + westSection.spots)
        : [];

    // Check if this is a Grid layout - render simple grid view
    const isGridLayout = layoutConfig?.sections?.some(s => s.name.startsWith('row'));
    
    if (isGridLayout) {
        return (
            <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-3">
                    {parkingSpots.map((spot) => (
                        <ParkingSpot
                            key={spot.id}
                            {...spot}
                            onClick={() => {
                                const originalSpot = spots.find(
                                    (s) => s.spotNumber === spot.id
                                );
                                if (originalSpot) onSpotClick(originalSpot);
                            }}
                        />
                    ))}
                </div>
            </div>
        );
    }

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
                        <DirectionLabel
                            direction="north"
                            label="MAIN ENTRANCE"
                        />
                        <div className="flex items-center gap-2 bg-primary/20 px-4 py-2 rounded-full border border-primary/30">
                            <LogIn className="w-5 h-5 text-primary" />
                            <span className="text-sm font-medium text-primary">
                                Main Gate
                            </span>
                        </div>

                        {/* Road indication */}
                        <div className="w-40 h-8 bg-road rounded flex items-center justify-center gap-2">
                            <Car className="w-4 h-4 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground font-mono">
                                DRIVEWAY
                            </span>
                        </div>
                    </div>

                    {/* North Parking Row */}
                    <div className="flex justify-center gap-2 mb-6">
                        {northSpots.map((spot) => (
                            <ParkingSpot
                                key={spot.id}
                                {...spot}
                                onClick={() => {
                                    const originalSpot = spots.find(
                                        (s) => s.spotNumber === spot.id
                                    );
                                    if (originalSpot) onSpotClick(originalSpot);
                                }}
                            />
                        ))}
                    </div>

                    {/* Middle Section - West, Hotel, East */}
                    <div className="flex items-center justify-between gap-6 my-8">
                        {/* West Section */}
                        <div className="flex flex-col items-center gap-4">
                            <DirectionLabel
                                direction="west"
                                label="WEST WING"
                                className="mb-2"
                            />
                            <div className="flex flex-col gap-2">
                                {westSpots.map((spot) => (
                                    <ParkingSpot
                                        key={spot.id}
                                        {...spot}
                                        onClick={() => {
                                            const originalSpot = spots.find(
                                                (s) => s.spotNumber === spot.id
                                            );
                                            if (originalSpot)
                                                onSpotClick(originalSpot);
                                        }}
                                    />
                                ))}
                            </div>
                            <div className="flex items-center gap-1 mt-2 text-grass">
                                <TreePine className="w-4 h-4" />
                                <span className="text-xs font-mono">
                                    Garden
                                </span>
                            </div>
                        </div>

                        {/* Hotel Building - Center */}
                        <div className="flex-1 flex justify-center">
                            <HotelBuilding />
                        </div>

                        {/* East Section */}
                        <div className="flex flex-col items-center gap-4">
                            <DirectionLabel
                                direction="east"
                                label="EAST WING"
                                className="mb-2"
                            />
                            <div className="flex flex-col gap-2">
                                {eastSpots.map((spot) => (
                                    <ParkingSpot
                                        key={spot.id}
                                        {...spot}
                                        onClick={() => {
                                            const originalSpot = spots.find(
                                                (s) => s.spotNumber === spot.id
                                            );
                                            if (originalSpot)
                                                onSpotClick(originalSpot);
                                        }}
                                    />
                                ))}
                            </div>
                            <div className="flex items-center gap-1 mt-2 text-grass">
                                <TreePine className="w-4 h-4" />
                                <span className="text-xs font-mono">
                                    Park Area
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* South Parking Row */}
                    <div className="flex justify-center gap-2 mt-6">
                        {southSpots.map((spot) => (
                            <ParkingSpot
                                key={spot.id}
                                {...spot}
                                onClick={() => {
                                    const originalSpot = spots.find(
                                        (s) => s.spotNumber === spot.id
                                    );
                                    if (originalSpot) onSpotClick(originalSpot);
                                }}
                            />
                        ))}
                    </div>

                    {/* South Direction & Back Gate */}
                    <div className="flex flex-col items-center gap-4 mt-6">
                        <div className="w-32 h-6 bg-road rounded flex items-center justify-center">
                            <span className="text-xs text-muted-foreground font-mono">
                                SERVICE ROAD
                            </span>
                        </div>
                        <div className="flex items-center gap-2 bg-secondary px-4 py-2 rounded-full border border-border">
                            <LogIn className="w-4 h-4 text-muted-foreground rotate-180" />
                            <span className="text-sm text-muted-foreground">
                                Service Exit
                            </span>
                        </div>
                        <DirectionLabel direction="south" label="BACK SIDE" />
                    </div>
                </div>
            </div>
        </div>
    );
};
