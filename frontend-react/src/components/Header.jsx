import { Collapse } from "bootstrap";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import axiosInstance from "../../axiosInstance";
import live_circle from "../../public/assets/images/Red_circle.gif";
import { useCart } from "../CartContext";
import { useUser } from "../providers/UserContext";

const Header = () => {
  const { cartItemsCount } = useCart();
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );
  const { userData, setUserData } = useUser();
  const [visible, setVisible] = useState(false);
  const [isNavOpen, setIsNavOpen] = useState(false);

  useEffect(() => {
    // Initial check immediately on mount
    const hideUntil = localStorage.getItem("bannerHideUntil");
    if (hideUntil && new Date().getTime() < parseInt(hideUntil)) {
      setVisible(false);
    } else {
      setVisible(true);
    }

    //  check every 10 minutes
    const interval = setInterval(() => {
      const hideUntil = localStorage.getItem("bannerHideUntil");
      if (!hideUntil || new Date().getTime() >= parseInt(hideUntil)) {
        setVisible(true);
      }
    }, 10 * 60 * 1000); // 10 minutes

    return () => clearInterval(interval); // Cleanup on unmount
  }, []);

  const handleClose = () => {
    setVisible(false);
    // Hide for 2 hours (in milliseconds)
    const hideTime = new Date().getTime() + 2 * 60 * 60 * 1000;
    localStorage.setItem("bannerHideUntil", hideTime);
  };

  useEffect(() => {
    if (isLoggedIn && !userData) {
      axiosInstance
        .get("/user-details/")
        .then((response) => setUserData(response.data))
        .catch((error) => console.error("Error fetching user data:", error));
    }
  }, [isLoggedIn, userData]);

  const handleLogout = async () => {
    const refreshToken = localStorage.getItem("refreshToken");
    const accessToken = localStorage.getItem("accessToken");
    if (!accessToken) return navigate("/login");

    try {
      await axiosInstance.post("/logout/", { refresh_token: refreshToken });
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      delete axiosInstance.defaults.headers.common["Authorization"];
      setIsLoggedIn(false);
      navigate("/");
      window.location.reload();
    } catch (error) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      delete axiosInstance.defaults.headers.common["Authorization"];
      setIsLoggedIn(false);
      navigate("/login");
    }
  };

  const getInitials = (name) => {
    const parts = name.split(" ");
    return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
  };

  const capitalizeName = (fullName) =>
    fullName
      ?.split(" ")
      .map((name) => name.charAt(0).toUpperCase() + name.slice(1).toLowerCase())
      .join(" ") || "";

  const toggleNavbar = () => {
    const navbar = document.getElementById("navbarCollapse");
    const bsCollapse =
      Collapse.getInstance(navbar) || new Collapse(navbar, { toggle: true });

    bsCollapse.toggle();
    setIsNavOpen(!isNavOpen);
  };

  const collapseNavbar = () => {
    const navbar = document.getElementById("navbarCollapse");
    const bsCollapse =
      Collapse.getInstance(navbar) || new Collapse(navbar, { toggle: false });
    bsCollapse.hide();
    setIsNavOpen(false);
  };

  return (
    <header className="navbar-light navbar-sticky header-static">
      {visible && (
        <div
          className="w-100 text-white d-flex flex-column flex-md-row align-items-center justify-content-center gap-2 py-1 px-4 position-relative"
          style={{
            background: "linear-gradient(90deg, #00d4ff 0%, #0061ff 100%)",
            boxShadow: "0 0 15px rgba(0, 212, 255, 0.4)",
            backdropFilter: "blur(4px)",
          }}
        >
          {/* Close Button */}
           <X
            onClick={handleClose}
            size={20}
            className="position-absolute"
            style={{ top: "8px", right: "8px", cursor: "pointer" }}
          />

          {/* Live Icon */}
          {/* <img
            src={live_circle}
            alt="Live"
            className="live-icon d-none d-md-block"
            style={{ width: "30px", height: "30px" }}
          />  */}

          {/* Banner Text */}
          <span
            className="fw-semibold text-center text-md-start"
            style={{ fontSize: "1rem" }}
          >
           The enrollment window has been closed. Join the waitlist for the next batch.
          </span> 

          {/* Join Button */}
          {/* <a
            href="/django-live/"
            rel="noopener noreferrer"
            className="btn fw-bold text-white"
            style={{
              backgroundColor: "#0033cc",
              border: "2px solid white",
              borderRadius: "30px",
              padding: "8px 20px",
              transition: "all 0.3s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#0055ff";
              e.currentTarget.style.transform = "scale(1.05)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "#0033cc";
              e.currentTarget.style.transform = "scale(1)";
            }}
          >
            JOIN NOW
          </a> */}
           <button
               className="btn fw-bold text-white"
                style={{
                  backgroundColor: "#0033cc",
                  border: "2px solid white",
                  borderRadius: "30px",
                  padding: "8px 20px",
                  transition: "all 0.3s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#0055ff";
                  e.currentTarget.style.transform = "scale(1.05)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "#0033cc";
                  e.currentTarget.style.transform = "scale(1)";
                }}
                onClick={() =>
                  window.open("https://forms.gle/5JJoJvPxrv9XnzAQ9", "_blank")
                }
              >
                JOIN THE WAITLIST
              </button>
        </div>
      )}
 
      <nav className="navbar navbar-expand-xl px-3 px-md-5">
        <div className="container">
          {/* Logo */}
          <Link to="/" className="navbar-brand">
            <img
              className="light-mode-item navbar-brand-item"
              src="/assets/images/tech-with-rathan-blue.svg"
              alt="logo"
            />
            <img
              className="dark-mode-item navbar-brand-item"
              src="/assets/images/tech-with-rathan-blue.svg"
              alt="logo"
            />
          </Link>

          {/* Mobile toggler */}
          <button
            className="navbar-toggler"
            type="button"
            onClick={toggleNavbar}
            aria-expanded={isNavOpen}
          >
            {isNavOpen ? (
              <X size={28} /> // “X” icon when open
            ) : (
              <span className="navbar-toggler-animation">
                <span />
                <span />
                <span />
              </span>
            )}
          </button>

          {/* Collapsible Content */}
          <div className="collapse navbar-collapse" id="navbarCollapse">
            {/* Nav Links */}
            {/* <ul className="navbar-nav me-auto mb-xl-4">
              <li className="nav-item"><Link to="/courses" className="nav-link" onClick={collapseNavbar}>Courses</Link></li>
              <li className="nav-item"><Link to="/contact" className="nav-link" onClick={collapseNavbar}>Contact Me</Link></li>
              <li className="nav-item"><Link to="/services" className="nav-link" onClick={collapseNavbar}>Services</Link></li>
            </ul> */}

            {/* Right-side Buttons */}
            <ul className="navbar-nav ms-auto align-items-start ">
              {/* Nav Links */}
              <ul className="navbar-nav me-xl-auto w-100 d-flex flex-xl-row flex-nowrap">
                <li className="nav-item w-100">
                  <NavLink
                    to="/django-live"
                    end
                    className={({ isActive }) =>
                      `nav-link live-link ${isActive ? "active" : ""}`
                    }
                    onClick={collapseNavbar}
                  >
                    <img src={live_circle} alt="Live" className="live-icon" />
                    <span className="live-text">Live Classes</span>
                  </NavLink>
                </li>

                <li className="nav-item w-100">
                  <NavLink
                    to="/roadmap"
                    end
                    className={({ isActive }) =>
                      `nav-link ${isActive ? "active" : ""}`
                    }
                    onClick={collapseNavbar}
                  >
                    Roadmap
                  </NavLink>
                </li>
                <li className="nav-item w-100">
                  <NavLink
                    to="/courses"
                    end
                    className={({ isActive }) =>
                      `nav-link ${isActive ? "active" : ""}`
                    }
                    onClick={collapseNavbar}
                  >
                    Courses
                  </NavLink>
                </li>

                <li className="nav-item w-100">
                  <NavLink
                    to="/contact"
                    end
                    className={({ isActive }) =>
                      `nav-link ${isActive ? "active" : ""}  text-nowrap`
                    }
                    onClick={collapseNavbar}
                  >
                    Let’s Talk
                  </NavLink>
                </li>
              </ul>

              {/* Cart Icon */}
              {isLoggedIn && (
                <>
                  {/* Mobile view – show as nav links */}
                  <li className="nav-item d-xl-none w-100">
                    <NavLink
                      className={({ isActive }) =>
                        `nav-link ${isActive ? "active" : ""}`
                      }
                      to="/dashboard"
                      onClick={collapseNavbar}
                    >
                      Dashboard
                    </NavLink>
                  </li>
                  <li className="nav-item d-xl-none w-100">
                    <NavLink
                      className={({ isActive }) =>
                        `nav-link ${isActive ? "active" : ""}`
                      }
                      to="/my-profile"
                      onClick={collapseNavbar}
                    >
                      Your Profile
                    </NavLink>
                  </li>
                  {/* <li className="nav-item d-xl-none w-100">
                    <NavLink
                      className={({ isActive }) =>
                        `nav-link ${isActive ? "active" : ""}`
                      }
                      to="/question-answer"
                      onClick={collapseNavbar}
                    >
                      Q&A
                    </NavLink>
                  </li> */}
                </>
              )}
              {cartItemsCount > 0 ? (
                <li className="nav-item position-relative me-3 d-block d-xl-none w-100">
                  <>
                    <Link
                      to="/checkout"
                      className="nav-link cart-nav-link"
                      onClick={collapseNavbar}
                    >
                      <i className="bi bi-cart2"></i>
                    </Link>
                    <span
                      className="cart-item-count"
                      style={{ left: "45px", right: "auto" }}
                    >
                      {cartItemsCount}
                    </span>
                  </>
                </li>
              ) : (
                <></>
              )}
              {/* For large screen sign out and Join tech with rathan */}

              {!isLoggedIn ? (
                <li className="nav-item d-xl-block d-none  w-100 w-xl-auto">
                  <Link
                    to="/login"
                    className="btn btn-outline-info rounded-pill fw-semibold"
                    onClick={collapseNavbar}
                  >
                    SIGN IN
                  </Link>
                </li>
              ) : (
                <></>
              )}
              {/* Subscribe Button */}
              <li className="nav-item d-xl-block d-none ms-2 me-2">
                <Link
                  to="/subscribe"
                  className="btn btn-info rounded-pill fw-semibold shiny-btn"
                  onClick={collapseNavbar}
                >
                  JOIN TECH WITH RATHAN
                </Link>
              </li>
              {/* </d> */}

              {/* For small screen sign out and Join tech with rathan in same row */}
              <div className="d-flex justify-content-end d-xl-none d-block w-100">
                {isLoggedIn && (
                  <>
                    <li className="nav-item  w-100">
                      <button
                        className="nav-link text-danger bg-transparent border-0"
                        onClick={() => {
                          handleLogout();
                          collapseNavbar();
                        }}
                      >
                        Sign Out
                      </button>
                    </li>
                  </>
                )}
                {!isLoggedIn ? (
                  <li className="nav-item  w-100 w-xl-auto">
                    <Link
                      to="/login"
                      className="btn btn-outline-info rounded-pill fw-semibold"
                      onClick={collapseNavbar}
                    >
                      SIGN IN
                    </Link>
                  </li>
                ) : (
                  <></>
                )}
                {/* Subscribe Button */}
                <li className="nav-item ">
                  <Link
                    to="/subscribe"
                    className="btn btn-info rounded-pill fw-semibold shiny-btn"
                    onClick={collapseNavbar}
                  >
                    JOIN TECH WITH RATHAN
                  </Link>
                </li>
              </div>

              {/* Auth Buttons */}
              <li className="nav-item position-relative me-3 d-none d-xl-block">
                {cartItemsCount > 0 ? (
                  <>
                    <Link
                      to="/checkout"
                      className="nav-link cart-nav-link"
                      onClick={collapseNavbar}
                    >
                      <i className="bi bi-cart2"></i>
                    </Link>
                    <span className="cart-item-count">{cartItemsCount}</span>
                  </>
                ) : (
                  <></>
                )}
              </li>

              {!isLoggedIn ? (
                <></>
              ) : (
                <>
                  {/* Profile Dropdown */}
                  {/* //*  =============== Profile Navbar Menu Start ====================== */}
                  {isLoggedIn && (
                    <div className="dropdown ms-1 ms-lg-0 d-none d-xl-block">
                      <a
                        className="avatar avatar-sm p-0"
                        href="#"
                        id="profileDropdown"
                        role="button"
                        data-bs-auto-close="true"
                        data-bs-display="static"
                        data-bs-toggle="dropdown"
                        aria-expanded="false"
                      >
                        {userData && userData.profile_picture ? (
                          <img
                            className="avatar-img rounded-circle"
                            src={
                              userData?.profile_picture?.startsWith("http") ||
                              userData?.profile_picture?.startsWith("https")
                                ? userData.profile_picture
                                : `${import.meta.env.VITE_BACKEND_ROOT_URL}${
                                    userData?.profile_picture
                                  }`
                            }
                            alt="avatar"
                          />
                        ) : (
                          userData && (
                            <div className="avatar-img rounded-circle border border-white border-3 shadow d-flex align-items-center justify-content-center bg-warning">
                              <span className="fs-5 initials text-light">
                                {getInitials(userData.full_name)}
                              </span>
                            </div>
                          )
                        )}
                      </a>
                      <ul
                        className="dropdown-menu dropdown-animation dropdown-menu-end shadow pt-3"
                        aria-labelledby="profileDropdown"
                      >
                        {/* Profile info */}
                        <li className="px-3 mb-3">
                          <div className="d-flex align-items-center">
                            {/* Avatar */}
                            <div className="avatar me-3">
                              {userData && userData.profile_picture ? (
                                <img
                                  className="avatar-img rounded-circle"
                                  src={
                                    userData?.profile_picture?.startsWith(
                                      "http"
                                    ) ||
                                    userData?.profile_picture?.startsWith(
                                      "https"
                                    )
                                      ? userData.profile_picture
                                      : `${
                                          import.meta.env.VITE_BACKEND_ROOT_URL
                                        }${userData?.profile_picture}`
                                  }
                                  alt="avatar"
                                />
                              ) : (
                                userData && (
                                  <div className="avatar-img rounded-circle border border-white border-3 shadow d-flex align-items-center justify-content-center bg-warning">
                                    <span className="fs-4 initials text-light">
                                      {getInitials(userData.full_name)}
                                    </span>
                                  </div>
                                )
                              )}
                            </div>
                            <div>
                              {userData
                                ? capitalizeName(userData.full_name)
                                : "Name not found"}
                              <p className="small m-0">
                                {userData ? userData.email : "Email On found"}
                              </p>
                            </div>
                          </div>
                        </li>
                        <li>
                          {" "}
                          <hr className="dropdown-divider" />
                        </li>
                        {/* Links */}
                        <li>
                          <Link className="dropdown-item" to="/dashboard/">
                            <i className="bi bi-ui-checks-grid fa-fw me-2" />
                            Dashboard
                          </Link>
                        </li>
                        <li>
                          <Link className="dropdown-item" to="/my-profile/">
                            <i className="bi bi-gear fa-fw me-2" />
                            Your Profile
                          </Link>
                        </li>
                        <li>
                          <Link
                            className="dropdown-item"
                            to="/question-answer/"
                          >
                            <i className="bi bi-info-circle fa-fw me-2" />
                            Q&A
                          </Link>
                        </li>
                        <li>
                          <button
                            className="dropdown-item bg-danger-soft-hover"
                            onClick={handleLogout}
                          >
                            <i className="bi bi-power fa-fw me-2" />
                            Sign Out
                          </button>
                        </li>
                        <li>
                          {" "}
                          <hr className="dropdown-divider" />
                        </li>
                        {/* Dark mode options START */}
                        <li>
                          <div className="bg-light dark-mode-switch theme-icon-active d-flex align-items-center p-1 rounded mt-2">
                            <button
                              type="button"
                              className="btn btn-sm mb-0 active"
                              data-bs-theme-value="dark"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width={16}
                                height={16}
                                fill="currentColor"
                                className="bi bi-moon-stars fa-fw mode-switch"
                                viewBox="0 0 16 16"
                              >
                                <path d="M6 .278a.768.768 0 0 1 .08.858 7.208 7.208 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277.527 0 1.04-.055 1.533-.16a.787.787 0 0 1 .81.316.733.733 0 0 1-.031.893A8.349 8.349 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.752.752 0 0 1 6 .278zM4.858 1.311A7.269 7.269 0 0 0 1.025 7.71c0 4.02 3.279 7.276 7.319 7.276a7.316 7.316 0 0 0 5.205-2.162c-.337.042-.68.063-1.029.063-4.61 0-8.343-3.714-8.343-8.29 0-1.167.242-2.278.681-3.286z" />
                                <path d="M10.794 3.148a.217.217 0 0 1 .412 0l.387 1.162c.173.518.579.924 1.097 1.097l1.162.387a.217.217 0 0 1 0 .412l-1.162.387a1.734 1.734 0 0 0-1.097 1.097l-.387 1.162a.217.217 0 0 1-.412 0l-.387-1.162A1.734 1.734 0 0 0 9.31 6.593l-1.162-.387a.217.217 0 0 1 0-.412l1.162-.387a1.734 1.734 0 0 0 1.097-1.097l.387-1.162zM13.863.099a.145.145 0 0 1 .274 0l.258.774c.115.346.386.617.732.732l.774.258a.145.145 0 0 1 0 .274l-.774.258a1.156 1.156 0 0 0-.732.732l-.258.774a.145.145 0 0 1-.274 0l-.258-.774a1.156 1.156 0 0 0-.732-.732l-.774-.258a.145.145 0 0 1 0-.274l.774-.258c.346-.115.617-.386.732-.732L13.863.1z" />
                                <use href="#" />
                              </svg>{" "}
                              Dark
                            </button>

                            {/* <button type="button" className="btn btn-sm mb-0" data-bs-theme-value="light">
                                <svg xmlns="http://www.w3.org/2000/svg" width={16} height={16} fill="currentColor" className="bi bi-sun fa-fw mode-switch" viewBox="0 0 16 16">
                                  <path d="M8 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm0 1a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0zm0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13zm8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5zM3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8zm10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0zm-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0zm9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707zM4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708z" />
                                  <use href="#" />
                                </svg> Light
                              </button> */}

                            <button
                              type="button"
                              className="btn btn-sm mb-0"
                              data-bs-theme-value="auto"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width={16}
                                height={16}
                                fill="currentColor"
                                className="bi bi-circle-half fa-fw mode-switch"
                                viewBox="0 0 16 16"
                              >
                                <path d="M8 15A7 7 0 1 0 8 1v14zm0 1A8 8 0 1 1 8 0a8 8 0 0 1 0 16z" />
                                <use href="#" />
                              </svg>{" "}
                              Auto{" "}
                              <span>
                                <small>Coming Soon</small>
                              </span>
                            </button>
                          </div>
                        </li>
                        {/* Dark mode options END*/}
                      </ul>
                    </div>
                  )}
                  {/* //*  =============== Profile Navbar Menu End ====================== */}
                </>
              )}
              <li className="nav-item pe-0 ms-0 qa-li">
                <Link
                  to="https://discord.gg/EZE8dKGK26"
                  target="_blank"
                  className="nav-link qa-btn d-flex flex-row qa-link"
                  onClick={collapseNavbar}
                >
                  <img
                    className="qa-image"
                    src="/assets/images/discord-logo-discord-icon-transparent-free-png.png"
                  />
                </Link>
              </li>
              <li className="nav-item ps-0 ms-0 qa-li" style={{ top: "-13px" }}>
                <Link
                  to="https://whatsapp.com/channel/0029VbBCKkJ7T8bbFUOaXJ03"
                  target="_blank"
                  className="nav-link qa-btn d-flex flex-row qa-link px-0"
                  onClick={collapseNavbar}
                >
                  <img
                    className="qa-image"
                    src="/assets/images/whatsapp-logo-whatsapp-icon-whatsapp-transparent-free-png.webp"
                    style={{ width: "59px" }}
                  />
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Header;
