import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useMutation } from "@apollo/client/react";
import { LOGIN } from "@/graphql/mutations";
import { Role, User, AuthPayload } from "@/types/graphql-types";

interface AuthContextType {
    user: User | null;
    role: Role | null;
    loading: boolean;
    signIn: (
        username: string,
        password: string
    ) => Promise<{ error: Error | null }>;
    signOut: () => Promise<void>;
    isAdmin: boolean;
    isFrontDesk: boolean;
    isSuperAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [role, setRole] = useState<Role | null>(null);
    const [loading, setLoading] = useState(true);

    const [loginMutation] = useMutation<{ login: AuthPayload }>(LOGIN);

    useEffect(() => {
        const token = localStorage.getItem("authToken");
        const userData = localStorage.getItem("user");

        if (token && userData) {
            try {
                const parsedUser = JSON.parse(userData) as User;
                setUser(parsedUser);
                setRole(parsedUser.role);
            } catch (error) {
                console.error("Failed to parse user data:", error);
                localStorage.removeItem("authToken");
                localStorage.removeItem("user");
            }
        }

        setLoading(false);
    }, []);

    const signIn = async (username: string, password: string) => {
        try {
            const { data } = await loginMutation({
                variables: { username, password },
            });

            if (data?.login) {
                const { token, user: loggedInUser } = data.login;

                // Store token, user data, and tenant code
                localStorage.setItem("authToken", token);
                localStorage.setItem("user", JSON.stringify(loggedInUser));
                localStorage.setItem("tenantCode", loggedInUser.tenant.registration_code);

                setUser(loggedInUser);
                setRole(loggedInUser.role);

                return { error: null };
            }

            return { error: new Error("Login failed") };
        } catch (error) {
            console.error("Login error:", error);
            return { error: error as Error };
        }
    };

    const signOut = async () => {
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");
        localStorage.removeItem("tenantCode");
        setUser(null);
        setRole(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                role,
                loading,
                signIn,
                signOut,
                isAdmin: role === Role.ADMIN,
                isFrontDesk: role === Role.FRONT_DESK,
                isSuperAdmin: role === Role.SUPER_ADMIN,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
