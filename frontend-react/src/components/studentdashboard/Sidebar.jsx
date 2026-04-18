import { Offcanvas } from "bootstrap";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";
import live_circle from "/assets/images/Red_circle.gif";

const Sidebar = () => {
  const location = useLocation();
  const isActive = (path) => location.pathname === path;

  //*  =============== Logout Function start ======================
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );
  const handleLogout = async () => {
    const refreshToken = localStorage.getItem("refreshToken");
    const accessToken = localStorage.getItem("accessToken");

    if (!accessToken) {
      navigate("/login");
      return;
    }

    try {
      const response = await axiosInstance.post("/logout/", {
        refresh_token: refreshToken,
      });
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");

      delete axiosInstance.defaults.headers.common["Authorization"];
      setIsLoggedIn(false);
      navigate("/");
      window.location.reload();
    } catch (error) {
      if (error.response) {
        if (error.response.status === 401) {
          // Clear tokens anyway if the session is already invalid
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
          delete axiosInstance.defaults.headers.common["Authorization"];
          setIsLoggedIn(false);
          navigate("/login");
        }
      } else if (error.request) {
        // console.log(error.request);
      } else {
        // console.log("Error:", error.message);
      }
    }
  };

  const closeSidebar = () => {
    const sidebar = document.getElementById("offcanvasSidebar");
    const bsOffcanvas = Offcanvas.getInstance(sidebar);
    if (bsOffcanvas) {
      bsOffcanvas.hide();

      sidebar.addEventListener(
        "hidden.bs.offcanvas",
        () => {
          const backdrops = document.querySelectorAll(".offcanvas-backdrop");
          backdrops.forEach((b) => b.remove());
          document.body.classList.remove("modal-open");
          document.body.style.overflow = "";
          document.body.style.paddingRight = "";
        },
        { once: true }
      );
    }
  };

  //*  =============== Logout Function End ======================

  return (
    <>
      <div className="col-xl-3">
        {/* Responsive offcanvas body START */}
        <div
          className="offcanvas-xl offcanvas-end"
          tabIndex={-1}
          id="offcanvasSidebar"
        >
          {/* Offcanvas header */}
          <div className="offcanvas-header bg-light">
            <h5 className="offcanvas-title" id="offcanvasNavbarLabel">
              My profile
            </h5>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="offcanvas"
              data-bs-target="#offcanvasSidebar"
              aria-label="Close"
            />
          </div>
          {/* Offcanvas body */}
          <div className="offcanvas-body p-3 p-xl-0">
            <div className="bg-dark border rounded-3 p-3 w-100">
              {/* Dashboard menu */}
              <div className="list-group list-group-dark list-group-borderless collapse-list">
                <Link
                  className={`list-group-item mb-3 ${
                    isActive("/dashboard/") ? "active" : ""
                  }`}
                  to={"/dashboard/"}
                  onClick={closeSidebar}
                >
                  <i className="bi bi-ui-checks-grid fa-fw me-2" />
                  Dashboard
                </Link>
                <Link
                  className={`list-group-item mb-3 ${
                    isActive("/my-profile/") ? "active" : ""
                  }`}
                  to={"/my-profile/"}
                  onClick={closeSidebar}
                >
                  <i className="bi bi-person-lines-fill fa-fw me-2" />
                  My Profile
                </Link>
                <Link
                  className={`list-group-item mb-3 ${
                    isActive("/enrolled-courses/") ? "active" : ""
                  }`}
                  to={"/enrolled-courses/"}
                  onClick={closeSidebar}
                >
                  <i className="bi bi-basket fa-fw me-2" />
                  Enrolled Courses
                </Link>
                <Link
                  className={`list-group-item mb-3 ${
                    window.location.pathname.startsWith("/subscription/")
                      ? "active"
                      : ""
                  }`}
                  to="/subscription/"
                  onClick={closeSidebar}
                >
                  <i className="bi bi-credit-card fa-fw me-2" />
                  Subscription
                </Link>
                <Link
                  className={`list-group-item mb-3 d-flex align-items-center gap-2 ${
                    location.pathname.startsWith("/live-class") ? "active" : ""
                  }`}
                  to="/live-class"
                  onClick={closeSidebar}
                >
                  <img src={live_circle} alt="Live" className="live-icon" />
                  <span>Live Classes</span>
                </Link>
                <Link
                  className={`list-group-item mb-3 ${
                    isActive("/order-history/") ? "active" : ""
                  } ${
                    window.location.pathname.startsWith("/order/details/")
                      ? "active"
                      : ""
                  }`}
                  to={"/order-history/"}
                  onClick={closeSidebar}
                >
                  <i className="bi bi-cart3 fa-fw me-2" />
                  Order History
                </Link>

                {/* <Link
                  className={`list-group-item mb-3 ${
                    isActive("/question-answer/") ? "active" : ""
                  }`}
                  to={"/question-answer/"}
                >
                  <i className="bi bi-patch-question-fill fa-fw me-2" />
                  Question & Answer
                </Link>
                */}
                <Link
                  className={`list-group-item mb-3 ${
                    isActive("/certificate-download/") ? "active" : ""
                  }`}
                  to={"/certificate-download/"}
                  onClick={closeSidebar}
                >
                  <i className="bi bi-award fa-fw me-2" />
                  Download Certificate
                </Link>
                <a
                  className="list-group-item text-danger bg-danger-soft-hover"
                  onClick={handleLogout}
                >
                  <i className="fas fa-sign-out-alt fa-fw me-2" />
                  Sign Out
                </a>
              </div>
            </div>
          </div>
        </div>
        {/* Responsive offcanvas body END */}
      </div>
    </>
  );
};

export default Sidebar;
