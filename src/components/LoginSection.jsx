import React from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setLogin } from '../store/slices/authSlice';
import { loginWithGoogle } from '../services/api';
import './LoginSection.css';

const LoginSection = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const handleSuccess = async (credentialResponse) => {
        try {
            const data = await loginWithGoogle(credentialResponse.credential);
            dispatch(setLogin(data.session_token));
            console.log('Login successful', data);
            navigate('/dashboard');
        } catch (error) {
            console.error('Login failed', error);
        }
    };

    const handleError = () => {
        console.log('Login Failed');
    };

    return (
        <div className="login-section">
            <h2>Get Started</h2>
            <p>Sign in to access your Connected Drive</p>
            <div className="google-login-wrapper">
                <GoogleLogin
                    onSuccess={handleSuccess}
                    onError={handleError}
                    useOneTap
                />
            </div>
        </div>
    );
};

export default LoginSection;
