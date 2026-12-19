import { Link } from "react-router-dom";

export default function MyBookings() {
  return (
    <div className="page max-w-xl text-center">
      <h1 className="text-3xl font-extrabold">My bookings</h1>
      <p className="my-4">You have no bookings yet.</p>
      <Link to="/buses" className="font-semibold text-orange-700 underline">Find a bus</Link>
    </div>
  );
}
