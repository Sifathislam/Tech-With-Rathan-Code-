import { useEffect, useState } from "react";
import useUserIP from "./useUserIP";
import axiosInstance from "../../axiosInstance";


const useLiveClasses = () => {
  const [liveClassData, setLiveClassData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const ip = useUserIP();

  useEffect(() => {
    const fetchLiveClasses = async () => {
      try {
        if (!ip) return; // wait until IP is available
        setLoading(true);
        setError(null);

        const response = await axiosInstance.get(`live-classes/?ip=${ip}`);
        setLiveClassData(response.data);
      } catch (err) {
        setError(err.response?.data?.detail || "Failed to fetch live classes.");
      } finally {
        setLoading(false);
      }
    };

    fetchLiveClasses();
  }, [ip]);

  return { liveClassData, loading, error };
};

export default useLiveClasses;
