import { ParkingSpot as ParkingSpotModel } from "@/types/parking";
import { DoubleAisleZone } from "@/types/layout";
import { UI_SPOT_STATUS } from "@/utils/constants";
import {
    getZoneSummary,
    getSpotCapabilities,
    zoneSpotNumbers,
} from "@/lib/double-aisle";
import { SpotData } from "./spot-mapping";
import { WiredSpot } from "./wired-spot";

interface ParkingZoneProps {
    zone: DoubleAisleZone;
    spotDataByNumber: Map<number, SpotData>;
    spotsByNumber: Map<number, ParkingSpotModel>;
    onSpotClick: (spot: ParkingSpotModel) => void;
    showSummary?: boolean;
    showCapabilities?: boolean;
}

/**
 * A parking zone: its label, an optional status summary derived from loaded
 * spot data (no extra API calls), and its spots. Spots not present in the data
 * still render as out-of-service so every configured spot appears exactly once.
 */
export const ParkingZone = ({
    zone,
    spotDataByNumber,
    spotsByNumber,
    onSpotClick,
    showSummary = true,
    showCapabilities = true,
}: ParkingZoneProps) => {
    const numbers = zoneSpotNumbers(zone);
    const summary = getZoneSummary(zone, spotsByNumber);

    return (
        <section
            className="flex flex-col gap-2 rounded-2xl border border-border bg-card/40 p-3"
            aria-label={`${zone.label}, ${zone.side} side`}
            data-testid={`zone-${zone.id}`}
        >
            <header className="flex flex-col gap-0.5">
                <h3 className="text-sm font-bold tracking-wide">{zone.label}</h3>
                {showSummary && (
                    <p className="text-[11px] text-muted-foreground" data-testid={`zone-summary-${zone.id}`}>
                        {summary.available} available · {summary.occupied} occupied ·{" "}
                        {summary.reserved} reserved · {summary.unavailable} unavailable
                    </p>
                )}
            </header>

            <div
                className={`grid gap-2 ${
                    zone.orientation === "vertical" ? "grid-cols-2" : "grid-cols-4"
                }`}
            >
                {numbers.map((num) => {
                    const data: SpotData = spotDataByNumber.get(num) ?? {
                        id: num,
                        status: UI_SPOT_STATUS.DISABLED,
                    };
                    const offset = num - zone.startNumber + 1;
                    const displayCode = `${zone.displayPrefix}-${String(offset).padStart(2, "0")}`;
                    return (
                        <WiredSpot
                            key={num}
                            data={data}
                            spotsByNumber={spotsByNumber}
                            onSpotClick={onSpotClick}
                            displayCode={displayCode}
                            capabilities={showCapabilities ? getSpotCapabilities(num, zone) : undefined}
                            contextLabel={`${zone.label}, ${zone.side} side`}
                        />
                    );
                })}
            </div>
        </section>
    );
};
