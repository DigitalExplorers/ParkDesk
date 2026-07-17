export enum LayoutType {
    GRID = "GRID",
    U_SHAPE = "U_SHAPE",
    DOUBLE_AISLE = "DOUBLE_AISLE",
    CUSTOM = "CUSTOM",
}

// ---------------------------------------------------------------------------
// v1 legacy (GRID / U_SHAPE / CUSTOM) — section based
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

/** Backwards-compatible alias for existing callers. */
export type LayoutConfig = LegacyLayoutConfig;

// ---------------------------------------------------------------------------
// v2 Double-Aisle — zone/aisle based
// ---------------------------------------------------------------------------

export type SpotCapability =
    | "ACCESSIBLE"
    | "EV_CHARGING"
    | "PREMIUM"
    | "VISITOR"
    | "STAFF"
    | "RECOVERY_BUFFER";

export type AisleDirection =
    | "ONE_WAY_NORTH"
    | "ONE_WAY_SOUTH"
    | "ONE_WAY_EAST"
    | "ONE_WAY_WEST"
    | "TWO_WAY_VERTICAL"
    | "TWO_WAY_HORIZONTAL";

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

export type ParkingLayoutConfig = LegacyLayoutConfig | DoubleAisleLayoutConfig;

// ---------------------------------------------------------------------------

export interface ParkingLayout {
    id: string;
    name: string;
    layout_type: LayoutType;
    total_spots: number;
    config: ParkingLayoutConfig;
    is_active: boolean;
    tenant_id: string;
    created_at: Date;
    updated_at: Date;
}

export interface LayoutPreset {
    name: string;
    layout_type: LayoutType;
    config: ParkingLayoutConfig;
}
