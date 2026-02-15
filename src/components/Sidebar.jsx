import React, { useEffect } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAccounts, setSelectedAccount } from '../store/slices/driveSlice';
import { linkGoogleAccount } from '../services/api';
import FileUpload from './FileUpload';
import './Sidebar.css';

const Sidebar = () => {
    const dispatch = useDispatch();
    const { accounts, selectedAccountId } = useSelector((state) => state.drive);

    useEffect(() => {
        dispatch(fetchAccounts());
    }, [dispatch]);

    useEffect(() => {
        console.log('Connected accounts:', accounts);
    }, [accounts]);


    const formatQuota = (bytes) => {
        if (!bytes) return '0.00 GB';
        const bytesNum = typeof bytes === 'string' ? parseInt(bytes, 10) : bytes;
        const gb = bytesNum / (1024 * 1024 * 1024);
        return gb.toFixed(2) + ' GB';
    };

    const login = useGoogleLogin({
        onSuccess: async (codeResponse) => {
            console.log('Auth Code:', codeResponse.code);
            try {
                await linkGoogleAccount(codeResponse.code, 'http://localhost:5173');
                dispatch(fetchAccounts());
            } catch (error) {
                console.error('Linking failed', error);
            }
        },
        flow: 'auth-code',
        scope: 'https://www.googleapis.com/auth/drive',
    });

    return (
        <div className="sidebar">
            <h3>Connected Accounts</h3>
            <button className="link-btn" onClick={() => login()}>
                + Link New Account
            </button>
            <ul className="account-list">
                <li
                    className={`${selectedAccountId === 0 ? 'active' : ''} account-item`}
                    onClick={() => {
                        console.log('Selecting ALL accounts');
                        dispatch(setSelectedAccount(0));
                    }}
                >
                    <div className="account-email">ALL</div>
                    <div className="quota-info">All connected accounts</div>
                </li>
                {accounts.map((account) => {
                    const accId = account.ID || account.id || account.ID; // Ensure we try both
                    const isActive = accId === selectedAccountId;

                    return (
                        <li
                            key={accId}
                            className={`${isActive ? 'active' : ''} account-item`}
                            onClick={() => {
                                console.log('Selecting account:', accId);
                                dispatch(setSelectedAccount(accId));
                            }}
                        >
                            <div className="account-email">{account.email}</div>
                            <div className="quota-info">
                                {account.quota ? (
                                    `${formatQuota(account.quota.usage)} / ${formatQuota(account.quota.limit)}`
                                ) : (
                                    <span className="quota-loading">Quota info unavailable</span>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default Sidebar;
