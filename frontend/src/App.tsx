import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ApolloProvider } from "@apollo/client/react";
import { apolloClient } from "@/lib/graphql-client";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/components/auth/protected-route";
import Dashboard from "./pages/Dashboard";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Auth from "./pages/Auth";
import NotFound from "./pages/not-found";
import Users from "./pages/users";
import Tenants from "./pages/tenants";
import Admins from "./pages/admins";
import Layouts from "./pages/layouts";
import LayoutBuilder from "./pages/layout-builder";

const queryClient = new QueryClient();

const App = () => (
    <ApolloProvider client={apolloClient}>
        <QueryClientProvider client={queryClient}>
            <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                    <AuthProvider>
                        <Routes>
                            <Route path="/login" element={<Auth />} />
                            <Route
                                path="/"
                                element={
                                    <ProtectedRoute excludeSuperAdmin>
                                        <Dashboard />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/reports"
                                element={
                                    <ProtectedRoute excludeSuperAdmin>
                                        <Reports />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/settings"
                                element={
                                    <ProtectedRoute requireAdmin excludeSuperAdmin>
                                        <Settings />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/users"
                                element={
                                    <ProtectedRoute requireAdmin excludeSuperAdmin>
                                        <Users />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/tenants"
                                element={
                                    <ProtectedRoute requireSuperAdmin>
                                        <Tenants />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/admins"
                                element={
                                    <ProtectedRoute requireSuperAdmin>
                                        <Admins />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/layouts"
                                element={
                                    <ProtectedRoute requireAdmin excludeSuperAdmin>
                                        <Layouts />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/layout-builder"
                                element={
                                    <ProtectedRoute requireAdmin excludeSuperAdmin>
                                        <LayoutBuilder />
                                    </ProtectedRoute>
                                }
                            />
                            <Route path="*" element={<NotFound />} />
                        </Routes>
                    </AuthProvider>
                </BrowserRouter>
            </TooltipProvider>
        </QueryClientProvider>
    </ApolloProvider>
);

export default App;
