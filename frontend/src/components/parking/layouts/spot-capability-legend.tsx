import { SpotCapability } from "@/types/layout";
import { CAPABILITY_LABELS, CAPABILITY_SHORT } from "@/lib/double-aisle";

interface SpotCapabilityLegendProps {
    capabilities: SpotCapability[];
}

/**
 * Legend mapping capability badges to their meaning. Only lists capabilities
 * actually present in the layout to avoid noise.
 */
export const SpotCapabilityLegend = ({ capabilities }: SpotCapabilityLegendProps) => {
    if (capabilities.length === 0) return null;

    return (
        <div className="flex flex-wrap items-center gap-3" aria-label="Spot capability legend">
            {capabilities.map((cap) => (
                <span key={cap} className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <span className="text-[9px] font-semibold bg-muted text-foreground rounded px-1 py-[1px]">
                        {CAPABILITY_SHORT[cap]}
                    </span>
                    {CAPABILITY_LABELS[cap]}
                </span>
            ))}
        </div>
    );
};
