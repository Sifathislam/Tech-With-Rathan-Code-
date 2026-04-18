import { Navigate, Outlet } from "react-router-dom";
import { useUser } from "../providers/UserContext";
import { useState } from "react";

export default function PrivateRoutes() {
    const [isLoggedIn] = useState(
      !!localStorage.getItem("accessToken")
    );
  if (!isLoggedIn) {
    return <Navigate to="/" />;
  }

  return (
    <>
      <Outlet />
    </>
  );
}
