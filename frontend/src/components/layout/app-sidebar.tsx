import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
    LayoutDashboard,
    FileText,
    Settings,
    ParkingCircle,
    LogOut,
    Shield,
    Users,
    X,
    LayoutGrid,
} from "lucide-react";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from "@/hooks/use-auth";
import { APP_NAME } from "@/utils/app-config";

interface AppSidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

export function AppSidebar({ isOpen, onClose }: AppSidebarProps) {
    const { user, role, isAdmin, isSuperAdmin, signOut } = useAuth();

    const navItems = [
        {
            label: "Dashboard",
            path: "/",
            icon: LayoutDashboard,
            requireAdmin: false,
            requireSuperAdmin: false,
            hideSuperAdmin: true, 
        },
        {
            label: "Reports",
            path: "/reports",
            icon: FileText,
            requireAdmin: false,
            requireSuperAdmin: false,
            hideSuperAdmin: true,
        },
        { 
            label: "Tenants", 
            path: "/tenants", 
            icon: Shield, 
            requireAdmin: false,
            requireSuperAdmin: true,
            hideSuperAdmin: false,
        },
        { 
            label: "Admins", 
            path: "/admins", 
            icon: Users, 
            requireAdmin: false,
            requireSuperAdmin: true,
            hideSuperAdmin: false,
        },
        { 
            label: "Users", 
            path: "/users", 
            icon: Users, 
            requireAdmin: true,
            requireSuperAdmin: false,
            hideSuperAdmin: true,
        },
        { 
            label: "Layouts", 
            path: "/layouts", 
            icon: LayoutGrid, 
            requireAdmin: true,
            requireSuperAdmin: false,
            hideSuperAdmin: true,
        },
        {
            label: "Settings",
            path: "/settings",
            icon: Settings,
            requireAdmin: true,
            requireSuperAdmin: false,
            hideSuperAdmin: true, 
        },
    ];

    const handleSignOut = async () => {
        await signOut();
    };

    const displayName = user?.name || user?.username || "User";
    const roleLabel = role === "SUPER_ADMIN" ? "Super Admin" : role === "ADMIN" ? "Admin" : "Front Desk";
    const appTitle = isSuperAdmin ? APP_NAME : (user?.tenant?.name || APP_NAME);

    return (
        <aside
            className={cn(
                "w-64 h-screen bg-sidebar text-sidebar-foreground flex flex-col fixed left-0 top-0 z-40 transition-transform duration-300 ease-in-out",
                "lg:translate-x-0",
                isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
            )}
        >
            {/* Logo */}
            <div className="p-6 border-b border-sidebar-border flex-shrink-0 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-sidebar-accent rounded-lg flex items-center justify-center">
                        <ParkingCircle className="w-6 h-6 text-sidebar-ring" />
                    </div>
                    <div>
                        <h1 className="font-heading font-bold text-lg leading-tight">
                            {appTitle}
                        </h1>
                        <p className="text-xs text-sidebar-foreground/70">
                            Parking Manager
                        </p>
                    </div>
                </div>
                <Button
                    variant="ghost"
                    size="icon"
                    className="lg:hidden hover:bg-sidebar-accent"
                    onClick={onClose}
                >
                    <X className="w-5 h-5" />
                </Button>
            </div>

            {/* Navigation - Scrollable */}
            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                {navItems.map(({ label, path, icon: Icon, requireAdmin, requireSuperAdmin, hideSuperAdmin }) => {
                    if (hideSuperAdmin && isSuperAdmin) return null;
                    if (requireSuperAdmin && !isSuperAdmin) return null;
                    if (requireAdmin && !isAdmin) return null;

                    return (
                        <NavLink
                            key={path}
                            to={path}
                            onClick={onClose}
                            className={({ isActive }) =>
                                cn(
                                    "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
                                    "hover:bg-sidebar-accent",
                                    isActive
                                        ? "bg-sidebar-accent text-sidebar-ring font-medium"
                                        : "text-sidebar-foreground/80"
                                )
                            }
                        >
                            <Icon className="w-5 h-5" />
                            <span>{label}</span>
                            {(requireAdmin || requireSuperAdmin) && (
                                <Shield className="w-3 h-3 ml-auto opacity-50" />
                            )}
                        </NavLink>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-sidebar-border flex-shrink-0">
                <div className="flex items-center gap-3 mb-4 px-2">
                    <div className="w-8 h-8 bg-sidebar-accent rounded-full flex items-center justify-center">
                        <span className="text-xs font-semibold">
                            {displayName.charAt(0).toUpperCase()}
                        </span>
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                            {displayName}
                        </p>
                        <Badge
                            variant="secondary"
                            className={cn(
                                "text-xs",
                                isAdmin
                                    ? "bg-sidebar-ring/20 text-sidebar-ring"
                                    : "bg-sidebar-accent text-sidebar-foreground/70"
                            )}
                        >
                            {roleLabel}
                        </Badge>
                    </div>
                </div>
                <Button
                    variant="ghost"
                    className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                    onClick={handleSignOut}
                >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                </Button>
            </div>
        </aside>
    );
}
