import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, ArrowUpDown, ArrowLeftRight } from "lucide-react";
import { AisleDirection } from "@/types/layout";
import { getDirectionText } from "@/lib/double-aisle";

const DIRECTION_ICON: Record<AisleDirection, typeof ArrowUp> = {
    ONE_WAY_NORTH: ArrowUp,
    ONE_WAY_SOUTH: ArrowDown,
    ONE_WAY_EAST: ArrowRight,
    ONE_WAY_WEST: ArrowLeft,
    TWO_WAY_VERTICAL: ArrowUpDown,
    TWO_WAY_HORIZONTAL: ArrowLeftRight,
};

const isHorizontal = (d: AisleDirection) =>
    d === "ONE_WAY_EAST" || d === "ONE_WAY_WEST" || d === "TWO_WAY_HORIZONTAL";

interface DriveAisleProps {
    label: string;
    direction: AisleDirection;
    showArrows?: boolean;
}

/**
 * A driving aisle: a road strip with traffic-direction arrows and an
 * accessible text description of the direction (not colour/arrow alone).
 */
export const DriveAisle = ({ label, direction, showArrows = true }: DriveAisleProps) => {
    const Icon = DIRECTION_ICON[direction] ?? ArrowDown;
    const horizontal = isHorizontal(direction);
    const directionText = getDirectionText(direction);

    return (
        <div
            className={`bg-road rounded flex items-center justify-center gap-2 text-muted-foreground ${
                horizontal ? "w-full h-8 flex-row" : "h-full min-h-[80px] w-10 flex-col py-2"
            }`}
            role="img"
            aria-label={`${label}: ${directionText}`}
            data-testid={`aisle-${label}`}
        >
            {showArrows && (
                <span className={`flex ${horizontal ? "flex-row" : "flex-col"} gap-0.5`} aria-hidden="true">
                    <Icon className="w-4 h-4" />
                    <Icon className="w-4 h-4" />
                    <Icon className="w-4 h-4" />
                </span>
            )}
            <span className="text-[10px] font-mono uppercase tracking-wide">{label}</span>
            <span className="sr-only">{directionText}</span>
        </div>
    );
};
