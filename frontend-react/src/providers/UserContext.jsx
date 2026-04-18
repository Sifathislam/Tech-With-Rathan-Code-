import React, { useContext, useEffect, useState } from 'react';
// import axiosInstance from '../../axiosInstance';
import { UserContext } from '../context';
import axiosInstance from '../../axiosInstance';

// Custom hook to use UserContext
export const useUser = () => useContext(UserContext);

export const UserProvider = ({ children }) => {
  const [userData, setUserData] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('accessToken'));
  const [userId, setUserId] = useState(() => localStorage.getItem('userId'));

  useEffect(() => {
    if (isLoggedIn) {
      axiosInstance.get('/user-details/')
        .then(response => {
          setUserData(response.data);
          setUserId(response.data.user_id);
          localStorage.setItem('userId', response.data.user_id);
        })
        .catch(error => console.error('Error fetching user data:', error));
    }
  }, [isLoggedIn]);

  return (
    <UserContext.Provider value={{ userData, setUserData, isLoggedIn , userId}}>
      {children}
    </UserContext.Provider>
  );
};
