import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import driveReducer from './slices/driveSlice';

export const store = configureStore({
    reducer: {
        auth: authReducer,
        drive: driveReducer,
    },
});

export default store;
