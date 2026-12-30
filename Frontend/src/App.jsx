import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Outlet, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { GuestOnly, RequireAuth } from "./components/auth/Guards";
import { PageLoader } from "./components/ui/kit";
import Footer from "./components/common/Footer";
import Navbar from "./components/common/Navbar";
import AppExtras, { PageFade } from "./components/common/AppExtras";
import Home from "./pages/Home";
import About from "./pages/About";
import Buses from "./pages/Buses";
import Flights from "./pages/Flights";
import Travel from "./pages/Travel";
import CableCar from "./pages/CableCar";
import Paragliding from "./pages/Paragliding";
import Register from "./pages/Authentication/Register";
import Login from "./pages/Authentication/Login";
import { AcceptInvite, ChangePassword, ForgotPassword, ResetPassword } from "./pages/Authentication/AccountFlows";
import Contact from "./pages/Contact";
import MyBookings from "./pages/MyBookings";
import BookingDetail from "./pages/BookingDetail";
import Checkout from "./pages/Checkout";
import PaymentResult from "./pages/PaymentResult";
import SeatSelection from "./pages/SeatSelection";
import Profile from "./pages/Profile";
import Staff from "./pages/Staff";
import { ActivityDetail, PackageDetail } from "./pages/ServiceDetail";
import { Forbidden, NotFound } from "./pages/NotFound";

// The company dashboard is loaded on demand so public visitors never download it.
const CompanyLayout = lazy(() => import("./layouts/CompanyLayout"));
const Overview = lazy(() => import("./pages/company/Overview"));
const Vehicles = lazy(() => import("./pages/company/Vehicles").then((m) => ({ default: m.Vehicles })));
const VehicleDetail = lazy(() => import("./pages/company/Vehicles").then((m) => ({ default: m.VehicleDetail })));
const Trips = lazy(() => import("./pages/company/Trips").then((m) => ({ default: m.Trips })));
const TripSeats = lazy(() => import("./pages/company/Trips").then((m) => ({ default: m.TripSeats })));
const CompanyBookings = lazy(() => import("./pages/company/Bookings"));
const Capacity = lazy(() => import("./pages/company/More").then((m) => ({ default: m.Capacity })));
const Requests = lazy(() => import("./pages/company/Requests"));
const Customers = lazy(() => import("./pages/company/More").then((m) => ({ default: m.Customers })));
const Revenue = lazy(() => import("./pages/company/More").then((m) => ({ default: m.Revenue })));
const Reviews = lazy(() => import("./pages/company/More").then((m) => ({ default: m.Reviews })));
const CompanyProfile = lazy(() => import("./pages/company/More").then((m) => ({ default: m.CompanyProfile })));

const PublicLayout = () => (
    <div className="public-shell flex min-h-screen flex-col font-sans">
        <Navbar />
        <main className="flex-1"><PageFade><Outlet /></PageFade></main>
        <Footer />
        <AppExtras />
    </div>
);

const App = () => (
    <Router>
        <AuthProvider>
            <Suspense fallback={<PageLoader />}>
                <Routes>
                    <Route element={<PublicLayout />}>
                        <Route path="/" element={<Home />} />
                        <Route path="/buses" element={<Buses />} />
                        <Route path="/buses/:tripId" element={<SeatSelection />} />
                        <Route path="/flights" element={<Flights />} />
                        <Route path="/flights/:tripId" element={<SeatSelection />} />
                        <Route path="/cable-car" element={<CableCar />} />
                        <Route path="/cable-car/:id" element={<ActivityDetail />} />
                        <Route path="/paragliding" element={<Paragliding />} />
                        <Route path="/paragliding/:id" element={<ActivityDetail />} />
                        <Route path="/travel" element={<Travel />} />
                        <Route path="/travel/:id" element={<PackageDetail />} />
                        <Route path="/about" element={<About />} />
                        <Route path="/contact" element={<Contact />} />
                        <Route path="/forgot-password" element={<ForgotPassword />} />
                        <Route path="/reset-password" element={<ResetPassword />} />
                        <Route path="/accept-invite" element={<AcceptInvite />} />
                        <Route path="/forbidden" element={<Forbidden />} />
                        <Route element={<GuestOnly />}>
                            <Route path="/register" element={<Register />} />
                            <Route path="/login" element={<Login />} />
                        </Route>
                        <Route element={<RequireAuth />}>
                            <Route path="/change-password" element={<ChangePassword />} />
                            <Route path="/profile" element={<Profile />} />
                            <Route path="/booking" element={<MyBookings />} />
                            <Route path="/booking/:code" element={<BookingDetail />} />
                            <Route path="/checkout/:code" element={<Checkout />} />
                            <Route path="/payment/result/:reference" element={<PaymentResult />} />
                        </Route>
                        <Route element={<RequireAuth roles={["ADMIN"]} />}>
                            <Route path="/staff" element={<Staff />} />
                        </Route>
                        <Route path="*" element={<NotFound />} />
                    </Route>
                    <Route element={<RequireAuth roles={["COMPANY"]} />}>
                        <Route path="/company" element={<CompanyLayout />}>
                            <Route index element={<Overview />} />
                            <Route path="vehicles" element={<Vehicles />} />
                            <Route path="vehicles/:id" element={<VehicleDetail />} />
                            <Route path="trips" element={<Trips />} />
                            <Route path="trips/:id" element={<TripSeats />} />
                            <Route path="capacity" element={<Capacity />} />
                            <Route path="requests" element={<Requests />} />
                            <Route path="bookings" element={<CompanyBookings />} />
                            <Route path="customers" element={<Customers />} />
                            <Route path="revenue" element={<Revenue />} />
                            <Route path="reviews" element={<Reviews />} />
                            <Route path="profile" element={<CompanyProfile />} />
                        </Route>
                    </Route>
                </Routes>
            </Suspense>
        </AuthProvider>
    </Router>
);

export default App;