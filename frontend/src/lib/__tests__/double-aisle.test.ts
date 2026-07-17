import { describe, it, expect } from "vitest";
import { ParkingLayoutEngine } from "@/lib/layout-engine";
import {
    buildDoubleAislePresetConfig,
    getConfigTotalSpots,
    getSpotDisplayCode,
    isDoubleAisleConfig,
    isRenderableDoubleAisle,
} from "@/lib/double-aisle";
import { LayoutType } from "@/types/layout";

describe("frontend preset fallback", () => {
    it("includes a DOUBLE_AISLE preset so the offline fallback can create it", () => {
        const presets = ParkingLayoutEngine.getPresetTemplates();
        const da = presets.find((p) => p.layout_type === LayoutType.DOUBLE_AISLE);
        expect(da).toBeDefined();
        expect(getConfigTotalSpots(da!.config)).toBe(32);
    });
});

describe("buildDoubleAislePresetConfig", () => {
    const config = buildDoubleAislePresetConfig();

    it("is a renderable 32-spot double-aisle config", () => {
        expect(isDoubleAisleConfig(config)).toBe(true);
        expect(isRenderableDoubleAisle(config)).toBe(true);
        expect(getConfigTotalSpots(config)).toBe(32);
        expect(config.zones).toHaveLength(4);
    });

    it("derives zone-aware display codes across zones", () => {
        expect(getSpotDisplayCode(1, config)).toBe("A-01");
        expect(getSpotDisplayCode(9, config)).toBe("B-01");
        expect(getSpotDisplayCode(17, config)).toBe("C-01");
        expect(getSpotDisplayCode(32, config)).toBe("D-08");
    });
});
