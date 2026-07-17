import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateDefaultLayouts, buildDoubleAislePreset } from "../presets";
import {
    getSpotRanges,
    calculateTotalSpots,
    getExpectedSpotNumbers,
    getSpotDisplayCode,
} from "../spot-ranges";
import { validateLayoutConfig } from "../validation";
import { syncParkingSpotsWithLayout, assertSafeToRemoveSpots } from "../sync";
import { UnsafeSpotRemovalError } from "../../errors";
import {
    DoubleAisleLayoutConfig,
    LegacyLayoutConfig,
} from "../types";
import { LayoutTypeEnum } from "../../../types/graphql";

const preset = () => buildDoubleAislePreset();

const legacyGrid = (): LegacyLayoutConfig => ({
    sections: [
        { name: "row1", label: "ROW 1", spots: 9, orientation: "horizontal", startNumber: 1 },
        { name: "row2", label: "ROW 2", spots: 9, orientation: "horizontal", startNumber: 10 },
    ],
    features: { compass: true },
});

describe("layout enum / presets", () => {
    it("exposes a DOUBLE_AISLE preset named 'Smart Double-Aisle Layout'", () => {
        const presets = generateDefaultLayouts();
        const da = presets[LayoutTypeEnum.DOUBLE_AISLE];
        expect(da).toBeDefined();
        expect(da.layout_type).toBe(LayoutTypeEnum.DOUBLE_AISLE);
        expect(da.name).toBe("Smart Double-Aisle Layout");
    });

    it("still exposes the legacy GRID and U_SHAPE presets", () => {
        const presets = generateDefaultLayouts();
        expect(presets[LayoutTypeEnum.GRID].layout_type).toBe(LayoutTypeEnum.GRID);
        expect(presets[LayoutTypeEnum.U_SHAPE].layout_type).toBe(LayoutTypeEnum.U_SHAPE);
    });
});

describe("getSpotRanges / calculateTotalSpots", () => {
    it("extracts 4 non-overlapping ranges totalling 32 spots for the default preset", () => {
        const ranges = getSpotRanges(preset());
        expect(ranges).toHaveLength(4);
        expect(ranges).toEqual([
            { start: 1, end: 8, source: "zone-a" },
            { start: 9, end: 16, source: "zone-b" },
            { start: 17, end: 24, source: "zone-c" },
            { start: 25, end: 32, source: "zone-d" },
        ]);
        expect(calculateTotalSpots(preset())).toBe(32);
        expect(getExpectedSpotNumbers(preset()).size).toBe(32);
    });

    it("keeps legacy section totals identical to the section sum", () => {
        expect(calculateTotalSpots(legacyGrid())).toBe(18);
    });
});

describe("getSpotDisplayCode", () => {
    it("derives zone-aware codes for double-aisle spots", () => {
        const config = preset();
        expect(getSpotDisplayCode(1, config)).toBe("A-01");
        expect(getSpotDisplayCode(8, config)).toBe("A-08");
        expect(getSpotDisplayCode(9, config)).toBe("B-01");
        expect(getSpotDisplayCode(32, config)).toBe("D-08");
    });

    it("falls back to the plain number for legacy layouts / out-of-range", () => {
        expect(getSpotDisplayCode(5, legacyGrid())).toBe("5");
        expect(getSpotDisplayCode(999, preset())).toBe("999");
    });
});

describe("validateLayoutConfig — double aisle", () => {
    it("accepts the default preset", () => {
        expect(validateLayoutConfig(preset())).toEqual({ valid: true });
    });

    it("rejects duplicate zone ids", () => {
        const config = preset();
        config.zones[1].id = config.zones[0].id;
        const result = validateLayoutConfig(config);
        expect(result.valid).toBe(false);
        expect(result.error).toMatch(/duplicate zone id/i);
    });

    it("rejects duplicate aisle ids", () => {
        const config = preset();
        config.aisles[1].id = config.aisles[0].id;
        const result = validateLayoutConfig(config);
        expect(result.valid).toBe(false);
        expect(result.error).toMatch(/duplicate aisle id/i);
    });

    it("rejects a zone that references a missing aisle", () => {
        const config = preset();
        config.zones[0].aisleId = "aisle-does-not-exist";
        const result = validateLayoutConfig(config);
        expect(result.valid).toBe(false);
        expect(result.error).toMatch(/unknown aisle/i);
    });

    it("rejects overlapping zone spot ranges", () => {
        const config = preset();
        config.zones[1].startNumber = 5; // overlaps zone-a (1..8)
        const result = validateLayoutConfig(config);
        expect(result.valid).toBe(false);
        expect(result.error).toMatch(/overlap/i);
    });

    it("rejects a capability spot number outside its zone range", () => {
        const config = preset();
        config.zones[0].spotCapabilities = { 99: ["ACCESSIBLE"] };
        const result = validateLayoutConfig(config);
        expect(result.valid).toBe(false);
        expect(result.error).toMatch(/outside zone/i);
    });

    it("rejects an unknown capability value", () => {
        const config = preset();
        config.zones[0].spotCapabilities = { 1: ["ROCKET_LAUNCH" as never] };
        const result = validateLayoutConfig(config);
        expect(result.valid).toBe(false);
        expect(result.error).toMatch(/unknown capability/i);
    });

    it("rejects an unsupported schema version", () => {
        const config = { ...preset(), schemaVersion: 3 } as unknown as DoubleAisleLayoutConfig;
        const result = validateLayoutConfig(config);
        expect(result.valid).toBe(false);
        expect(result.error).toMatch(/unsupported schema version/i);
    });

    it("rejects an invalid aisle direction", () => {
        const config = preset();
        (config.aisles[0] as { direction: string }).direction = "SIDEWAYS";
        const result = validateLayoutConfig(config);
        expect(result.valid).toBe(false);
        expect(result.error).toMatch(/direction/i);
    });

    it("requires at least one zone and one aisle", () => {
        const noZones = { ...preset(), zones: [] };
        expect(validateLayoutConfig(noZones).error).toMatch(/at least one zone/i);
        const noAisles = { ...preset(), aisles: [] };
        expect(validateLayoutConfig(noAisles).error).toMatch(/at least one aisle/i);
    });
});

