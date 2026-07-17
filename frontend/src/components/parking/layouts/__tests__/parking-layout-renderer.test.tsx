import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { ParkingLayoutRenderer } from "../parking-layout-renderer";
import {
    DoubleAisleLayoutConfig,
    LayoutType,
    LegacyLayoutConfig,
} from "@/types/layout";
import { ParkingSpot } from "@/types/parking";
import { PARKING_SPOT_STATUS } from "@/utils/constants";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeSpots(count: number): ParkingSpot[] {
    return Array.from({ length: count }, (_, i) => ({
        id: `spot-${i + 1}`,
        spotNumber: i + 1,
        status: PARKING_SPOT_STATUS.AVAILABLE,
    }));
}

const gridConfig: LegacyLayoutConfig = {
    sections: [
        { name: "row1", label: "ROW 1", spots: 4, orientation: "horizontal", startNumber: 1 },
        { name: "row2", label: "ROW 2", spots: 4, orientation: "horizontal", startNumber: 5 },
    ],
    features: { compass: true },
};

const uShapeConfig: LegacyLayoutConfig = {
    sections: [
        { name: "north", label: "MAIN ENTRANCE", spots: 4, orientation: "horizontal", startNumber: 1 },
        { name: "east", label: "EAST WING", spots: 4, orientation: "vertical", startNumber: 5 },
    ],
    features: { centerBuilding: true },
};

function doubleAislePreset(): DoubleAisleLayoutConfig {
    const zone = (
        id: string,
        prefix: string,
        aisleId: string,
        side: "left" | "right",
        startNumber: number,
        spotCapabilities?: DoubleAisleLayoutConfig["zones"][number]["spotCapabilities"]
    ) => ({
        id,
        name: id,
        label: `ZONE ${prefix}`,
        aisleId,
        side,
        spots: 8,
        startNumber,
        displayPrefix: prefix,
        orientation: "vertical" as const,
        position: { row: 1, column: 1 },
        spotCapabilities,
    });

    return {
        schemaVersion: 2,
        layoutType: "DOUBLE_AISLE",
        zones: [
            zone("zone-a", "A", "aisle-1", "left", 1, { 1: ["ACCESSIBLE"], 2: ["ACCESSIBLE"] }),
            zone("zone-b", "B", "aisle-1", "right", 9, { 15: ["EV_CHARGING"], 16: ["EV_CHARGING"] }),
            zone("zone-c", "C", "aisle-2", "left", 17),
            zone("zone-d", "D", "aisle-2", "right", 25, { 31: ["RECOVERY_BUFFER"], 32: ["RECOVERY_BUFFER"] }),
        ],
        aisles: [
            { id: "aisle-1", label: "AISLE 1", direction: "ONE_WAY_SOUTH", position: { row: 1, column: 2 }, connectedZoneIds: ["zone-a", "zone-b"] },
            { id: "aisle-2", label: "AISLE 2", direction: "ONE_WAY_SOUTH", position: { row: 3, column: 2 }, connectedZoneIds: ["zone-c", "zone-d"] },
        ],
        crossAisles: [
            { id: "cross-1", label: "CROSS DRIVEWAY", direction: "TWO_WAY_HORIZONTAL", position: { row: 2, column: 1, columnSpan: 3 } },
        ],
        gates: [
            { id: "main-entry", label: "MAIN ENTRY", type: "ENTRY", connectedAisleId: "aisle-1", position: { edge: "north", alignment: "center" } },
            { id: "main-exit", label: "MAIN EXIT", type: "EXIT", connectedAisleId: "aisle-2", position: { edge: "south", alignment: "center" } },
        ],
        features: { compass: true, showZoneSummary: true, showTrafficArrows: true, showSpotCapabilities: true },
    };
}

const spotButtons = () =>
    screen.getAllByRole("button").filter((el) => el.getAttribute("aria-label")?.startsWith("Spot "));

// ---------------------------------------------------------------------------
// Renderer selection
// ---------------------------------------------------------------------------

describe("ParkingLayoutRenderer — selection by layout type", () => {
    it("renders the grid renderer for GRID", () => {
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(8)}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.GRID}
                config={gridConfig}
            />
        );
        expect(spotButtons()).toHaveLength(8);
        // Grid does not draw driving aisles.
        expect(screen.queryByTestId("aisle-AISLE 1")).toBeNull();
    });

    it("renders the U-Shape renderer for U_SHAPE", () => {
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(8)}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.U_SHAPE}
                config={uShapeConfig}
            />
        );
        expect(screen.getByText("MAIN ENTRANCE")).toBeInTheDocument();
        expect(screen.getByText("EAST WING")).toBeInTheDocument();
    });

    it("renders the Double-Aisle renderer for DOUBLE_AISLE", () => {
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(32)}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={doubleAislePreset()}
            />
        );
        expect(screen.getByTestId("zone-zone-a")).toBeInTheDocument();
        expect(screen.getByTestId("aisle-AISLE 1")).toBeInTheDocument();
    });

    it("shows a controlled fallback for an unknown layout type", () => {
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(4)}
                onSpotClick={vi.fn()}
                layoutType={"WORMHOLE" as LayoutType}
                config={{ sections: [], features: {} } as LegacyLayoutConfig}
            />
        );
        expect(screen.getByTestId("unsupported-layout")).toBeInTheDocument();
    });

    it("shows a controlled fallback for an unsupported schema version", () => {
        const bad = { ...doubleAislePreset(), schemaVersion: 3 } as unknown as DoubleAisleLayoutConfig;
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(4)}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={bad}
            />
        );
        expect(screen.getByTestId("unsupported-layout")).toBeInTheDocument();
    });

    it("shows the no-layout state when config is missing", () => {
        render(<ParkingLayoutRenderer spots={[]} onSpotClick={vi.fn()} layoutType={null} config={null} />);
        expect(screen.getByText("No Layout Configured")).toBeInTheDocument();
    });

    it("does not crash on a malformed double-aisle config (no zones)", () => {
        const malformed = { schemaVersion: 2, layoutType: "DOUBLE_AISLE", zones: [], aisles: [], gates: [], features: {} } as DoubleAisleLayoutConfig;
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(4)}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={malformed}
            />
        );
        expect(screen.getByTestId("unsupported-layout")).toBeInTheDocument();
    });
});

