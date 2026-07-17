import { ParkingSpot } from "@/types/parking";
import { LayoutConfig, LayoutSection, LayoutType, LayoutPreset } from "@/types/layout";
import { DOUBLE_AISLE_PRESET } from "@/lib/double-aisle";

export class ParkingLayoutEngine {
    /**
     * Distributes parking spots into sections based on layout configuration
     */
    static distributeSpots(
        allSpots: ParkingSpot[],
        config: LayoutConfig
    ): Map<string, ParkingSpot[]> {
        const distribution = new Map<string, ParkingSpot[]>();

        config.sections.forEach((section) => {
            const sectionSpots = allSpots.filter(
                (spot) =>
                    spot.spotNumber >= section.startNumber &&
                    spot.spotNumber < section.startNumber + section.spots
            );
            distribution.set(section.name, sectionSpots);
        });

        return distribution;
    }

    /**
     * Validates a layout configuration
     */
    static validateConfig(config: LayoutConfig): { valid: boolean; error?: string } {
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
                return {
                    valid: false,
                    error: "Section orientation must be 'horizontal' or 'vertical'",
                };
            }
            if (typeof section.startNumber !== "number" || section.startNumber < 1) {
                return {
                    valid: false,
                    error: "Section startNumber must be a positive number",
                };
            }
        }

        // Validate no overlapping spot numbers
        const spotRanges: Array<{ start: number; end: number }> = [];
        for (const section of config.sections) {
            const start = section.startNumber;
            const end = section.startNumber + section.spots - 1;

            for (const range of spotRanges) {
                if (
                    (start >= range.start && start <= range.end) ||
                    (end >= range.start && end <= range.end)
                ) {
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
    static calculateTotalSpots(config: LayoutConfig): number {
        return config.sections.reduce((total, section) => total + section.spots, 0);
    }

    /**
     * Returns preset layout templates
     */
    static getPresetTemplates(): LayoutPreset[] {
        return [
            {
                name: "Grid Layout",
                layout_type: LayoutType.GRID,
                config: {
                    sections: [
                        {
                            name: "row1",
                            label: "ROW 1",
                            spots: 9,
                            orientation: "horizontal",
                            startNumber: 1,
                        },
                        {
                            name: "row2",
                            label: "ROW 2",
                            spots: 9,
                            orientation: "horizontal",
                            startNumber: 10,
                        },
                        {
                            name: "row3",
                            label: "ROW 3",
                            spots: 9,
                            orientation: "horizontal",
                            startNumber: 19,
                        },
                        {
                            name: "row4",
                            label: "ROW 4",
                            spots: 9,
                            orientation: "horizontal",
                            startNumber: 28,
                        },
                    ],
                    features: {
                        centerBuilding: false,
                        gates: ["north"],
                        compass: true,
                    },
                },
            },
            {
                name: "U-Shape Layout (Default)",
                layout_type: LayoutType.U_SHAPE,
                config: {
                    sections: [
                        {
                            name: "north",
                            label: "MAIN ENTRANCE",
                            spots: 10,
                            orientation: "horizontal",
                            startNumber: 1,
                        },
                        {
                            name: "east",
                            label: "EAST WING",
                            spots: 8,
                            orientation: "vertical",
                            startNumber: 11,
                        },
                        {
                            name: "south",
                            label: "BACK SIDE",
                            spots: 10,
                            orientation: "horizontal",
                            startNumber: 19,
                        },
                        {
                            name: "west",
                            label: "WEST WING",
                            spots: 7,
                            orientation: "vertical",
                            startNumber: 29,
                        },
                    ],
                    features: {
                        centerBuilding: true,
                        buildingType: "hotel",
                        gates: ["north", "south"],
                        compass: true,
                    },
                },
            },
            DOUBLE_AISLE_PRESET,
        ];
    }
}
