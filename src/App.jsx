import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

const Landing = lazy(() => import("./pages/Landing"));
const UserLogin = lazy(() => import("./pages/UserLogin"));
const Forgot = lazy(() => import("./pages/Forgot"));
const UserDash = lazy(() => import("./pages/Userdash"));
const Lots = lazy(() => import("./pages/Lots"));
const Guides = lazy(() => import("./pages/Guides"));
const Profile = lazy(() => import("./pages/Profile"));
const Register = lazy(() => import("./pages/Register"));
const Techniques = lazy(() => import("./pages/Techniques"));
const UserMarket = lazy(() => import("./pages/UserUI/Usermarket"));
const UserFarms = lazy(() => import("./pages/UserUI/UserFarms"));
const UserGuides = lazy(() => import("./pages/UserUI/UserGuides"));
const UserTechniques = lazy(() => import("./pages/UserUI/UserTechniques"));
const UserProfile = lazy(() => import("./pages/UserUI/UserProfile"));
const ManualGuide = lazy(() => import("./pages/ManualGuide"));

function RequireSession({ children }) {
  return localStorage.getItem("user_uid")
    ? children
    : <Navigate to="/" replace />;
}


function App() {
  return (
    <>
      <Router>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/userlogin" element={<UserLogin />} />
            <Route path="/forgot" element={<Forgot />} />
            <Route path="/userdash" element={<UserDash />} />
            <Route path="/lots" element={<RequireSession><Lots /></RequireSession>} />
            <Route path="/guides" element={<Guides />} />
            <Route path="/profile" element={<RequireSession><Profile /></RequireSession>} />
            <Route path="/register" element={<Register />} />
            <Route path="/techniques" element={<Techniques />} />
            <Route path="/usermarket" element={<UserMarket />} />
            <Route path="/userfarms" element={<UserFarms />} />
            <Route path="/userguide" element={<UserGuides />} />
            <Route path="/usertechniques" element={<UserTechniques />} />
            <Route path="/userprofile" element={<UserProfile />} />
            <Route path="/crop-records" element={<Navigate to="/lots" replace />} />
            <Route path="/manual-guide" element={<RequireSession><ManualGuide /></RequireSession>} />

          </Routes>
        </Suspense>
      </Router>
    </>
  );
}

export default App;
