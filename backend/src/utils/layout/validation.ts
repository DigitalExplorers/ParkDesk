import {
    AISLE_DIRECTIONS,
    AisleDirection,
    DoubleAisleLayoutConfig,
    SPOT_CAPABILITIES,
    SpotCapability,
    isDoubleAisleConfig,
} from "./types";
import { calculateTotalSpots, getSpotRanges } from "./spot-ranges";

export interface ValidationResult {
    valid: boolean;
    error?: string;
}

const CROSS_AISLE_DIRECTIONS: readonly AisleDirection[] = [
    "TWO_WAY_HORIZONTAL",
    "TWO_WAY_VERTICAL",
];

/**
 * Validates a layout configuration. Dispatches on the config's own shape (not a
 * caller-supplied type) so a malformed or mislabelled config cannot slip past
 * the wrong validator. Legacy section-based configs keep their original rules.
 */
export function validateLayoutConfig(config: unknown): ValidationResult {
    if (!config || typeof config !== "object") {
        return { valid: false, error: "Config must be a valid object" };
    }

    // A config that declares a schema version must be a version we understand.
    const version = (config as { schemaVersion?: unknown }).schemaVersion;
    if (version !== undefined && version !== 1 && version !== 2) {
        return { valid: false, error: `Unsupported schema version: ${String(version)}` };
    }

    if (isDoubleAisleConfig(config)) {
        return validateDoubleAisleConfig(config);
    }

    return validateLegacyLayoutConfig(config);
}

/**
 * v1 legacy validation: section-based Grid / U-Shape / Custom layouts.
 */
export function validateLegacyLayoutConfig(config: any): ValidationResult {
    if (!Array.isArray(config.sections) || config.sections.length === 0) {
        return { valid: false, error: "Config must have at least one section" };
    }

    for (const section of config.sections) {
        if (!section.name || typeof section.name !== "string") {
            return { valid: false, error: "Each section must have a valid name" };
        }
        if (!section.label || typeof section.label !== "string") {
            return { valid: false, error: "Each section must have a valid label" };
        }
        if (typeof section.spots !== "number" || section.spots < 1) {
            return { valid: false, error: "Each section must have at least 1 spot" };
        }
        if (!["horizontal", "vertical"].includes(section.orientation)) {
            return { valid: false, error: "Section orientation must be 'horizontal' or 'vertical'" };
        }
        if (typeof section.startNumber !== "number" || section.startNumber < 1) {
            return { valid: false, error: "Section startNumber must be a positive number" };
        }
    }

    const overlap = findRangeOverlap(config);
    if (overlap) {
        return { valid: false, error: "Section spot numbers overlap" };
    }

    return { valid: true };
}

/**
 * v2 Double-Aisle validation. Backend is authoritative — the frontend may give
 * earlier feedback, but this is the check that gates persistence.
 */
