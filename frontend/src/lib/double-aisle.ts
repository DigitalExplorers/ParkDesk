import {
    AisleDirection,
    DoubleAisleLayoutConfig,
    DoubleAisleZone,
    LayoutPreset,
    LayoutType,
    ParkingLayoutConfig,
    SpotCapability,
} from "@/types/layout";
import { ParkingSpot } from "@/types/parking";
import { PARKING_SPOT_STATUS } from "@/utils/constants";

/** True when a config is the v2 Double-Aisle shape. */
export function isDoubleAisleConfig(
    config: unknown
): config is DoubleAisleLayoutConfig {
    return (
        typeof config === "object" &&
        config !== null &&
        (config as { schemaVersion?: unknown }).schemaVersion === 2 &&
        Array.isArray((config as { zones?: unknown }).zones)
    );
}

/**
 * Structural sanity check used by the renderer to decide between rendering the
 * Double-Aisle map and showing a controlled fallback. Deliberately lightweight
 * — the backend remains the authoritative validator.
 */
export function isRenderableDoubleAisle(
    config: unknown
): config is DoubleAisleLayoutConfig {
    if (!isDoubleAisleConfig(config)) return false;
    return (
        config.zones.length > 0 &&
        Array.isArray(config.aisles) &&
        Array.isArray(config.gates)
    );
}

/** Finds the zone that owns a given absolute spot number, if any. */
export function findZoneForSpot(
    spotNumber: number,
    config: DoubleAisleLayoutConfig
): DoubleAisleZone | undefined {
    return config.zones.find(
        (z) =>
            spotNumber >= z.startNumber &&
            spotNumber <= z.startNumber + z.spots - 1
    );
}

/**
 * Derives a display code such as "A-01". Falls back to the plain number for
 * legacy layouts or spot numbers no zone claims — the numeric identity is what
 * the database and reservations use.
 */
export function getSpotDisplayCode(
    spotNumber: number,
    config: ParkingLayoutConfig
): string {
    if (!isDoubleAisleConfig(config)) return String(spotNumber);
    const zone = findZoneForSpot(spotNumber, config);
    if (!zone) return String(spotNumber);
    const offset = spotNumber - zone.startNumber + 1;
    return `${zone.displayPrefix}-${String(offset).padStart(2, "0")}`;
}

/** Absolute spot numbers a zone contains, in order. */
export function zoneSpotNumbers(zone: DoubleAisleZone): number[] {
    return Array.from({ length: zone.spots }, (_, i) => zone.startNumber + i);
}

/** Capabilities configured for a spot number within its zone. */
export function getSpotCapabilities(
    spotNumber: number,
    zone: DoubleAisleZone
): SpotCapability[] {
    return zone.spotCapabilities?.[spotNumber] ?? [];
}

export interface ZoneSummary {
    available: number;
    occupied: number;
    reserved: number;
    unavailable: number;
    total: number;
}

/**
 * Summarizes spot statuses for a zone from already-loaded spot data — no extra
 * API calls. Uses the project's status constants.
 */
export function getZoneSummary(
    zone: DoubleAisleZone,
    spotsByNumber: Map<number, ParkingSpot>
): ZoneSummary {
    const summary: ZoneSummary = {
        available: 0,
        occupied: 0,
        reserved: 0,
        unavailable: 0,
        total: zone.spots,
    };
    for (const num of zoneSpotNumbers(zone)) {
        const spot = spotsByNumber.get(num);
        switch (spot?.status) {
            case PARKING_SPOT_STATUS.AVAILABLE:
                summary.available += 1;
                break;
            case PARKING_SPOT_STATUS.OCCUPIED:
                summary.occupied += 1;
                break;
            case PARKING_SPOT_STATUS.RESERVED:
                summary.reserved += 1;
                break;
            case PARKING_SPOT_STATUS.OUT_OF_SERVICE:
                summary.unavailable += 1;
                break;
            default:
                // Missing spot data — count as unavailable rather than dropping it.
                summary.unavailable += 1;
        }
    }
    return summary;
}

const DIRECTION_TEXT: Record<AisleDirection, string> = {
    ONE_WAY_NORTH: "One-way traffic heading north",
    ONE_WAY_SOUTH: "One-way traffic heading south",
    ONE_WAY_EAST: "One-way traffic heading east",
    ONE_WAY_WEST: "One-way traffic heading west",
    TWO_WAY_VERTICAL: "Two-way traffic, vertical",
    TWO_WAY_HORIZONTAL: "Two-way traffic, horizontal",
};

/** Human-readable, accessible description of an aisle's traffic direction. */
export function getDirectionText(direction: AisleDirection): string {
    return DIRECTION_TEXT[direction] ?? "Traffic direction";
}

export const CAPABILITY_LABELS: Record<SpotCapability, string> = {
    ACCESSIBLE: "Accessible",
    EV_CHARGING: "EV charging",
    PREMIUM: "Premium",
    VISITOR: "Visitor",
    STAFF: "Staff",
    RECOVERY_BUFFER: "Recovery buffer",
};

/** Short badge text for a capability (kept compact for spot overlays). */
export const CAPABILITY_SHORT: Record<SpotCapability, string> = {
    ACCESSIBLE: "♿",
    EV_CHARGING: "EV",
    PREMIUM: "★",
    VISITOR: "V",
    STAFF: "S",
    RECOVERY_BUFFER: "RB",
};

