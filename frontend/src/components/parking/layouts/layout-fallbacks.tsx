import { LayoutGrid, AlertTriangle } from "lucide-react";

/** Shown when the tenant has no configured/active layout. */
export const NoLayout = () => (
    <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
            <LayoutGrid className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Layout Configured</h3>
            <p className="text-muted-foreground">
                Please contact your administrator to set up a parking layout.
            </p>
        </div>
    </div>
);

interface UnsupportedLayoutProps {
    reason?: string;
}

/**
 * Controlled fallback for a layout the renderer cannot draw — unknown type,
 * unsupported schema version, or malformed configuration. Keeps a bad layout
 * from crashing the whole dashboard.
 */
export const UnsupportedLayout = ({ reason }: UnsupportedLayoutProps) => (
    <div
        className="flex items-center justify-center min-h-[400px]"
        role="alert"
        data-testid="unsupported-layout"
    >
        <div className="text-center max-w-md">
            <AlertTriangle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Layout cannot be displayed</h3>
            <p className="text-muted-foreground">
                {reason ??
                    "This parking layout uses a format this version cannot render. Please contact your administrator."}
            </p>
        </div>
    </div>
);
