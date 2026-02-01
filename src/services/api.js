import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8080/api/v1',
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);

export const loginWithGoogle = async (token) => {
    try {
        const response = await api.post('/login', { token });
        return response.data;
    } catch (error) {
        console.error('API Error (login):', error.response?.data || error.message);
        throw error;
    }
};

export const linkGoogleAccount = async (authCode, redirectUri) => {
    try {
        const response = await api.post('/accounts/link', { authCode, redirectUri });
        return response.data;
    } catch (error) {
        console.error('API Error (link):', error.response?.data || error.message);
        throw error;
    }
};

export const getLinkedAccounts = async () => {
    try {
        const response = await api.get('/accounts');
        return response.data;
    } catch (error) {
        console.error('API Error (fetch accounts):', error.response?.data || error.message);
        throw error;
    }
};

export const getDriveFiles = async (accountId = null, pageToken = null, folderId = null) => {
    try {
        const params = {};
        if (accountId) params.account_id = accountId;
        if (pageToken) params.page_token = pageToken;
        if (folderId) params.folder_id = folderId;

        const response = await api.get('/drive/files', { params });
        return response.data;
    } catch (error) {
        console.error('API Error (fetch files):', error.response?.data || error.message);
        throw error;
    }
};

export const getAccountQuota = async (accountId) => {
    try {
        const response = await api.get(`/accounts/${accountId}/quota`);
        return response.data;
    } catch (error) {
        console.error('API Error (fetch quota):', error.response?.data || error.message);
        throw error;
    }
};

export const getFileContentUrl = (fileId, accountId, mode = 'preview') => {
    return `${api.defaults.baseURL}/drive/files/${fileId}/content?account_id=${accountId}&mode=${mode}`;
};

export default api;
