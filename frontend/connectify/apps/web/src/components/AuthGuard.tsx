import {Navigate, Outlet, useLocation} from "react-router";
import {useAuth} from "@/context/AuthProvider.tsx";

export default function AuthGuard() {
    const { isAuthenticated, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <div>Loading...</div>;
    }

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location }}
            />
        );
    }

    return <Outlet />;
}