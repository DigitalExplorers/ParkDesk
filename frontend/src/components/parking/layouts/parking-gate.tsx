import { LogIn, LogOut, DoorOpen, Wrench, TriangleAlert } from "lucide-react";
import { ParkingGate as ParkingGateModel, GateType } from "@/types/layout";

const GATE_ICON: Record<GateType, typeof LogIn> = {
    ENTRY: LogIn,
    EXIT: LogOut,
    ENTRY_EXIT: DoorOpen,
    SERVICE_ENTRY: Wrench,
    SERVICE_EXIT: Wrench,
    EMERGENCY_EXIT: TriangleAlert,
};

interface ParkingGateProps {
    gate: ParkingGateModel;
}

/** A single entry/exit gate marker with an icon and label. */
export const ParkingGate = ({ gate }: ParkingGateProps) => {
    const Icon = GATE_ICON[gate.type] ?? DoorOpen;
    return (
        <div
            className="inline-flex items-center gap-2 bg-primary/20 px-4 py-2 rounded-full border border-primary/30"
            data-testid={`gate-${gate.id}`}
        >
            <Icon className="w-4 h-4 text-primary" aria-hidden="true" />
            <span className="text-sm font-medium text-primary">{gate.label}</span>
        </div>
    );
};