// ---------------------------------------------------------------------------
// Double-Aisle rendering
// ---------------------------------------------------------------------------

describe("DoubleAisleLayoutRenderer", () => {
    it("renders all 32 default spots exactly once", () => {
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(32)}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={doubleAislePreset()}
            />
        );
        expect(spotButtons()).toHaveLength(32);
    });

    it("derives zone-aware display codes", () => {
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(32)}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={doubleAislePreset()}
            />
        );
        expect(screen.getByText("A-01")).toBeInTheDocument();
        expect(screen.getByText("A-08")).toBeInTheDocument();
        expect(screen.getByText("B-01")).toBeInTheDocument();
        expect(screen.getByText("D-08")).toBeInTheDocument();
    });

    it("invokes onSpotClick with the correct original spot", () => {
        const onSpotClick = vi.fn();
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(32)}
                onSpotClick={onSpotClick}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={doubleAislePreset()}
            />
        );
        const spotB01 = screen.getByLabelText(/^Spot B-01,/);
        fireEvent.click(spotB01);
        expect(onSpotClick).toHaveBeenCalledTimes(1);
        expect(onSpotClick.mock.calls[0][0].spotNumber).toBe(9); // B-01 == absolute spot 9
    });

    it("activates a spot with the keyboard (Enter)", () => {
        const onSpotClick = vi.fn();
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(32)}
                onSpotClick={onSpotClick}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={doubleAislePreset()}
            />
        );
        fireEvent.keyDown(screen.getByLabelText(/^Spot A-01,/), { key: "Enter" });
        expect(onSpotClick).toHaveBeenCalledTimes(1);
        expect(onSpotClick.mock.calls[0][0].spotNumber).toBe(1);
    });

    it("renders capability indicators and a legend", () => {
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(32)}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={doubleAislePreset()}
            />
        );
        // A-01 is an accessible spot — its aria-label names the capability.
        expect(screen.getByLabelText(/^Spot A-01,.*Accessible/)).toBeInTheDocument();
        // Legend lists capabilities present in the layout.
        expect(screen.getByLabelText("Spot capability legend")).toBeInTheDocument();
    });

    it("shows traffic direction as accessible text, not colour alone", () => {
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(32)}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={doubleAislePreset()}
            />
        );
        const aisle = screen.getByTestId("aisle-AISLE 1");
        expect(aisle).toHaveAttribute("aria-label", expect.stringContaining("One-way traffic heading south"));
    });

    it("computes correct zone summaries from loaded spot data", () => {
        // Zone A = spots 1..8. Make spot 1 occupied, spot 2 reserved, rest available.
        const spots = makeSpots(32).map((s) => {
            if (s.spotNumber === 1) return { ...s, status: PARKING_SPOT_STATUS.OCCUPIED };
            if (s.spotNumber === 2) return { ...s, status: PARKING_SPOT_STATUS.RESERVED };
            return s;
        });
        render(
            <ParkingLayoutRenderer
                spots={spots}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={doubleAislePreset()}
            />
        );
        const summary = screen.getByTestId("zone-summary-zone-a");
        expect(within(summary).getByText(/6 available/)).toBeInTheDocument();
        expect(within(summary).getByText(/1 occupied/)).toBeInTheDocument();
        expect(within(summary).getByText(/1 reserved/)).toBeInTheDocument();
    });

    it("renders configured gates", () => {
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(32)}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={doubleAislePreset()}
            />
        );
        expect(screen.getByText("MAIN ENTRY")).toBeInTheDocument();
        expect(screen.getByText("MAIN EXIT")).toBeInTheDocument();
    });

    it("renders every configured spot exactly once even when spot data is missing", () => {
        // Only 20 of 32 spot records loaded — the rest must still render.
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(20)}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={doubleAislePreset()}
            />
        );
        expect(spotButtons()).toHaveLength(32);
        // A missing spot (D-08 == absolute 32) still renders, as out-of-service.
        expect(screen.getByLabelText(/^Spot D-08, Out of Service/)).toBeInTheDocument();
    });

    it("includes zone and side context in each spot's accessible label", () => {
        render(
            <ParkingLayoutRenderer
                spots={makeSpots(32)}
                onSpotClick={vi.fn()}
                layoutType={LayoutType.DOUBLE_AISLE}
                config={doubleAislePreset()}
            />
        );
        expect(screen.getByLabelText(/^Spot A-01,.*ZONE A, left side/)).toBeInTheDocument();
        expect(screen.getByLabelText(/^Spot B-01,.*ZONE B, right side/)).toBeInTheDocument();
    });
});
