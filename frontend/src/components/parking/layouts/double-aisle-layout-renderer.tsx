import { useMemo } from "react";
import { ParkingSpot as ParkingSpotModel } from "@/types/parking";
import {
    DoubleAisleLayoutConfig,
    DoubleAisleZone,
    SpotCapability,
} from "@/types/layout";
import { Compass } from "../Compass";
import { toSpotData, indexSpotsByNumber, SpotData } from "./spot-mapping";
import { ParkingZone } from "./parking-zone";
import { DriveAisle } from "./drive-aisle";
import { ParkingGate } from "./parking-gate";
import { SpotCapabilityLegend } from "./spot-capability-legend";

interface DoubleAisleLayoutRendererProps {
    spots: ParkingSpotModel[];
    onSpotClick: (spot: ParkingSpotModel) => void;
    config: DoubleAisleLayoutConfig;
}

type MapRow =
    | { kind: "aisle"; row: number; aisleId: string }
    | { kind: "cross"; row: number; index: number };

/**
 * Renders a Smart Double-Aisle layout as a map: gates top/bottom, and for each
 * driving aisle a [left zones | aisle | right zones] band, with cross driveways
 * interleaved by row. Structure is derived from the config — any number of
 * zones/aisles is supported, and zone names/ranges are never hard-coded.
 */
export const DoubleAisleLayoutRenderer = ({
    spots,
    onSpotClick,
    config,
}: DoubleAisleLayoutRendererProps) => {
    const spotDataByNumber = useMemo(() => {
        const map = new Map<number, SpotData>();
        for (const d of toSpotData(spots)) map.set(d.id, d);
        return map;
    }, [spots]);
    const spotsByNumber = useMemo(() => indexSpotsByNumber(spots), [spots]);

    const features = config.features ?? {};
    const showCapabilities = features.showSpotCapabilities !== false;
    const showArrows = features.showTrafficArrows !== false;
    const showSummary = features.showZoneSummary !== false;

    const presentCapabilities = useMemo(
        () => collectCapabilities(config.zones),
        [config.zones]
    );

    const northGates = config.gates.filter((g) => g.position.edge === "north");
    const southGates = config.gates.filter((g) => g.position.edge === "south");
    const otherGates = config.gates.filter(
        (g) => g.position.edge !== "north" && g.position.edge !== "south"
    );

    // Interleave aisle bands and cross driveways by their configured row.
    const rows: MapRow[] = useMemo(() => {
        const aisleRows: MapRow[] = config.aisles.map((a) => ({
            kind: "aisle",
            row: a.position?.row ?? 0,
            aisleId: a.id,
        }));
        const crossRows: MapRow[] = (config.crossAisles ?? []).map((c, index) => ({
            kind: "cross",
            row: c.position?.row ?? 0,
            index,
        }));
        return [...aisleRows, ...crossRows].sort((a, b) => a.row - b.row);
    }, [config.aisles, config.crossAisles]);

    const zonesForAisle = (aisleId: string, side: "left" | "right"): DoubleAisleZone[] =>
        config.zones
            .filter((z) => z.aisleId === aisleId && z.side === side)
            .sort((a, b) => (a.position?.row ?? 0) - (b.position?.row ?? 0));

    return (
        <div className="relative w-full">
            {features.compass && (
                <div className="absolute top-2 right-2 z-10">
                    <Compass />
                </div>
            )}

            <div className="mx-auto max-w-5xl overflow-x-auto">
                <div className="flex flex-col gap-4 min-w-[320px] p-2">
                    {/* Entry gates */}
                    {northGates.length > 0 && (
                        <div className="flex flex-wrap justify-center gap-3">
                            {northGates.map((gate) => (
                                <ParkingGate key={gate.id} gate={gate} />
                            ))}
                        </div>
                    )}

                    {rows.map((row) => {
                        if (row.kind === "cross") {
                            const cross = config.crossAisles?.[row.index];
                            if (!cross) return null;
                            return (
                                <DriveAisle
                                    key={`cross-${cross.id}`}
                                    label={cross.label ?? "CROSS DRIVEWAY"}
                                    direction={cross.direction}
                                    showArrows={showArrows}
                                />
                            );
                        }

                        const aisle = config.aisles.find((a) => a.id === row.aisleId);
                        if (!aisle) return null;
                        const leftZones = zonesForAisle(aisle.id, "left");
                        const rightZones = zonesForAisle(aisle.id, "right");

                        return (
                            <div
                                key={`aisle-band-${aisle.id}`}
                                className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-stretch"
                            >
                                <div className="flex flex-col gap-3">
                                    {leftZones.map((zone) => (
                                        <ParkingZone
                                            key={zone.id}
                                            zone={zone}
                                            spotDataByNumber={spotDataByNumber}
                                            spotsByNumber={spotsByNumber}
                                            onSpotClick={onSpotClick}
                                            showSummary={showSummary}
                                            showCapabilities={showCapabilities}
                                        />
                                    ))}
                                </div>

                                <div className="flex items-center justify-center">
                                    <DriveAisle
                                        label={aisle.label}
                                        direction={aisle.direction}
                                        showArrows={showArrows}
                                    />
                                </div>

                                <div className="flex flex-col gap-3">
                                    {rightZones.map((zone) => (
                                        <ParkingZone
                                            key={zone.id}
                                            zone={zone}
                                            spotDataByNumber={spotDataByNumber}
                                            spotsByNumber={spotsByNumber}
                                            onSpotClick={onSpotClick}
                                            showSummary={showSummary}
                                            showCapabilities={showCapabilities}
                                        />
                                    ))}
                                </div>
                            </div>
                        );
                    })}

                    {/* Exit + other gates */}
                    {(southGates.length > 0 || otherGates.length > 0) && (
                        <div className="flex flex-wrap justify-center gap-3">
                            {[...southGates, ...otherGates].map((gate) => (
                                <ParkingGate key={gate.id} gate={gate} />
                            ))}
                        </div>
                    )}

                    {showCapabilities && presentCapabilities.length > 0 && (
                        <div className="border-t border-border pt-3">
                            <SpotCapabilityLegend capabilities={presentCapabilities} />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

function collectCapabilities(zones: DoubleAisleZone[]): SpotCapability[] {
    const seen = new Set<SpotCapability>();
    for (const zone of zones) {
        if (!zone.spotCapabilities) continue;
        for (const caps of Object.values(zone.spotCapabilities)) {
            for (const cap of caps) seen.add(cap);
        }
    }
    return Array.from(seen);
}
