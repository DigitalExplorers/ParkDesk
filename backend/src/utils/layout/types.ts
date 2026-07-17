import { LayoutTypeEnum } from "../../types/graphql";

/**
 * Layout configuration contracts.
 *
 * Two schema versions coexist:
 *  - v1 (legacy): GRID / U_SHAPE / CUSTOM, section-based. No `schemaVersion`
 *    field — absence of the field IS version 1.
 *  - v2: DOUBLE_AISLE, zone/aisle-based, tagged with `schemaVersion: 2`.
 *
 * The database stores this as an opaque JSON column; these types describe the
 * shape the application code relies on. Spot identity stays numeric — display
 * codes like "A-01" are derived from zone config, never stored.
 */

// ---------------------------------------------------------------------------
// v1 legacy (GRID / U_SHAPE / CUSTOM)
// ---------------------------------------------------------------------------

export interface LayoutSection {
    name: string;
    label: string;
    spots: number;
    orientation: "horizontal" | "vertical";
    startNumber: number;
}

export interface LayoutFeatures {
    centerBuilding?: boolean;
    buildingType?: "hotel" | "mall" | "office";
    gates?: string[];
    compass?: boolean;
}

export interface LegacyLayoutConfig {
    schemaVersion?: 1;
    sections: LayoutSection[];
    features: LayoutFeatures;
}

/**
 * Backwards-compatible alias. Existing callers import `LayoutConfig`; keep it
 * pointing at the legacy shape so nothing breaks.
 */
export type LayoutConfig = LegacyLayoutConfig;

// ---------------------------------------------------------------------------
// v2 Double-Aisle
// ---------------------------------------------------------------------------

export type SpotCapability =
    | "ACCESSIBLE"
    | "EV_CHARGING"
    | "PREMIUM"
    | "VISITOR"
    | "STAFF"
    | "RECOVERY_BUFFER";

export const SPOT_CAPABILITIES: readonly SpotCapability[] = [
    "ACCESSIBLE",
    "EV_CHARGING",
    "PREMIUM",
    "VISITOR",
    "STAFF",
    "RECOVERY_BUFFER",
];

export type AisleDirection =
    | "ONE_WAY_NORTH"
    | "ONE_WAY_SOUTH"
    | "ONE_WAY_EAST"
    | "ONE_WAY_WEST"
    | "TWO_WAY_VERTICAL"
    | "TWO_WAY_HORIZONTAL";

export const AISLE_DIRECTIONS: readonly AisleDirection[] = [
    "ONE_WAY_NORTH",
    "ONE_WAY_SOUTH",
    "ONE_WAY_EAST",
    "ONE_WAY_WEST",
    "TWO_WAY_VERTICAL",
    "TWO_WAY_HORIZONTAL",
];

export type GateType =
    | "ENTRY"
    | "EXIT"
    | "ENTRY_EXIT"
    | "SERVICE_ENTRY"
    | "SERVICE_EXIT"
    | "EMERGENCY_EXIT";

export interface GridPosition {
    row: number;
    column: number;
    columnSpan?: number;
    rowSpan?: number;
}

export interface DoubleAisleZone {
    id: string;
    name: string;
    label: string;
    description?: string;
    aisleId: string;
    side: "left" | "right";
    spots: number;
    startNumber: number;
    displayPrefix: string;
    orientation: "horizontal" | "vertical";
    position: GridPosition;
    /** Map of absolute spot number -> capabilities for spots in this zone. */
    spotCapabilities?: Record<number, SpotCapability[]>;
}

export interface DriveAisle {
    id: string;
    label: string;
    direction: AisleDirection;
    position: GridPosition;
    connectedZoneIds: string[];
}

export interface CrossAisle {
    id: string;
    label?: string;
    direction: "TWO_WAY_HORIZONTAL" | "TWO_WAY_VERTICAL";
    position: GridPosition;
}

export interface ParkingGate {
    id: string;
    label: string;
    type: GateType;
    connectedAisleId: string;
    position: {
        edge: "north" | "south" | "east" | "west";
        alignment: "start" | "center" | "end";
    };
}

export interface DoubleAisleFeatures {
    compass?: boolean;
    showZoneSummary?: boolean;
    showTrafficArrows?: boolean;
    showSpotCapabilities?: boolean;
}

export interface DoubleAisleLayoutConfig {
    schemaVersion: 2;
    layoutType: "DOUBLE_AISLE";
    zones: DoubleAisleZone[];
    aisles: DriveAisle[];
    crossAisles?: CrossAisle[];
    gates: ParkingGate[];
    features: DoubleAisleFeatures;
}

// ---------------------------------------------------------------------------
// Union + shared helpers
// ---------------------------------------------------------------------------

export type ParkingLayoutConfig = LegacyLayoutConfig | DoubleAisleLayoutConfig;

/** A contiguous inclusive range of spot numbers produced by a config. */
export interface SpotRange {
    start: number;
    end: number;
    /** Section name or zone id the range came from (for diagnostics). */
    source: string;
}

/**
 * True when a config is the v2 Double-Aisle shape. Narrows the union without
 * trusting `layout_type` alone (a malformed config could disagree).
 */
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

/** True when a value looks like the v1 legacy section-based config. */
export function isLegacyConfig(config: unknown): config is LegacyLayoutConfig {
    return (
        typeof config === "object" &&
        config !== null &&
        Array.isArray((config as { sections?: unknown }).sections)
    );
}

export { LayoutTypeEnum };
