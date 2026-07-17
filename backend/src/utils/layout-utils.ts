/**
 * Barrel for the layout utilities. The implementation lives in ./layout/*,
 * split by concern (types, spot ranges, validation, presets, sync). Existing
 * imports of "../utils/layout-utils" keep working through these re-exports.
 */
export type {
    LayoutSection,
    LayoutFeatures,
    LayoutConfig,
    LegacyLayoutConfig,
    ParkingLayoutConfig,
    DoubleAisleLayoutConfig,
    DoubleAisleZone,
    DriveAisle,
    CrossAisle,
    ParkingGate,
    DoubleAisleFeatures,
    SpotCapability,
    AisleDirection,
    GateType,
    SpotRange,
} from "./layout/types";
export {
    SPOT_CAPABILITIES,
    AISLE_DIRECTIONS,
    isDoubleAisleConfig,
    isLegacyConfig,
} from "./layout/types";

export {
    getSpotRanges,
    getExpectedSpotNumbers,
    calculateTotalSpots,
    getSpotDisplayCode,
} from "./layout/spot-ranges";

export type { ValidationResult } from "./layout/validation";
export {
    validateLayoutConfig,
    validateLegacyLayoutConfig,
    validateDoubleAisleConfig,
} from "./layout/validation";

export type { LayoutPresetDefinition } from "./layout/presets";
export { generateDefaultLayouts, buildDoubleAislePreset } from "./layout/presets";

export {
    syncParkingSpotsWithLayout,
    assertSafeToRemoveSpots,
} from "./layout/sync";
