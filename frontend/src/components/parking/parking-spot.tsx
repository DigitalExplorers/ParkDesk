import { Car, CircleOff, Clock, CheckCircle2 } from "lucide-react";
import { ParkingSpotStatusType, UI_SPOT_STATUS } from "@/utils/constants";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  TooltipArrow,
} from "@/components/ui/tooltip";
import { format, formatDistance } from "date-fns";
import { SpotCapability } from "@/types/layout";
import { CAPABILITY_LABELS, CAPABILITY_SHORT } from "@/lib/double-aisle";


export type SpotStatus = ParkingSpotStatusType;

interface ParkingSpotProps {
    id: number;
    status: SpotStatus;
    licensePlate?: string;
    guestName?: string;
    startDatetime?: Date;
    endDatetime?: Date;
    onClick?: () => void;
    /** Zone-aware display code (e.g. "A-01"). Falls back to the numeric id. */
    displayCode?: string;
    /** Display-only capabilities, shown separately from status. */
    capabilities?: SpotCapability[];
    /** Extra spatial context for the accessible label (e.g. "Zone B, right side"). */
    contextLabel?: string;
}

const statusConfig = {
    [UI_SPOT_STATUS.AVAILABLE]: {
        bg: "bg-spot-available",
        text: "text-primary-foreground",
        icon: CheckCircle2,
        label: "Available",
    },
    [UI_SPOT_STATUS.OCCUPIED]: {
        bg: "bg-spot-occupied",
        text: "text-primary-foreground",
        icon: Car,
        label: "Occupied",
    },
    [UI_SPOT_STATUS.RESERVED]: {
        bg: "bg-spot-reserved",
        text: "text-primary",
        icon: Clock,
        label: "Reserved",
    },
    [UI_SPOT_STATUS.DISABLED]: {
        bg: "bg-spot-out-of-service",
        text: "text-primary-foreground",
        icon: CircleOff,
        label: "Out of Service",
    },
};

export const ParkingSpot = ({
    id,
    status,
    licensePlate,
    guestName,
    startDatetime,
    endDatetime,
    onClick,
    displayCode,
    capabilities,
    contextLabel,
}: ParkingSpotProps) => {
    const config = statusConfig[status];
    const Icon = config.icon;

    const hasReservationInfo = licensePlate || guestName || (startDatetime && endDatetime);
    const label = displayCode ?? String(id);
    const caps = capabilities ?? [];

    // Status is communicated through text/icon in the aria-label, not colour
    // alone, and capabilities are named separately from status.
    const capText = caps.length
        ? `, ${caps.map((c) => CAPABILITY_LABELS[c]).join(", ")}`
        : "";
    const guestText = guestName ? `, ${guestName}` : "";
    const contextText = contextLabel ? `, ${contextLabel}` : "";
    const ariaLabel = `Spot ${label}, ${config.label}${capText}${guestText}${contextText}`;

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (!onClick) return;
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onClick();
        }
    };

    return (
        <TooltipProvider delayDuration={0}>
            <Tooltip>
                <TooltipTrigger asChild>
                    <div
                        onClick={onClick}
                        onKeyDown={handleKeyDown}
                        role="button"
                        tabIndex={0}
                        aria-label={ariaLabel}
                        className={`parking-spot ${config.bg} w-16 h-20 flex flex-col items-center justify-center gap-1 text-foreground cursor-pointer transition-colors relative focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`}
                    >
                        <span className="text-xl font-bold">{label}</span>
                        <Icon className="w-4 h-4 opacity-80" aria-hidden="true" />
                        {caps.length > 0 && (
                            <span className="absolute top-0.5 right-0.5 flex gap-0.5" aria-hidden="true">
                                {caps.map((c) => (
                                    <span
                                        key={c}
                                        title={CAPABILITY_LABELS[c]}
                                        className="text-[9px] leading-none font-semibold bg-background/80 text-foreground rounded px-0.5 py-[1px]"
                                    >
                                        {CAPABILITY_SHORT[c]}
                                    </span>
                                ))}
                            </span>
                        )}
                        {licensePlate && (
                            <span className="text-[10px] font-mono opacity-90 w-full px-1 truncate text-center block max-w-full">
                                {licensePlate}
                            </span>
                        )}
                    </div>
                </TooltipTrigger>
                {hasReservationInfo && (
                    <TooltipContent className="p-3 max-w-[250px] border-none shadow-none drop-shadow-md">
                        <TooltipArrow className="fill-popover" width={12} height={8} />
                        <div className="space-y-2 text-xs">
                            {licensePlate && (
                                <div className="flex justify-between gap-4">
                                    <span className="text-muted-foreground">Plate:</span>
                                    <span className="font-mono font-bold">{licensePlate}</span>
                                </div>
                            )}
                            {guestName && (
                                <div className="flex justify-between gap-4">
                                    <span className="text-muted-foreground">Guest:</span>
                                    <span className="font-medium">{guestName}</span>
                                </div>
                            )}
                            {startDatetime && endDatetime && (
                                <>
                                    <div className="flex flex-col gap-1 pt-1 border-t">
                                        <div className="flex justify-between gap-4">
                                            <span className="text-muted-foreground">Duration:</span>
                                            <span className="font-medium">
                                                {formatDistance(startDatetime, endDatetime)}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1 pt-1 border-t text-[10px]">
                                        <div className="flex flex-col">
                                            <span className="text-muted-foreground">From:</span>
                                            <span>{format(startDatetime, "MMM d, h:mm a")}</span>
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-muted-foreground">To:</span>
                                            <span>{format(endDatetime, "MMM d, h:mm a")}</span>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </TooltipContent>
                )}
            </Tooltip>
        </TooltipProvider>
    );
};
