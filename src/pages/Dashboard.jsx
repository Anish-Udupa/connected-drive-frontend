import React from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import FileList from '../components/FileList';

const Dashboard = () => {
    const selectedAccountId = useSelector((state) => state.drive.selectedAccountId);

    return (
        <div style={{ display: 'flex', height: '100vh', width: '100%', overflow: 'hidden' }}>
            <Sidebar />
            <FileList accountId={selectedAccountId} />
        </div>
    );
};

export default Dashboard;