describe("validateLayoutConfig — legacy still works", () => {
    it("accepts a valid grid config", () => {
        expect(validateLayoutConfig(legacyGrid())).toEqual({ valid: true });
    });

    it("accepts every default legacy preset", () => {
        const presets = generateDefaultLayouts();
        expect(validateLayoutConfig(presets[LayoutTypeEnum.GRID].config)).toEqual({ valid: true });
        expect(validateLayoutConfig(presets[LayoutTypeEnum.U_SHAPE].config)).toEqual({ valid: true });
    });

    it("rejects overlapping legacy sections", () => {
        const config = legacyGrid();
        config.sections[1].startNumber = 5; // overlaps row1 (1..9)
        expect(validateLayoutConfig(config).valid).toBe(false);
    });

    it("rejects an empty legacy config", () => {
        expect(validateLayoutConfig({ sections: [], features: {} }).valid).toBe(false);
    });
});

describe("syncParkingSpotsWithLayout", () => {
    let prisma: any;

    beforeEach(() => {
        prisma = {
            parking_spot: {
                findMany: vi.fn().mockResolvedValue([]),
                deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
                createMany: vi.fn().mockResolvedValue({ count: 0 }),
            },
            guest_parking_record: {
                findMany: vi.fn().mockResolvedValue([]),
            },
        };
    });

    it("creates a row for every configured spot when none exist", async () => {
        await syncParkingSpotsWithLayout(prisma, "layout-1", "tenant-1", preset());
        expect(prisma.parking_spot.createMany).toHaveBeenCalledTimes(1);
        const created = prisma.parking_spot.createMany.mock.calls[0][0].data;
        expect(created).toHaveLength(32);
        expect(created.every((s: any) => s.tenant_id === "tenant-1" && s.layout_id === "layout-1")).toBe(true);
        const numbers = created.map((s: any) => s.spot_number).sort((a: number, b: number) => a - b);
        expect(numbers[0]).toBe(1);
        expect(numbers[31]).toBe(32);
        expect(prisma.parking_spot.deleteMany).not.toHaveBeenCalled();
    });

    it("deletes spots that are no longer in the config when they are free", async () => {
        prisma.parking_spot.findMany.mockResolvedValue([
            { id: "s1", spot_number: 1 },
            { id: "s40", spot_number: 40 }, // no longer in the 1..32 preset
        ]);
        await syncParkingSpotsWithLayout(prisma, "layout-1", "tenant-1", preset());
        expect(prisma.parking_spot.deleteMany).toHaveBeenCalledWith({
            where: { id: { in: ["s40"] } },
        });
    });

    it("blocks removal of a spot with an active reservation and deletes nothing", async () => {
        prisma.parking_spot.findMany.mockResolvedValue([
            { id: "s40", spot_number: 40 },
        ]);
        prisma.guest_parking_record.findMany.mockResolvedValue([
            { id: "r1", spot_id: "s40", guest_first_name: "Ada", guest_last_name: "Lovelace" },
        ]);

        await expect(
            syncParkingSpotsWithLayout(prisma, "layout-1", "tenant-1", preset())
        ).rejects.toBeInstanceOf(UnsafeSpotRemovalError);

        expect(prisma.parking_spot.deleteMany).not.toHaveBeenCalled();
        expect(prisma.parking_spot.createMany).not.toHaveBeenCalled();
    });

    it("reports the affected spot/reservation on the structured error", async () => {
        const spots = [{ id: "s40", spot_number: 40 }];
        prisma.guest_parking_record.findMany.mockResolvedValue([
            { id: "r1", spot_id: "s40", guest_first_name: "Ada", guest_last_name: "Lovelace" },
        ]);
        try {
            await assertSafeToRemoveSpots(prisma, spots);
            throw new Error("expected assertSafeToRemoveSpots to throw");
        } catch (err) {
            expect(err).toBeInstanceOf(UnsafeSpotRemovalError);
            const affected = (err as UnsafeSpotRemovalError).affected;
            expect(affected).toEqual([
                { spot_id: "s40", spot_number: 40, reservation_id: "r1", guest_name: "Ada Lovelace" },
            ]);
        }
    });

    it("is a no-op guard when there are no spots to remove", async () => {
        await assertSafeToRemoveSpots(prisma, []);
        expect(prisma.guest_parking_record.findMany).not.toHaveBeenCalled();
    });
});
