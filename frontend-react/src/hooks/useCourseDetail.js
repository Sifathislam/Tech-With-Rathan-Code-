import { useQuery } from '@tanstack/react-query';
import axiosInstance from "../../axiosInstance";

const fetchCourseDetail = async (slug, ip) => {
  const { data } = await axiosInstance.get(`/courses/${slug}/?ip=${ip}`);
  return data;
};

export const useCourseDetail = (slug,ip) => {
  return useQuery({
    queryKey: ['courseDetail', slug,ip],
    queryFn: () => fetchCourseDetail(slug,ip),
    enabled: !!ip,                 // only run when ip exists
    staleTime: 0,                 // Always fetch fresh data
    keepPreviousData: true,       // Keep showing old data while fetching
    refetchOnWindowFocus: false,  // Disable tab focus refetch
    refetchOnReconnect: false     // Disable network reconnect refetch
  });
};
