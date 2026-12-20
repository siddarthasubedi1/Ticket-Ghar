import { Navigate, Outlet, useLocation } from "react-router-dom";
import { homeFor, useAuth } from "../../context/AuthContext";
import { PageLoader } from "../ui/kit";

/** UI-only gate. The API enforces every permission again on the server. */
export function RequireAuth({ roles }) {
    const { user, ready } = useAuth();
    const location = useLocation();
    if (!ready) return <PageLoader />;
    if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    // Temporary-password users may only reach the change-password page.
    if (user.must_change_password && location.pathname !== "/change-password") return <Navigate to="/change-password" replace />;
    if (roles && !roles.includes(user.role)) return <Navigate to="/forbidden" replace />;
    return <Outlet />;
}

export function GuestOnly() {
    const { user, ready } = useAuth();
    if (!ready) return <PageLoader />;
    return user ? <Navigate to={homeFor(user)} replace /> : <Outlet />;
}
