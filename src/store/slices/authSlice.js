import { createSlice } from '@reduxjs/toolkit';
import Cookies from 'js-cookie';

const authSlice = createSlice({
    name: 'auth',
    initialState: {
        sessionToken: Cookies.get('session_token') || null,
        isAuthenticated: !!Cookies.get('session_token'),
    },
    reducers: {
        setLogin: (state, action) => {
            state.sessionToken = action.payload;
            state.isAuthenticated = true;
            Cookies.set('session_token', action.payload);
        },
        setLogout: (state) => {
            state.sessionToken = null;
            state.isAuthenticated = false;
            Cookies.remove('session_token');
        },
    },
});

export const { setLogin, setLogout } = authSlice.actions;
export default authSlice.reducer;
