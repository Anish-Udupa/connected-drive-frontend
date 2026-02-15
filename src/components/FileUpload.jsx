import React, { useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { uploadFile } from '../services/api';
import { fetchFiles } from '../store/slices/driveSlice';
import './FileUpload.css';

const FileUpload = () => {
    const dispatch = useDispatch();
    const { selectedAccountId, currentFolderId, navigationPath } = useSelector((state) => state.drive);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const fileInputRef = useRef(null);

    const handleUploadClick = () => {
        fileInputRef.current.click();
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploading(true);
        setError(null);
        setSuccess(null);

        try {
            // Construct the path: folder1/folder2/filename
            const folderPath = navigationPath.map(f => f.name).join('/');
            const uploadPath = folderPath ? `${folderPath}/${file.name}` : file.name;

            await uploadFile(file, uploadPath);

            setSuccess('File uploaded successfully!');
            // Refresh the file list
            dispatch(fetchFiles({ accountId: selectedAccountId, folderId: currentFolderId }));

            // Clear status after 3 seconds
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            setError(err.response?.data?.error || 'Upload failed');
            setTimeout(() => setError(null), 5000);
        } finally {
            setUploading(false);
            e.target.value = null; // Reset input
        }
    };

    return (
        <div className="file-upload">
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                style={{ display: 'none' }}
            />
            <button
                className="upload-btn"
                onClick={handleUploadClick}
                disabled={uploading}
            >
                {uploading ? (
                    <>
                        <span className="spinner"></span>
                        Uploading...
                    </>
                ) : (
                    '📤 Upload File'
                )}
            </button>
            {success && <div className="upload-status success">{success}</div>}
            {error && <div className="upload-status error">{error}</div>}
        </div>
    );
};

export default FileUpload;