/**
 * Frontend Double-Aisle preset config. Mirrors the backend-authoritative
 * preset (backend/src/utils/layout/presets.ts) and is used ONLY as the offline
 * fallback when the layoutPresets query is unavailable, so an admin can still
 * create the layout. Kept in one place here to limit drift.
 */
export function buildDoubleAislePresetConfig(): DoubleAisleLayoutConfig {
    const zone = (
        id: string,
        prefix: string,
        aisleId: string,
        side: "left" | "right",
        startNumber: number,
        column: number,
        row: number,
        description: string,
        spotCapabilities?: Record<number, SpotCapability[]>
    ): DoubleAisleZone => ({
        id,
        name: `zone${prefix}`,
        label: `ZONE ${prefix}`,
        description,
        aisleId,
        side,
        spots: 8,
        startNumber,
        displayPrefix: prefix,
        orientation: "vertical",
        position: { row, column },
        spotCapabilities,
    });

    return {
        schemaVersion: 2,
        layoutType: "DOUBLE_AISLE",
        zones: [
            zone("zone-a", "A", "aisle-1", "left", 1, 1, 1, "Accessible parking near the main entry", { 1: ["ACCESSIBLE"], 2: ["ACCESSIBLE"] }),
            zone("zone-b", "B", "aisle-1", "right", 9, 3, 1, "General and EV parking", { 15: ["EV_CHARGING"], 16: ["EV_CHARGING"] }),
            zone("zone-c", "C", "aisle-2", "left", 17, 1, 3, "General parking"),
            zone("zone-d", "D", "aisle-2", "right", 25, 3, 3, "General and recovery-buffer parking", { 31: ["RECOVERY_BUFFER"], 32: ["RECOVERY_BUFFER"] }),
        ],
        aisles: [
            { id: "aisle-1", label: "AISLE 1", direction: "ONE_WAY_SOUTH", position: { row: 1, column: 2 }, connectedZoneIds: ["zone-a", "zone-b"] },
            { id: "aisle-2", label: "AISLE 2", direction: "ONE_WAY_SOUTH", position: { row: 3, column: 2 }, connectedZoneIds: ["zone-c", "zone-d"] },
        ],
        crossAisles: [
            { id: "cross-aisle-1", label: "CROSS DRIVEWAY", direction: "TWO_WAY_HORIZONTAL", position: { row: 2, column: 1, columnSpan: 3 } },
        ],
        gates: [
            { id: "main-entry", label: "MAIN ENTRY", type: "ENTRY", connectedAisleId: "aisle-1", position: { edge: "north", alignment: "center" } },
            { id: "main-exit", label: "MAIN EXIT", type: "EXIT", connectedAisleId: "aisle-2", position: { edge: "south", alignment: "center" } },
        ],
        features: { compass: true, showZoneSummary: true, showTrafficArrows: true, showSpotCapabilities: true },
    };
}

/** Offline fallback Double-Aisle preset (backend copy is authoritative). */
export const DOUBLE_AISLE_PRESET: LayoutPreset = {
    name: "Smart Double-Aisle Layout",
    layout_type: LayoutType.DOUBLE_AISLE,
    config: buildDoubleAislePresetConfig(),
};

/**
 * Total configured spots for any layout config — sums zone spots for
 * Double-Aisle, section spots for legacy. Never trusts a stored total.
 */
export function getConfigTotalSpots(config: ParkingLayoutConfig): number {
    if (isDoubleAisleConfig(config)) {
        return config.zones.reduce((t, z) => t + z.spots, 0);
    }
    const legacy = config as { sections?: Array<{ spots: number }> };
    return (legacy.sections ?? []).reduce((t, s) => t + s.spots, 0);
}

export interface DoubleAisleSummary {
    zoneCount: number;
    aisleCount: number;
    entryCount: number;
    exitCount: number;
    capabilities: Array<{ capability: SpotCapability; count: number }>;
}

/** Preview-oriented summary of a Double-Aisle config for the builder. */
export function getDoubleAisleSummary(
    config: DoubleAisleLayoutConfig
): DoubleAisleSummary {
    const counts = new Map<SpotCapability, number>();
    for (const zone of config.zones) {
        if (!zone.spotCapabilities) continue;
        for (const caps of Object.values(zone.spotCapabilities)) {
            for (const cap of caps) counts.set(cap, (counts.get(cap) ?? 0) + 1);
        }
    }
    const isEntry = (t: string) => t === "ENTRY" || t === "ENTRY_EXIT" || t === "SERVICE_ENTRY";
    const isExit = (t: string) => t === "EXIT" || t === "ENTRY_EXIT" || t === "SERVICE_EXIT" || t === "EMERGENCY_EXIT";

    return {
        zoneCount: config.zones.length,
        aisleCount: config.aisles.length,
        entryCount: config.gates.filter((g) => isEntry(g.type)).length,
        exitCount: config.gates.filter((g) => isExit(g.type)).length,
        capabilities: Array.from(counts.entries()).map(([capability, count]) => ({
            capability,
            count,
        })),
    };
}
