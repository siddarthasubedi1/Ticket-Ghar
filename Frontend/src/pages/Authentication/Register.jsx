import { Link } from "react-router-dom";
import RegisterForm from "../../components/register/RegisterForm";
import AuthShell from "./AuthShell";

export default function Register() {
    return (
        <AuthShell title="Create your account." footer={<>Already registered? <Link to="/login" className="font-semibold text-navy underline">Sign in</Link></>}>
            <h1 className="mb-6 text-3xl font-extrabold">Register</h1>
            <RegisterForm />
        </AuthShell>
    );
}
