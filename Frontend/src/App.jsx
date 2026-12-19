import { BrowserRouter as Router, Route, Routes } from 'react-router-dom'
import Footer from './components/common/Footer'
import Navbar from './components/common/Navbar'
import Home from './pages/Home'
import About from './pages/About'
import Buses from './pages/Buses'
import Flights from './pages/Flights'
import Travel from './pages/Travel'
import CableCar from './pages/CableCar'
import Paragliding from './pages/Paragliding'
import Register from './pages/Authentication/Register'
import Login from './pages/Authentication/Login'
import Contact from './pages/Contact'
import MyBookings from './pages/MyBookings'
import SeatSelection from './pages/SeatSelection'

const App = () => (
  <Router>
    <div className="flex min-h-screen flex-col bg-[#f9f6f1] font-sans">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/buses" element={<Buses />} />
          <Route path="/buses/:tripId" element={<SeatSelection />} />
          <Route path="/flights" element={<Flights />} />
          <Route path="/cable-car" element={<CableCar />} />
          <Route path="/paragliding" element={<Paragliding />} />
          <Route path="/travel" element={<Travel />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/booking" element={<MyBookings />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </main>
      <Footer />
    </div>
  </Router>
)

export default App
