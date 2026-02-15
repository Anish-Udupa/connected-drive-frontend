import axios from 'axios';
import Cookies from 'js-cookie';

const api = axios.create({
    baseURL: 'http://localhost:8080/api/v1',
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use(
    (config) => {
        const token = Cookies.get('session_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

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

export const getDriveFiles = async (accountId = null, pageToken = null, folderId = null, path = null) => {
    try {
        const params = {};
        if (accountId && accountId !== 0) params.account_id = accountId;
        if (pageToken) params.page_token = pageToken;
        if (folderId) params.folder_id = folderId;
        if (path !== null) params.path = path;

        const response = await api.get('/drive/files', { params });
        return response.data;
    } catch (error) {
        console.error('API Error (fetch files):', error.response?.data || error.message);
        throw error;
    }
};


export const uploadFile = async (file, path, accountId = 0) => {
    try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('path', path);
        formData.append('account_id', accountId || 0);

        const response = await api.post('/drive/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    } catch (error) {
        console.error('API Error (upload):', error.response?.data || error.message);
        throw error;
    }
};

export const createFolder = async (path, accountId = 0) => {
    try {
        const response = await api.post('/drive/folders', {
            path,
            account_id: accountId || 0
        });
        return response.data;
    } catch (error) {
        console.error('API Error (create folder):', error.response?.data || error.message);
        throw error;
    }
};

export const getFileContentUrl = (fileId, accountId, mode = 'preview') => {
    return `${api.defaults.baseURL}/drive/files/${fileId}/content?account_id=${accountId}&mode=${mode}`;
};

export const getFolderDownloadUrl = (folderId, path, accountId) => {
    const params = new URLSearchParams();
    if (accountId && accountId !== 0) params.append('account_id', accountId);
    if (folderId) params.append('folder_id', folderId);
    if (path) params.append('path', path);
    return `${api.defaults.baseURL}/drive/folder/download?${params.toString()}`;
};

export const deleteFile = async (fileId, path, accountId = null) => {
    try {
        const params = { file_id: fileId, path };
        if (accountId && accountId !== 0) {
            params.account_id = accountId;
        }
        const response = await api.delete('/drive/files', { params });
        return response.data;
    } catch (error) {
        console.error('API Error (delete file):', error.response?.data || error.message);
        throw error;
    }
};

export default api;
