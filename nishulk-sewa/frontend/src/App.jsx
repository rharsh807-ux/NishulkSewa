import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { NotificationProvider } from "./context/NotificationContext";
import LiveConnection from "./components/LiveConnection";


// PAGES
import Login from "./pages/Login";
import PublicCases from "./pages/PublicCases";
import ReportCase from "./pages/ReportCase";
import VolunteerDashboard from "./pages/VolunteerDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminCases from "./pages/AdminCases";
import AdminVolunteers from "./pages/AdminVolunteers";
import AdminMap from "./pages/AdminMap";
import AdminShelters from "./pages/AdminShelters";
import ClaimCase from "./pages/ClaimCase";
import AdminClaims from "./pages/AdminClaims";
import PendingClaims from "./pages/PendingClaims";
import VolunteerPerformance from "./pages/VolunteerPerformance";
import MyPerformance from "./pages/MyPerformance";
import VolunteerCases from "./pages/VolunteerCases";
import NearbyCases from "./pages/NearbyCases";
import VolunteerMap from "./pages/VolunteerMap";
import AdminLiveTracking from "./pages/AdminLiveTracking";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import BecomeVolunteer from "./pages/BecomeVolunteer";
import PublicHome from "./pages/PublicHome";
import NgoDashboard from "./pages/ngoDashboard";
import NgoVolunteerDashboard from "./pages/NgoVolunteerDashboard";
import AdminCaseDetails from "./pages/AdminCaseDetails";
import AdminShelterList from "./pages/AdminShelterList";

function App() {

  return (
    <NotificationProvider>
      <BrowserRouter>
        <LiveConnection />

        <Routes>

        {/* HOME */}
        <Route
          path="/"
          element={<PublicHome />}
        />

        {/* LOGIN */}
        <Route
          path="/login"
          element={<Login />}
        />

        {/* PUBLIC CASES */}
        <Route
          path="/cases"
          element={<PublicCases />}
        />

        {/* REPORT */}
        <Route
          path="/report"
          element={<ReportCase />}
        />

        {/* DASHBOARD */}
        <Route
          path="/dashboard"
          element={<VolunteerDashboard />}
        />

        <Route
          path="/admin"
          element={<AdminDashboard />}
        />

        <Route
          path="/ngo"
          element={<NgoDashboard />}
        />

        <Route
          path="/ngo-volunteer"
          element={<NgoVolunteerDashboard />}
        />

        <Route
          path="/admin/users"
          element={<AdminUsers />}
        />

        <Route
          path="/admin/cases"
          element={<AdminCases />}
        />

        <Route
          path="/admin/cases/:id"
          element={<AdminCaseDetails />}
        />

        <Route
          path="/admin/volunteers"
          element={<AdminVolunteers />}
        />

        <Route
          path="/admin/map"
          element={<AdminMap />}
        />

        <Route
          path="/admin/shelters"
          element={<AdminShelters />}
        />

        
        <Route
          path="/claim/:id"
          element={<ClaimCase />}
        />

        <Route
          path="/admin/claims"
          element={<AdminClaims />}
         />

        <Route
          path="/admin/pending-claims"
          element={<PendingClaims />}
         /> 

        <Route
          path="/admin/performance"
          element={<VolunteerPerformance />}
         /> 

         <Route
          path="/my-cases"
          element={<VolunteerCases />}
          />
        
        <Route
          path="/my-performance"
          element={<MyPerformance />}
         /> 

         <Route
          path="/nearby-cases"
          element={<NearbyCases />}
        />

        <Route
          path="/volunteer-map"
          element={<VolunteerMap />}
        />
         
         <Route
          path="/admin-live-tracking"
          element={<AdminLiveTracking />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/become-volunteer"
          element={<BecomeVolunteer />}
        />

        <Route
          path="/public-home"
          element={<PublicHome />}
        />

        <Route
          path="/admin/shelter-list"
          element={<AdminShelterList />}
        />
        
  
          
      </Routes>
      
      </BrowserRouter>
    </NotificationProvider>
  );
}

export default App;