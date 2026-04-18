import { useQuery } from "@tanstack/react-query";
import axiosInstance from "../../axiosInstance";

const fetchCourses = async (ip) => {
  const { data } = await axiosInstance.get(`/courses/?ip=${ip}`);
  return data;
};

export const useCourses = (ip) => {
  return useQuery({
    queryKey: ["courses", ip],
    queryFn: () => fetchCourses(ip),
    enabled: !!ip, // only run when ip is available
    staleTime: Infinity,
    cacheTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchOnReconnect: false,
  });
};
