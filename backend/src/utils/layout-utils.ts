import { LayoutTypeEnum } from "../types/graphql";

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

export interface LayoutConfig {
    sections: LayoutSection[];
    features: LayoutFeatures;
}

/**
 * Validates a layout configuration object
 */
export function validateLayoutConfig(config: any): { valid: boolean; error?: string } {
    if (!config || typeof config !== "object") {
        return { valid: false, error: "Config must be a valid object" };
    }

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

    // Validate no overlapping spot numbers
    const spotRanges: Array<{ start: number; end: number }> = [];
    for (const section of config.sections) {
        const start = section.startNumber;
        const end = section.startNumber + section.spots - 1;

        for (const range of spotRanges) {
            if ((start >= range.start && start <= range.end) ||
                (end >= range.start && end <= range.end)) {
                return { valid: false, error: "Section spot numbers overlap" };
            }
        }

        spotRanges.push({ start, end });
    }

    return { valid: true };
}

/**
 * Calculates total spots from layout configuration
 */
export function calculateTotalSpots(config: LayoutConfig): number {
    return config.sections.reduce((total, section) => total + section.spots, 0);
}

/**
 * Generates default layout presets
 */
export function generateDefaultLayouts() {
    return {
        [LayoutTypeEnum.GRID]: {
            name: "Grid Layout",
            layout_type: LayoutTypeEnum.GRID,
            config: {
                sections: [
                    { name: "row1", label: "ROW 1", spots: 9, orientation: "horizontal", startNumber: 1 },
                    { name: "row2", label: "ROW 2", spots: 9, orientation: "horizontal", startNumber: 10 },
                    { name: "row3", label: "ROW 3", spots: 9, orientation: "horizontal", startNumber: 19 },
                    { name: "row4", label: "ROW 4", spots: 9, orientation: "horizontal", startNumber: 28 },
                ],
                features: {
                    centerBuilding: false,
                    gates: ["north"],
                    compass: true,
                },
            } as LayoutConfig,
        },
        [LayoutTypeEnum.U_SHAPE]: {
            name: "U-Shape Layout (Default)",
            layout_type: LayoutTypeEnum.U_SHAPE,
            config: {
                sections: [
                    { name: "north", label: "MAIN ENTRANCE", spots: 10, orientation: "horizontal", startNumber: 1 },
                    { name: "east", label: "EAST WING", spots: 8, orientation: "vertical", startNumber: 11 },
                    { name: "south", label: "BACK SIDE", spots: 10, orientation: "horizontal", startNumber: 19 },
                    { name: "west", label: "WEST WING", spots: 7, orientation: "vertical", startNumber: 29 },
                ],
                features: {
                    centerBuilding: true,
                    buildingType: "hotel",
                    gates: ["north", "south"],
                    compass: true,
                },
            } as LayoutConfig,
        },
    };
}

/**
 * Synchronizes parking spots with layout configuration
 * Creates or deletes spots to match the layout
 */
export async function syncParkingSpotsWithLayout(
    prisma: any,
    layoutId: string,
    tenantId: string,
    config: LayoutConfig
): Promise<void> {
    const totalSpots = calculateTotalSpots(config);

    // Get all spot numbers that should exist based on config
    const expectedSpotNumbers = new Set<number>();
    for (const section of config.sections) {
        for (let i = 0; i < section.spots; i++) {
            expectedSpotNumbers.add(section.startNumber + i);
        }
    }

    // Get existing spots for this layout
    const existingSpots = await prisma.parking_spot.findMany({
        where: { layout_id: layoutId },
        select: { id: true, spot_number: true },
    });

    const existingSpotNumbers = new Set(existingSpots.map((s: any) => s.spot_number));

    // Delete spots that shouldn't exist
    const spotsToDelete = existingSpots.filter((s: any) => !expectedSpotNumbers.has(s.spot_number));
    if (spotsToDelete.length > 0) {
        await prisma.parking_spot.deleteMany({
            where: {
                id: { in: spotsToDelete.map((s: any) => s.id) },
            },
        });
    }

    // Create spots that don't exist
    const spotsToCreate = Array.from(expectedSpotNumbers)
        .filter(num => !existingSpotNumbers.has(num))
        .map(num => ({
            spot_number: num,
            tenant_id: tenantId,
            layout_id: layoutId,
        }));

    if (spotsToCreate.length > 0) {
        await prisma.parking_spot.createMany({
            data: spotsToCreate,
        });
    }
}
