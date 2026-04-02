import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";

type Direction = "north" | "south" | "east" | "west";

interface DirectionLabelProps {
    direction: Direction;
    label: string;
    className?: string;
}

const directionConfig = {
    north: { icon: ArrowUp, rotate: "" },
    south: { icon: ArrowDown, rotate: "" },
    east: { icon: ArrowRight, rotate: "" },
    west: { icon: ArrowLeft, rotate: "" },
};

export const DirectionLabel = ({
    direction,
    label,
    className = "",
}: DirectionLabelProps) => {
    const config = directionConfig[direction];
    const Icon = config.icon;

    return (
        <div className={`flex items-center gap-2 direction-label ${className}`}>
            <Icon className="w-4 h-4" />
            <span>{label}</span>
        </div>
    );
};
