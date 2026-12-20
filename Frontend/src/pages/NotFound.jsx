import { Link } from "react-router-dom";

export const NotFound = () => (
    <div className="page max-w-xl text-center">
        <p className="text-6xl font-extrabold text-brand">404</p>
        <h1 className="mt-2 text-3xl font-extrabold">Page not found</h1>
        <p className="mt-2 text-slate-600">The page you are looking for does not exist or has moved.</p>
        <Link to="/" className="btn mt-6">Back to home</Link>
    </div>
);

export const Forbidden = () => (
    <div className="page max-w-xl text-center">
        <p className="text-6xl font-extrabold text-brand">403</p>
        <h1 className="mt-2 text-3xl font-extrabold">You don’t have access</h1>
        <p className="mt-2 text-slate-600">This area is for a different type of account.</p>
        <Link to="/" className="btn mt-6">Back to home</Link>
    </div>
);
