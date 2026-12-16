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

const App = () => {
  return (
    <Router>
      <div className="flex flex-col  min-h-screen bg-[#f6ecd7] ">
        <div className='ml-8 mr-4 mt-4'>


          < Navbar />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/buses" element={<Buses />} />
              <Route path="/flights" element={<Flights />} />
              <Route path="/cable-car" element={<CableCar />} />
              <Route path='/paragliding' element={<Paragliding />} />
              <Route path="/travel" element={<Travel />} />
              <Route path="/about" element={<About />} />
              <Route path='/register' element={<Register />} />
              <Route path='/login' element={<Login />} />
              <Route path='/contact' element={<Contact />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </div>
    </Router>
  )
}

export default App