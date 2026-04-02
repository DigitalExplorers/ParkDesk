import { Navigation } from "lucide-react";

export const Compass = () => {
    return (
        <div className="relative w-20 h-20">
            {/* Outer ring */}
            <div className="absolute inset-0 rounded-full compass-ring border-2 border-primary/30" />

            {/* Inner circle */}
            <div className="absolute inset-2 rounded-full bg-card border border-border flex items-center justify-center">
                <Navigation className="w-8 h-8 text-primary" />
            </div>

            {/* Direction markers */}
            <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-mono text-primary font-bold">
                N
            </span>
            <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-xs font-mono text-muted-foreground">
                S
            </span>
            <span className="absolute top-1/2 -right-5 -translate-y-1/2 text-xs font-mono text-muted-foreground">
                E
            </span>
            <span className="absolute top-1/2 -left-5 -translate-y-1/2 text-xs font-mono text-muted-foreground">
                W
            </span>
        </div>
    );
};
