import Cookies from "js-cookie";
import { useEffect, useState } from "react";
import axiosInstance from "../../axiosInstance";

const useUserIP = () => {
  const [ip, setIp] = useState(Cookies.get("user_ip") || null);

  useEffect(() => {
    const saveIP = async () => {
      try {
        if (ip) return; // already set

        const response = await axiosInstance.get("/save-ip/");
        const userIp = response.data.ip;

        Cookies.set("user_ip", userIp, {
          expires: 0.25,
          secure: true,
          sameSite: "Strict",
        });

        setIp(userIp);
      } catch (error) {
        console.error("Error fetching/saving IP:", error);
      }
    };

    saveIP();
  }, [ip]);

  return ip;
};

export default useUserIP;
