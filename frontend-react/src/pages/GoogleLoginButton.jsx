import React, { useState } from 'react';
import axiosInstance from '../../axiosInstance'
import { useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

const GoogleLoginButton = ({fromCheckout}) => {
    const navigate = useNavigate();
    const [error, setError] = useState('');

    const handleSuccess = async (credentialResponse) => {
        try {
            // Send the JWT credential to your Django backend
            const res = await axiosInstance.post('/rest-auth/google/', {
                provider: 'google',
                id_token: credentialResponse.credential,
            });
            
            // Store tokens and redirect
            localStorage.setItem('accessToken', res.data.access);
            localStorage.setItem('refreshToken', res.data.refresh);
            axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${res.data.access}`;
            if(fromCheckout){
            window.location.reload();
            }else{
                navigate('/');
            }

        } catch (error) {
            setError(error.response.data)
            // Handle error (e.g., show error message to user)
        }
    };

    const handleError = () => {
        // console.log('Google login failed');
        // Add user-friendly error handling
    };

    return (
        <>
        <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_OAUTH2_CLIENT_ID}>
            <GoogleLogin
                onSuccess={handleSuccess}
                onError={handleError}
                useOneTap={false}
                text="continue_with"
                shape="rectangular"
                theme="filled_blue"
                size="large"
                logo_alignment="left"
                />
        </GoogleOAuthProvider>

        {error && (
            <div className="alert alert-danger mt-4" role='alert'>
                    {error.non_field_errors}
            </div>
        )}
    </>
    );
};

export default GoogleLoginButton;