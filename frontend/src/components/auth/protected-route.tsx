import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
    children: ReactNode;
    requireAdmin?: boolean;
    requireSuperAdmin?: boolean;
    excludeSuperAdmin?: boolean;
}

export function ProtectedRoute({
    children ,
    requireAdmin = false,
    requireSuperAdmin = false,
    excludeSuperAdmin = false,
}: ProtectedRouteProps) {
    const { user, loading, isAdmin, isSuperAdmin } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    <p className="text-muted-foreground">Loading...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (excludeSuperAdmin && isSuperAdmin) {
        return <Navigate to="/tenants" replace />;
    }

    if (requireSuperAdmin && !isSuperAdmin) {
        return <Navigate to="/" replace />;
    }

    if (requireAdmin && !isAdmin) {
        return <Navigate to="/" replace />;
    }

    return <>{children}</>;
}
