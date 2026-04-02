import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from "@/hooks/use-auth";
import { ParkingCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import { APP_NAME } from "@/utils/app-config";

const loginSchema = z.object({
    username: z.string().trim().min(1, { message: "Username is required" }),
    password: z
        .string()
        .min(6, { message: "Password must be at least 6 characters" }),
});


// COMMENTED OUT: Signup functionality disabled - can be restored if needed in future
// const signupSchema = z
//     .object({
//         username: z
//             .string()
//             .trim()
//             .min(1, { message: "Username is required" })
//             .max(50),
//         password: z
//             .string()
//             .min(6, { message: "Password must be at least 6 characters" }),
//         confirmPassword: z.string(),
//     })
//     .refine((data) => data.password === data.confirmPassword, {
//         message: "Passwords don't match",
//         path: ["confirmPassword"],
//     });

const Auth = () => {
    // const [activeTab, setActiveTab] = useState<"login" | "signup">("login");
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const [loginUsername, setLoginUsername] = useState("");
    const [loginPassword, setLoginPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    // COMMENTED OUT: Signup state variables - can be restored if needed in future
    // const [signupUsername, setSignupUsername] = useState("");
    // const [signupPassword, setSignupPassword] = useState("");
    // const [signupConfirmPassword, setSignupConfirmPassword] = useState("");

    const { signIn, /* signUp, */ user, isSuperAdmin } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
    const appTitle = isSuperAdmin ? APP_NAME : (user?.tenant?.name || APP_NAME);

    useEffect(() => {
        if (user) {
            navigate(isSuperAdmin ? "/tenants" : "/");
        }
    }, [user, isSuperAdmin, navigate]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});

        const result = loginSchema.safeParse({
            username: loginUsername,
            password: loginPassword,
        });
        if (!result.success) {
            const fieldErrors: Record<string, string> = {};
            result.error.errors.forEach((err) => {
                if (err.path[0]) {
                    fieldErrors[err.path[0].toString()] = err.message;
                }
            });
            setErrors(fieldErrors);
            return;
        }

        setLoading(true);
        const { error } = await signIn(loginUsername.trim(), loginPassword.trim());
        setLoading(false);

        if (error) {
            if (error.message.includes("Invalid login credentials")) {
                toast({
                    title: "Login Failed",
                    description: "Invalid email or password. Please try again.",
                    variant: "destructive",
                });
            } else {
                toast({
                    title: "Login Failed",
                    description: error.message,
                    variant: "destructive",
                });
            }
        } else {
            toast({
                title: "Welcome back!",
                description: "You have successfully signed in.",
            });
        }
    };

    // COMMENTED OUT: Signup handler - can be restored if needed in future
    // const handleSignup = async (e: React.FormEvent) => {
    //     e.preventDefault();
    //     setErrors({});

    //     const result = signupSchema.safeParse({
    //         username: signupUsername,
    //         password: signupPassword,
    //         confirmPassword: signupConfirmPassword,
    //     });

    //     if (!result.success) {
    //         const fieldErrors: Record<string, string> = {};
    //         result.error.errors.forEach((err) => {
    //             if (err.path[0]) {
    //                 fieldErrors[err.path[0].toString()] = err.message;
    //             }
    //         });
    //         setErrors(fieldErrors);
    //         return;
    //     }

    //     setLoading(true);
    //     const { error } = await signUp(signupUsername, signupPassword);
    //     setLoading(false);

    //     if (error) {
    //         if (error.message.includes("already registered")) {
    //             toast({
    //                 title: "Account Exists",
    //                 description:
    //                     "This email is already registered. Please sign in instead.",
    //                 variant: "destructive",
    //             });
    //             setActiveTab("login");
    //             setLoginUsername(signupUsername);
    //         } else {
    //             toast({
    //                 title: "Signup Failed",
    //                 description: error.message,
    //                 variant: "destructive",
    //             });
    //         }
    //     } else {
    //         toast({
    //             title: "Account Created!",
    //             description: "You can now sign in with your credentials.",
    //         });
    //         navigate("/");
    //     }
    // };

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
            <div className="w-full max-w-md">
                {/* Logo */}
                <div className="flex items-center justify-center gap-3 mb-8">
                    <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
                        <ParkingCircle className="w-7 h-7 text-primary-foreground" />
                    </div>
                    <div>
                        <h1 className="font-heading font-bold text-2xl">
                            {appTitle}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Parking Management System
                        </p>
                    </div>
                </div>

                <Card className="shadow-card">
                    {/* COMMENTED OUT: Tabs removed since only login is available */}
                    {/* <Tabs
                        value={activeTab}
                        onValueChange={(v) =>
                            setActiveTab(v as "login" | "signup")
                        }
                    > */}
                        <CardHeader>
                            {/* <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="login">Sign In</TabsTrigger>
                                <TabsTrigger value="signup">
                                    Sign Up
                                </TabsTrigger>
                            </TabsList> */}
                        </CardHeader>

                        <CardContent>
                            {/* <TabsContent value="login" className="mt-0"> */}
                                <CardTitle className="text-xl font-heading mb-2">
                                    Welcome back
                                </CardTitle>
                                <CardDescription className="mb-6">
                                    Sign in to manage parking reservations
                                </CardDescription>

                                <form
                                    onSubmit={handleLogin}
                                    className="space-y-4"
                                >
                                    <div className="space-y-2">
                                        <Label htmlFor="login-username">
                                            Username
                                        </Label>
                                        <Input
                                            id="login-username"
                                            type="text"
                                            placeholder="admin"
                                            value={loginUsername}
                                            onChange={(e) =>
                                                setLoginUsername(e.target.value)
                                            }
                                            disabled={loading}
                                        />
                                        {errors.username && (
                                            <p className="text-sm text-destructive">
                                                {errors.username}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="login-password">
                                            Password
                                        </Label>
                                        <div className="relative">
                                            <Input
                                                id="login-password"
                                                type={showPassword ? "text" : "password"}
                                                placeholder="••••••••"
                                                value={loginPassword}
                                                onChange={(e) =>
                                                    setLoginPassword(e.target.value)
                                                }
                                                disabled={loading}
                                                className="pr-10"
                                            />
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                                onClick={() => setShowPassword(!showPassword)}
                                            >
                                                {showPassword ? (
                                                    <Eye className="h-4 w-4 text-muted-foreground" />
                                                ) : (
                                                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                                                )}
                                                <span className="sr-only">
                                                    {showPassword ? "Hide password" : "Show password"}
                                                </span>
                                            </Button>
                                        </div>
                                        {errors.password && (
                                            <p className="text-sm text-destructive">
                                                {errors.password}
                                            </p>
                                        )}
                                    </div>

                                    <Button
                                        type="submit"
                                        className="w-full"
                                        disabled={loading}
                                    >
                                        {loading ? (
                                            <>
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                Signing in...
                                            </>
                                        ) : (
                                            "Sign In"
                                        )}
                                    </Button>
                                </form>
                            {/* </TabsContent> */}

                            {/* COMMENTED OUT: Signup tab content - can be restored if needed in future */}
                            {/* <TabsContent value="signup" className="mt-0">
                                <CardTitle className="text-xl font-heading mb-2">
                                    Create account
                                </CardTitle>
                                <CardDescription className="mb-6">
                                    Register as a new staff member
                                </CardDescription>

                                <form
                                    onSubmit={handleSignup}
                                    className="space-y-4"
                                >
                                    <div className="space-y-2">
                                        <Label htmlFor="signup-username">
                                            Username
                                        </Label>
                                        <Input
                                            id="signup-username"
                                            placeholder="username"
                                            value={signupUsername}
                                            onChange={(e) =>
                                                setSignupUsername(
                                                    e.target.value
                                                )
                                            }
                                            disabled={loading}
                                        />
                                        {errors.username && (
                                            <p className="text-sm text-destructive">
                                                {errors.username}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="signup-password">
                                            Password
                                        </Label>
                                        <Input
                                            id="signup-password"
                                            type="password"
                                            placeholder="••••••••"
                                            value={signupPassword}
                                            onChange={(e) =>
                                                setSignupPassword(
                                                    e.target.value
                                                )
                                            }
                                            disabled={loading}
                                        />
                                        {errors.password && (
                                            <p className="text-sm text-destructive">
                                                {errors.password}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="signup-confirm">
                                            Confirm Password
                                        </Label>
                                        <Input
                                            id="signup-confirm"
                                            type="password"
                                            placeholder="••••••••"
                                            value={signupConfirmPassword}
                                            onChange={(e) =>
                                                setSignupConfirmPassword(
                                                    e.target.value
                                                )
                                            }
                                            disabled={loading}
                                        />
                                        {errors.confirmPassword && (
                                            <p className="text-sm text-destructive">
                                                {errors.confirmPassword}
                                            </p>
                                        )}
                                    </div>

                                    <Button
                                        type="submit"
                                        className="w-full"
                                        disabled={loading}
                                    >
                                        {loading ? (
                                            <>
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                Creating account...
                                            </>
                                        ) : (
                                            "Create Account"
                                        )}
                                    </Button>
                                </form>
                            </TabsContent> */}
                        </CardContent>
                    {/* </Tabs> */}
                </Card>

                {/* COMMENTED OUT: Signup info text - can be restored if needed in future */}
                {/* <p className="text-center text-sm text-muted-foreground mt-4">
                    New staff members are assigned the Front Desk role by
                    default.
                    <br />
                    Contact a manager to upgrade permissions.
                </p> */}
            </div>
        </div>
    );
};

export default Auth;
