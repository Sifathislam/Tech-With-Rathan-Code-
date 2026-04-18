import { useState } from "react";
import {
  Navigate,
  Route,
  BrowserRouter as Router,
  Routes,
} from "react-router-dom";
import { ToastContainer } from "react-toastify";
import CheckoutLive from "../components/LIveClassLandingPage/CheckoutLive";
import Home from "../components/Main";
import MyProfile from "../components/MyProfile";
import OrderFailure from "../components/OrderFailure";
import OrderHistory from "../components/OrderHistory";
import OrderSuccess from "../components/OrderSuccess";
import Reviews from "../components/Reviews";
import SingleOrderDetails from "../components/SingleOrderDetails";
import { default as Certificate } from "../components/studentdashboard/Certificate";
import Dashboard from "../components/studentdashboard/Dashboard";
import MyCourses from "../components/studentdashboard/MyCourses";
import StudentDashboard from "../components/studentdashboard/StudentDashboard";
import UserSubscription from "../components/studentdashboard/userSubscription";
import UserSubscriptionHistory from "../components/studentdashboard/userSubscriptionHistory";
import PendingActivation from "../components/subscription/PendingActivation";
import useAnalytics from "../hooks/useAnalytics";
import MainLayout from "../layouts/MainLayout";
import CancellationRefundPolicy from "../pages/Cancellation-refund-policy";
import Checkout from "../pages/Checkout";
import ClientLanding from "../pages/ClientLandingPage";
import ContactUs from "../pages/ContactUs";
import CourseDetail from "../pages/CourseDetail";
import Courses from "../pages/Courses";
import ForgetPassword from "../pages/ForgetPassword";
import Lesson from "../pages/Lesson";
import LiveClass from "../pages/LIveClasses";
import Login from "../pages/Login";
import PrivacyPolicy from "../pages/PrivacyPolicy";
import Register from "../pages/Register";
import ResetPassword from "../pages/ResetPassword";
import Roadmap from "../pages/Roadmap";
import Subscription from "../pages/Subscription";
import TermsAndConditions from "../pages/TermsAndConditions";
import PrivateRoutes from "./PrivateRoute";
import LiveClassSuccess from "../components/LIveClassLandingPage/LiveClassSuccess";
import FailureLiveClass from "../components/LIveClassLandingPage/FailureLiveClass";
import LiveClassTab from "../components/studentdashboard/LiveClass";
import LiveClassOrderHistory from "../components/studentdashboard/LiveClassHistory";
import LiveClassView from "../components/studentdashboard/LiveClassView";
import LiveClassRecordingPlayer from "../components/studentdashboard/LiveClassRecordingPlayer";

function AnalyticsWrapper() {
  useAnalytics();
  return null;
}
function Routing() {
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );

  return (
    <>
      <Router>
        <AnalyticsWrapper />
        <Routes>
          <Route
            path="/login"
            element={isLoggedIn ? <Navigate to="/" /> : <Login />}
          />
          <Route
            path="/forget/password"
            element={isLoggedIn ? <Navigate to="/" /> : <ForgetPassword />}
          />
          <Route
            path="/reset/password"
            element={isLoggedIn ? <Navigate to="/" /> : <ResetPassword />}
          />
          <Route path="/register" element={<Register />} />
          <Route path="/lesson/:slug/" element={<Lesson />} />
          <Route
            path="/lesson/:slug/:sectionUUID/:lessonUUID/"
            element={<Lesson />}
          />

          <Route path="/" element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/courses/:slug" element={<CourseDetail />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route element={<PrivateRoutes />}>
              <Route path="/order/success" element={<OrderSuccess />} />
              <Route path="/order/failure" element={<OrderFailure />} />
              <Route
                path="/dashboard/"
                element={
                  <StudentDashboard>
                    <Dashboard />
                  </StudentDashboard>
                }
              />
              <Route
                path="/enrolled-courses/"
                element={
                  <StudentDashboard>
                    <MyCourses />
                  </StudentDashboard>
                }
              />
              <Route
                path="/my-profile/"
                element={
                  <StudentDashboard>
                    <MyProfile />
                  </StudentDashboard>
                }
              />
              <Route
                path="/live-class/"
                element={
                  <StudentDashboard>
                    <LiveClassTab />
                  </StudentDashboard>
                }
              />
              <Route
                path="/live-class/view/"
                element={
                  <StudentDashboard>
                    <LiveClassView />
                  </StudentDashboard>
                }
              />
              <Route
                path="/live-class/order/history/"
                element={
                  <StudentDashboard>
                    <LiveClassOrderHistory />
                  </StudentDashboard>
                }
              />
              <Route
                path="/order-history/"
                element={
                  <StudentDashboard>
                    <OrderHistory />
                  </StudentDashboard>
                }
              />
              <Route
                path="/order/details/:id"
                element={
                  <StudentDashboard>
                    <SingleOrderDetails />
                  </StudentDashboard>
                }
              />
              {/* <Route
                path="/question-answer/"
                element={
                  <StudentDashboard>
                    <ComingSoon />
                  </StudentDashboard>
                }
              /> */}
              <Route
                path="/certificate-download/"
                element={
                  <StudentDashboard>
                    <Certificate />
                  </StudentDashboard>
                }
              />
              <Route
                path="/subscription/history"
                element={
                  <StudentDashboard>
                    <UserSubscriptionHistory />
                  </StudentDashboard>
                }
              />
              <Route
                path="/subscription"
                element={
                  <StudentDashboard>
                    <UserSubscription />
                  </StudentDashboard>
                }
              />
            </Route>
            <Route path="/pending-activation" element={<PendingActivation />} />
            <Route
              path="/terms-and-conditions"
              element={<TermsAndConditions />}
            />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route
              path="/cancellation-refund-policy"
              element={<CancellationRefundPolicy />}
            />
            <Route path="/contact" element={<ContactUs />} />
            <Route path="/course-reviews" element={<Reviews />} />
            <Route path="/subscribe" element={<Subscription />} />
            <Route path="/services" element={<ClientLanding />} />
            <Route path="/roadmap" element={<Roadmap />} />
            <Route path="/django-live" element={<LiveClass />} />
            <Route path="/django-live/join" element={<CheckoutLive />} />
            <Route path="/django-live/enroll/success" element={<LiveClassSuccess />} />
            <Route path="/django-live/enroll/failed" element={<FailureLiveClass />} />
            <Route path="/live-classes/recording/:lessonId" element={<LiveClassRecordingPlayer />}/>
            </Route>
        </Routes>
      </Router>

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
    </>
  );
}

export default Routing;
