import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getLinkedAccounts, getDriveFiles, getAccountQuota } from '../../services/api';

export const fetchAccounts = createAsyncThunk(
    'drive/fetchAccounts',
    async (_, { rejectWithValue }) => {
        try {
            const data = await getLinkedAccounts();
            return data.data || [];
        } catch (error) {
            return rejectWithValue(error.response?.data || error.message);
        }
    }
);

export const fetchFiles = createAsyncThunk(
    'drive/fetchFiles',
    async ({ accountId = null, pageToken = null, folderId = null }, { rejectWithValue }) => {
        try {
            const data = await getDriveFiles(accountId, pageToken, folderId);
            return {
                files: data.data.files || [],
                nextPageToken: data.data.nextPageToken || null,
                isAppend: !!pageToken,
                folderId
            };
        } catch (error) {
            return rejectWithValue(error.response?.data || error.message);
        }
    }
);

export const fetchAccountQuota = createAsyncThunk(
    'drive/fetchAccountQuota',
    async (accountId, { rejectWithValue, getState }) => {
        // Cache check: don't fetch if we already have it
        const { quotas } = getState().drive;
        if (quotas[accountId]) return null;

        try {
            console.log('Fetching quota for account:', accountId);
            const data = await getAccountQuota(accountId);
            console.log('Quota data received:', data);
            return { accountId, quota: data.data };
        } catch (error) {
            console.error('Quota fetch error:', error);
            return rejectWithValue(error.response?.data || error.message);
        }
    }
);

const driveSlice = createSlice({
    name: 'drive',
    initialState: {
        accounts: [],
        selectedAccountId: null,
        files: [],
        nextPageToken: null,
        status: 'idle',
        error: null,
        currentFolderId: null,
        navigationPath: [], // Array of { name, id }
        quotas: {}, // For storing storage info per account
    },
    reducers: {
        setSelectedAccount: (state, action) => {
            state.selectedAccountId = action.payload;
            state.files = [];
            state.nextPageToken = null;
            state.currentFolderId = null;
            state.navigationPath = [];
        },
        navigateToFolder: (state, action) => {
            const { folderId, path } = action.payload;
            state.currentFolderId = folderId;
            state.navigationPath = path;
            state.files = [];
            state.nextPageToken = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchAccounts.pending, (state) => {
                state.status = 'loading';
            })
            .addCase(fetchAccounts.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.accounts = action.payload;
            })
            .addCase(fetchAccounts.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload;
            })
            .addCase(fetchFiles.pending, (state) => {
                state.status = 'loading';
            })
            .addCase(fetchFiles.fulfilled, (state, action) => {
                state.status = 'succeeded';
                if (action.payload.isAppend) {
                    state.files = [...state.files, ...action.payload.files];
                } else {
                    state.files = action.payload.files;
                }
                state.nextPageToken = action.payload.nextPageToken;
            })
            .addCase(fetchFiles.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload;
            })
            .addCase(fetchAccountQuota.fulfilled, (state, action) => {
                if (action.payload) {
                    state.quotas[action.payload.accountId] = action.payload.quota;
                }
            });
    },
});

export const { setSelectedAccount, navigateToFolder } = driveSlice.actions;
export default driveSlice.reducer;
