import {
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";

const AuthContext = createContext<{
    user: any;
    isAuthenticated: boolean;
    loading: boolean;
    login: (username: string, password: string) => Promise<any>;
    logout: () => Promise<void>;
    checkSession: () => Promise<void>;
} | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        checkSession();
    }, []);

    async function checkSession() {
        // try {
        //     const response = await fetch("/api/auth/me", {
        //         credentials: "include",
        //     });
        //
        //     if (response.ok) {
        //         const data = await response.json();
        //         setUser(data);
        //     } else {
        //         setUser(null);
        //     }
        // } catch (error) {
        //     console.error("Auth check failed:", error);
        //     setUser(null);
        // } finally {
        //     setLoading(false);
        // }
    }

    async function login(username: string, password: string) {
        // const response = await fetch("/api/auth/login", {
        //     method: "POST",
        //     headers: {
        //         "Content-Type": "application/json",
        //     },
        //     credentials: "include",
        //     body: JSON.stringify({
        //         username,
        //         password,
        //     }),
        // });
        //
        // if (!response.ok) {
        //     throw new Error("Invalid username or password");
        // }

        // const data = await response.json();
        // setUser(data);
        //
        // return data;
    }

    async function logout() {
        try {
            await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "include",
            });
        } finally {
            setUser(null);
        }
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: !!user,
                loading,
                login,
                logout,
                checkSession,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
}