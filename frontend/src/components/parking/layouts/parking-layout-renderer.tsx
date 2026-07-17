import { ParkingSpot as ParkingSpotModel } from "@/types/parking";
import {
    LayoutType,
    ParkingLayoutConfig,
    LegacyLayoutConfig,
    DoubleAisleLayoutConfig,
} from "@/types/layout";
import { isDoubleAisleConfig, isRenderableDoubleAisle } from "@/lib/double-aisle";
import { GridLayoutRenderer } from "./grid-layout-renderer";
import { UShapeLayoutRenderer } from "./u-shape-layout-renderer";
import { DoubleAisleLayoutRenderer } from "./double-aisle-layout-renderer";
import { NoLayout, UnsupportedLayout } from "./layout-fallbacks";

interface ParkingLayoutRendererProps {
    spots: ParkingSpotModel[];
    onSpotClick: (spot: ParkingSpotModel) => void;
    layoutType?: LayoutType | string | null;
    config?: ParkingLayoutConfig | null;
}

function hasSections(config: unknown): config is LegacyLayoutConfig {
    return (
        typeof config === "object" &&
        config !== null &&
        Array.isArray((config as { sections?: unknown }).sections) &&
        (config as { sections: unknown[] }).sections.length > 0
    );
}

/** Legacy grid-vs-u-shape heuristic, used only when the type is CUSTOM/unknown. */
function looksLikeGrid(config: LegacyLayoutConfig): boolean {
    return config.sections.some((s) => s.name.startsWith("row"));
}

/**
 * Chooses a renderer from the stored layout type — never by inferring from
 * section names (except the legacy CUSTOM/unknown fallback). Any malformed,
 * unknown, or unsupported-version config resolves to a controlled fallback so
 * the dashboard cannot crash.
 */
export const ParkingLayoutRenderer = ({
    spots,
    onSpotClick,
    layoutType,
    config,
}: ParkingLayoutRendererProps) => {
    if (!config) {
        return <NoLayout />;
    }

    // Reject configs that declare a schema version we do not understand.
    const version = (config as { schemaVersion?: unknown }).schemaVersion;
    if (version !== undefined && version !== 1 && version !== 2) {
        return <UnsupportedLayout reason={`Unsupported layout schema version (${String(version)}).`} />;
    }

    switch (layoutType) {
        case LayoutType.DOUBLE_AISLE:
            return renderDoubleAisle(config, spots, onSpotClick);

        case LayoutType.GRID:
            return hasSections(config) ? (
                <GridLayoutRenderer spots={spots} onSpotClick={onSpotClick} config={config} />
            ) : (
                <UnsupportedLayout reason="Grid layout is missing its section configuration." />
            );

        case LayoutType.U_SHAPE:
            return hasSections(config) ? (
                <UShapeLayoutRenderer spots={spots} onSpotClick={onSpotClick} config={config} />
            ) : (
                <UnsupportedLayout reason="U-Shape layout is missing its section configuration." />
            );

        case LayoutType.CUSTOM:
        case undefined:
        case null:
        default:
            // Fall back to shape detection for custom/unknown layouts.
            if (isDoubleAisleConfig(config)) {
                return renderDoubleAisle(config, spots, onSpotClick);
            }
            if (hasSections(config)) {
                return looksLikeGrid(config) ? (
                    <GridLayoutRenderer spots={spots} onSpotClick={onSpotClick} config={config} />
                ) : (
                    <UShapeLayoutRenderer spots={spots} onSpotClick={onSpotClick} config={config} />
                );
            }
            return <UnsupportedLayout />;
    }
};

function renderDoubleAisle(
    config: ParkingLayoutConfig,
    spots: ParkingSpotModel[],
    onSpotClick: (spot: ParkingSpotModel) => void
) {
    if (!isRenderableDoubleAisle(config)) {
        return <UnsupportedLayout reason="This Double-Aisle layout is misconfigured and cannot be displayed." />;
    }
    return (
        <DoubleAisleLayoutRenderer
            spots={spots}
            onSpotClick={onSpotClick}
            config={config as DoubleAisleLayoutConfig}
        />
    );
}
