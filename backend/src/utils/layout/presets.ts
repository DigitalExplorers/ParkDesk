import { LayoutTypeEnum } from "../../types/graphql";
import {
    DoubleAisleLayoutConfig,
    LegacyLayoutConfig,
} from "./types";

export interface LayoutPresetDefinition {
    name: string;
    layout_type: LayoutTypeEnum;
    config: LegacyLayoutConfig | DoubleAisleLayoutConfig;
}

/**
 * Backend-authoritative layout presets. The frontend builder prefers these
 * over its local copy, so this is the source of truth for default layouts.
 */
export function generateDefaultLayouts(): Record<string, LayoutPresetDefinition> {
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
            },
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
            },
        },
        [LayoutTypeEnum.DOUBLE_AISLE]: {
            name: "Smart Double-Aisle Layout",
            layout_type: LayoutTypeEnum.DOUBLE_AISLE,
            config: buildDoubleAislePreset(),
        },
    };
}

/**
 * The default Smart Double-Aisle preset: four zones (A–D) of eight spots each,
 * two one-way driving aisles, one cross driveway, a main entry and exit, plus
 * accessible / EV / recovery-buffer capabilities. Totals 32 spots.
 */
export function buildDoubleAislePreset(): DoubleAisleLayoutConfig {
    return {
        schemaVersion: 2,
        layoutType: "DOUBLE_AISLE",
        zones: [
            {
                id: "zone-a",
                name: "zoneA",
                label: "ZONE A",
                description: "Accessible parking near the main entry",
                aisleId: "aisle-1",
                side: "left",
                spots: 8,
                startNumber: 1,
                displayPrefix: "A",
                orientation: "vertical",
                position: { row: 1, column: 1 },
                spotCapabilities: {
                    1: ["ACCESSIBLE"],
                    2: ["ACCESSIBLE"],
                },
            },
            {
                id: "zone-b",
                name: "zoneB",
                label: "ZONE B",
                description: "General and EV parking",
                aisleId: "aisle-1",
                side: "right",
                spots: 8,
                startNumber: 9,
                displayPrefix: "B",
                orientation: "vertical",
                position: { row: 1, column: 3 },
                spotCapabilities: {
                    15: ["EV_CHARGING"],
                    16: ["EV_CHARGING"],
                },
            },
            {
                id: "zone-c",
                name: "zoneC",
                label: "ZONE C",
                description: "General parking",
                aisleId: "aisle-2",
                side: "left",
                spots: 8,
                startNumber: 17,
                displayPrefix: "C",
                orientation: "vertical",
                position: { row: 3, column: 1 },
            },
            {
                id: "zone-d",
                name: "zoneD",
                label: "ZONE D",
                description: "General and recovery-buffer parking",
                aisleId: "aisle-2",
                side: "right",
                spots: 8,
                startNumber: 25,
                displayPrefix: "D",
                orientation: "vertical",
                position: { row: 3, column: 3 },
                spotCapabilities: {
                    31: ["RECOVERY_BUFFER"],
                    32: ["RECOVERY_BUFFER"],
                },
            },
        ],
        aisles: [
            {
                id: "aisle-1",
                label: "AISLE 1",
                direction: "ONE_WAY_SOUTH",
                position: { row: 1, column: 2 },
                connectedZoneIds: ["zone-a", "zone-b"],
            },
            {
                id: "aisle-2",
                label: "AISLE 2",
                direction: "ONE_WAY_SOUTH",
                position: { row: 3, column: 2 },
                connectedZoneIds: ["zone-c", "zone-d"],
            },
        ],
        crossAisles: [
            {
                id: "cross-aisle-1",
                label: "CROSS DRIVEWAY",
                direction: "TWO_WAY_HORIZONTAL",
                position: { row: 2, column: 1, columnSpan: 3 },
            },
        ],
        gates: [
            {
                id: "main-entry",
                label: "MAIN ENTRY",
                type: "ENTRY",
                connectedAisleId: "aisle-1",
                position: { edge: "north", alignment: "center" },
            },
            {
                id: "main-exit",
                label: "MAIN EXIT",
                type: "EXIT",
                connectedAisleId: "aisle-2",
                position: { edge: "south", alignment: "center" },
            },
        ],
        features: {
            compass: true,
            showZoneSummary: true,
            showTrafficArrows: true,
            showSpotCapabilities: true,
        },
    };
}