export function validateDoubleAisleConfig(
    config: DoubleAisleLayoutConfig
): ValidationResult {
    if (config.schemaVersion !== 2) {
        return { valid: false, error: "Double-Aisle layout requires schemaVersion 2" };
    }
    if (config.layoutType !== "DOUBLE_AISLE") {
        return { valid: false, error: "Config layoutType must be 'DOUBLE_AISLE'" };
    }

    if (!Array.isArray(config.zones) || config.zones.length === 0) {
        return { valid: false, error: "Config must have at least one zone" };
    }
    if (!Array.isArray(config.aisles) || config.aisles.length === 0) {
        return { valid: false, error: "Config must have at least one aisle" };
    }
    if (!Array.isArray(config.gates)) {
        return { valid: false, error: "Config gates must be an array" };
    }

    // Unique ids across zones / aisles / gates.
    const aisleIds = new Set<string>();
    for (const aisle of config.aisles) {
        if (!aisle.id || typeof aisle.id !== "string") {
            return { valid: false, error: "Each aisle must have a valid id" };
        }
        if (aisleIds.has(aisle.id)) {
            return { valid: false, error: `Duplicate aisle id: ${aisle.id}` };
        }
        aisleIds.add(aisle.id);
        if (!isValidDirection(aisle.direction, AISLE_DIRECTIONS)) {
            return { valid: false, error: `Invalid aisle direction: ${String(aisle.direction)}` };
        }
    }

    const zoneIds = new Set<string>();
    for (const zone of config.zones) {
        if (!zone.id || typeof zone.id !== "string") {
            return { valid: false, error: "Each zone must have a valid id" };
        }
        if (zoneIds.has(zone.id)) {
            return { valid: false, error: `Duplicate zone id: ${zone.id}` };
        }
        zoneIds.add(zone.id);

        if (!zone.label || typeof zone.label !== "string") {
            return { valid: false, error: `Zone ${zone.id} must have a label` };
        }
        if (!zone.displayPrefix || typeof zone.displayPrefix !== "string") {
            return { valid: false, error: `Zone ${zone.id} must have a displayPrefix` };
        }
        if (typeof zone.spots !== "number" || zone.spots < 1) {
            return { valid: false, error: `Zone ${zone.id} must have a positive spot count` };
        }
        if (
            typeof zone.startNumber !== "number" ||
            zone.startNumber < 1 ||
            !Number.isInteger(zone.startNumber)
        ) {
            return { valid: false, error: `Zone ${zone.id} must have a valid startNumber` };
        }
        if (zone.side !== "left" && zone.side !== "right") {
            return { valid: false, error: `Zone ${zone.id} side must be 'left' or 'right'` };
        }
        if (!["horizontal", "vertical"].includes(zone.orientation)) {
            return { valid: false, error: `Zone ${zone.id} orientation is invalid` };
        }
        // Zone must reference an existing aisle.
        if (!aisleIds.has(zone.aisleId)) {
            return { valid: false, error: `Zone ${zone.id} references unknown aisle ${zone.aisleId}` };
        }
    }

    // Cross aisles (optional) must use a two-way direction.
    if (config.crossAisles) {
        if (!Array.isArray(config.crossAisles)) {
            return { valid: false, error: "crossAisles must be an array" };
        }
        for (const cross of config.crossAisles) {
            if (!isValidDirection(cross.direction, CROSS_AISLE_DIRECTIONS)) {
                return { valid: false, error: `Invalid cross-aisle direction: ${String(cross.direction)}` };
            }
        }
    }

    // Gates: unique ids, must reference an existing aisle.
    const gateIds = new Set<string>();
    for (const gate of config.gates) {
        if (!gate.id || typeof gate.id !== "string") {
            return { valid: false, error: "Each gate must have a valid id" };
        }
        if (gateIds.has(gate.id)) {
            return { valid: false, error: `Duplicate gate id: ${gate.id}` };
        }
        gateIds.add(gate.id);
        if (!aisleIds.has(gate.connectedAisleId)) {
            return { valid: false, error: `Gate ${gate.id} references unknown aisle ${gate.connectedAisleId}` };
        }
    }

    // Non-overlapping spot ranges across zones.
    const overlap = findZoneRangeOverlap(config);
    if (overlap) {
        return { valid: false, error: `Zone spot ranges overlap between ${overlap}` };
    }

    // Capability spot numbers must fall inside their own zone's range and use
    // known capability values.
    const capabilityError = validateZoneCapabilities(config);
    if (capabilityError) {
        return { valid: false, error: capabilityError };
    }

    // Total spots must match the sum of the extracted ranges (guards against a
    // config whose declared totals disagree with its zones after de-dup).
    const expectedTotal = getSpotRanges(config).reduce(
        (t, r) => t + (r.end - r.start + 1),
        0
    );
    if (calculateTotalSpots(config) !== expectedTotal) {
        return { valid: false, error: "Total spots do not match the extracted spot ranges" };
    }

    return { valid: true };
}

function validateZoneCapabilities(config: DoubleAisleLayoutConfig): string | null {
    const validCaps = new Set<SpotCapability>(SPOT_CAPABILITIES);
    for (const zone of config.zones) {
        if (!zone.spotCapabilities) continue;
        const min = zone.startNumber;
        const max = zone.startNumber + zone.spots - 1;
        for (const [key, caps] of Object.entries(zone.spotCapabilities)) {
            const spotNumber = Number(key);
            if (!Number.isInteger(spotNumber) || spotNumber < min || spotNumber > max) {
                return `Capability spot ${key} is outside zone ${zone.id} range ${min}-${max}`;
            }
            if (!Array.isArray(caps)) {
                return `Capabilities for spot ${key} must be an array`;
            }
            for (const cap of caps) {
                if (!validCaps.has(cap)) {
                    return `Unknown capability '${String(cap)}' on spot ${key}`;
                }
            }
        }
    }
    return null;
}

function isValidDirection(
    value: unknown,
    allowed: readonly AisleDirection[]
): value is AisleDirection {
    return typeof value === "string" && allowed.includes(value as AisleDirection);
}

/** Legacy overlap check over section ranges. Returns true if any overlap. */
function findRangeOverlap(config: { sections: Array<{ startNumber: number; spots: number }> }): boolean {
    const ranges: Array<{ start: number; end: number }> = [];
    for (const section of config.sections) {
        const start = section.startNumber;
        const end = section.startNumber + section.spots - 1;
        for (const range of ranges) {
            if (start <= range.end && end >= range.start) {
                return true;
            }
        }
        ranges.push({ start, end });
    }
    return false;
}

/** Zone overlap check. Returns the two overlapping zone ids, or null. */
function findZoneRangeOverlap(config: DoubleAisleLayoutConfig): string | null {
    const ranges: Array<{ id: string; start: number; end: number }> = [];
    for (const zone of config.zones) {
        const start = zone.startNumber;
        const end = zone.startNumber + zone.spots - 1;
        for (const range of ranges) {
            if (start <= range.end && end >= range.start) {
                return `${range.id} and ${zone.id}`;
            }
        }
        ranges.push({ id: zone.id, start, end });
    }
    return null;
}
