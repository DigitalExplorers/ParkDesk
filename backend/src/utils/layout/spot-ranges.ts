import {
    DoubleAisleLayoutConfig,
    DoubleAisleZone,
    LegacyLayoutConfig,
    ParkingLayoutConfig,
    SpotRange,
    isDoubleAisleConfig,
} from "./types";

/**
 * Extracts spot-number ranges from any layout config, regardless of schema
 * version. This is the single source of truth that total-spot calculation and
 * spot synchronization both build on, so a new layout type only needs to teach
 * this function how to enumerate its spots.
 */
export function getSpotRanges(config: ParkingLayoutConfig): SpotRange[] {
    if (isDoubleAisleConfig(config)) {
        return zonesToRanges(config.zones);
    }
    return legacyToRanges(config as LegacyLayoutConfig);
}

function legacyToRanges(config: LegacyLayoutConfig): SpotRange[] {
    if (!Array.isArray(config.sections)) {
        return [];
    }
    return config.sections.map((section) => ({
        start: section.startNumber,
        end: section.startNumber + section.spots - 1,
        source: section.name,
    }));
}

function zonesToRanges(zones: DoubleAisleZone[]): SpotRange[] {
    if (!Array.isArray(zones)) {
        return [];
    }
    return zones.map((zone) => ({
        start: zone.startNumber,
        end: zone.startNumber + zone.spots - 1,
        source: zone.id,
    }));
}

/**
 * Calculates the total number of spots a config produces, derived from the
 * extracted ranges rather than from any client-supplied total. Legacy configs
 * produce exactly the same total as the previous section-sum implementation.
 */
export function calculateTotalSpots(config: ParkingLayoutConfig): number {
    return getSpotRanges(config).reduce(
        (total, range) => total + (range.end - range.start + 1),
        0
    );
}

/**
 * Returns the flat set of every spot number a config declares. Used by
 * synchronization to decide which physical spot rows must exist.
 */
export function getExpectedSpotNumbers(config: ParkingLayoutConfig): Set<number> {
    const numbers = new Set<number>();
    for (const range of getSpotRanges(config)) {
        for (let n = range.start; n <= range.end; n++) {
            numbers.add(n);
        }
    }
    return numbers;
}

/**
 * Derives a human-facing display code (e.g. "A-01") for a numeric spot in a
 * Double-Aisle layout. The database keeps the numeric identity; this is purely
 * presentational. Returns the plain number as a string when no zone claims it
 * (e.g. legacy layouts or an out-of-range number).
 */
export function getSpotDisplayCode(
    spotNumber: number,
    config: ParkingLayoutConfig
): string {
    if (!isDoubleAisleConfig(config)) {
        return String(spotNumber);
    }

    const zone = (config as DoubleAisleLayoutConfig).zones.find(
        (z) => spotNumber >= z.startNumber && spotNumber <= z.startNumber + z.spots - 1
    );
    if (!zone) {
        return String(spotNumber);
    }

    const offset = spotNumber - zone.startNumber + 1;
    return `${zone.displayPrefix}-${String(offset).padStart(2, "0")}`;
}
