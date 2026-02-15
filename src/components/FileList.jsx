import React, { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchFiles, navigateToFolder } from '../store/slices/driveSlice';
import api, { getFileContentUrl, createFolder, uploadFile, deleteFile, getFolderDownloadUrl } from '../services/api';
import FolderModal from './FolderModal';
import ConfirmModal from './ConfirmModal';
import './FileList.css';

const FileList = () => {
    const dispatch = useDispatch();
    const { selectedAccountId, files, nextPageToken, status, currentFolderId, navigationPath } = useSelector((state) => state.drive);

    const [selectedFile, setSelectedFile] = useState(null);
    const [contextMenu, setContextMenu] = useState(null);
    const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
    const [deleteModal, setDeleteModal] = useState({ isOpen: false, file: null });
    const [uploading, setUploading] = useState(false);
    const menuRef = useRef(null);
    const fileInputRef = useRef(null);

    useEffect(() => {
        const currentPath = navigationPath.map(f => f.name).join('/');
        dispatch(fetchFiles({
            accountId: selectedAccountId,
            folderId: currentFolderId,
            path: selectedAccountId === 0 ? (currentPath || '') : null
        }));
    }, [selectedAccountId, currentFolderId, navigationPath, dispatch]);

    // Handle clicks outside to close overlay and context menu
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setContextMenu(null);
            }
        };
        const handleEsc = (event) => {
            if (event.key === 'Escape') {
                setSelectedFile(null);
                setContextMenu(null);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEsc);
        };
    }, []);

    const handleLoadMore = () => {
        if (nextPageToken && status !== 'loading') {
            const currentPath = navigationPath.map(f => f.name).join('/');
            dispatch(fetchFiles({
                accountId: selectedAccountId,
                pageToken: nextPageToken,
                folderId: currentFolderId,
                path: selectedAccountId === 0 ? (currentPath || '') : null
            }));
        }
    };

    const handleFileClick = (file) => {
        if (file.mimeType === 'application/vnd.google-apps.folder') {
            if (file.id === currentFolderId) return;
            const newPath = [...navigationPath, { name: file.name, id: file.id }];
            dispatch(navigateToFolder({ folderId: file.id, path: newPath }));
        } else {
            setSelectedFile(file);
        }
    };

    const handleBreadcrumbClick = (index) => {
        // -1 represents 'root'
        const targetId = index === -1 ? null : navigationPath[index].id;
        if (targetId === currentFolderId) return;

        if (index === -1) {
            dispatch(navigateToFolder({ folderId: null, path: [] }));
        } else {
            const newPath = navigationPath.slice(0, index + 1);
            const folder = navigationPath[index];
            dispatch(navigateToFolder({ folderId: folder.id, path: newPath }));
        }
    };

    const handleContextMenu = (e, file = null) => {
        e.preventDefault();
        e.stopPropagation();
        setContextMenu({
            x: e.clientX,
            y: e.clientY,
            file: file
        });
    };

    const handleCreateFolder = () => {
        setContextMenu(null);
        setIsFolderModalOpen(true);
    };

    const handleSubmitFolder = async (folderName) => {
        setIsFolderModalOpen(false);
        try {
            const folderPath = navigationPath.map(f => f.name).join('/');
            const fullPath = folderPath ? `${folderPath}/${folderName}` : folderName;

            await createFolder(fullPath, selectedAccountId);
            dispatch(fetchFiles({ accountId: selectedAccountId, folderId: currentFolderId }));
        } catch (error) {
            alert('Failed to create folder: ' + (error.response?.data?.error || error.message));
        }
    };

    const handleUploadClick = () => {
        setContextMenu(null);
        fileInputRef.current.click();
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploading(true);
        try {
            const folderPath = navigationPath.map(f => f.name).join('/');
            const uploadPath = folderPath ? `${folderPath}/${file.name}` : file.name;

            await uploadFile(file, uploadPath, selectedAccountId);
            dispatch(fetchFiles({ accountId: selectedAccountId, folderId: currentFolderId }));
        } catch (error) {
            alert('Upload failed: ' + (error.response?.data?.error || error.message));
        } finally {
            setUploading(false);
            e.target.value = null;
        }
    };

    const handleDelete = (file) => {
        setDeleteModal({ isOpen: true, file });
        setContextMenu(null);
    };

    const confirmDelete = async () => {
        const file = deleteModal.file;
        if (!file) return;

        setDeleteModal({ ...deleteModal, isOpen: false });

        try {
            const folderPath = navigationPath.map(f => f.name).join('/');
            const filePath = folderPath ? `${folderPath}/${file.name}` : file.name;
            const accId = file.account_id || file.accountId || selectedAccountId;

            await deleteFile(file.id, filePath, accId);
            dispatch(fetchFiles({
                accountId: selectedAccountId,
                folderId: currentFolderId,
                path: selectedAccountId === 0 ? (folderPath || '') : null
            }));
            setDeleteModal({ isOpen: false, file: null });
        } catch (error) {
            alert('Delete failed: ' + (error.response?.data?.error || error.message));
        } finally {
            setDeleteModal({ isOpen: false, file: null });
        }
    };

    const handleFolderDownload = (folder) => {
        const folderPath = navigationPath.map(f => f.name).join('/');
        const fullPath = folderPath ? `${folderPath}/${folder.name}` : folder.name;
        const accId = folder.account_id || folder.accountId || selectedAccountId;

        // For folder download, we can use ID if available, but for aggregated view (accId 0) we must use path
        const downloadUrl = getFolderDownloadUrl(
            accId === 0 ? null : folder.id,
            fullPath,
            accId
        );

        window.location.assign(downloadUrl);
        setContextMenu(null);
    };

    const handleFileDownload = (file) => {
        const url = getFileContentUrl(file.id, file.account_id || file.accountId || selectedAccountId, 'download');
        window.location.assign(url);
        setContextMenu(null);
    };

    return (
        <div className="file-list">
            <div className="breadcrumb">
                <span className="breadcrumb-item" onClick={() => handleBreadcrumbClick(-1)}>root</span>
                {navigationPath.map((folder, index) => (
                    <React.Fragment key={folder.id}>
                        <span className="breadcrumb-separator">/</span>
                        <span
                            className={`breadcrumb-item ${index === navigationPath.length - 1 ? 'active' : ''}`}
                            onClick={() => handleBreadcrumbClick(index)}
                        >
                            {folder.name}
                        </span>
                    </React.Fragment>
                ))}
            </div>

            <div className="file-header">
                <h3>Files</h3>
                <button
                    className="header-upload-btn"
                    onClick={handleUploadClick}
                    disabled={uploading}
                >
                    {uploading ? (
                        <>
                            <span className="spinner-small"></span>
                            Uploading...
                        </>
                    ) : (
                        '📤 Upload File'
                    )}
                </button>
            </div>
            {files.length === 0 ? (
                <div className="file-list-placeholder empty-area" onContextMenu={(e) => handleContextMenu(e)}>
                    <p>No files found. Right-click to create a folder.</p>
                </div>
            ) : (
                <div className="scroll-container" onContextMenu={(e) => handleContextMenu(e)}>
                    <div className="grid">
                        {files.map((file) => (
                            <div
                                key={file.id}
                                className="file-card"
                                onClick={() => handleFileClick(file)}
                                onContextMenu={(e) => handleContextMenu(e, file)}
                            >
                                <img
                                    src={file.iconLink.replace('/16/', '/64/')}
                                    alt=""
                                    className="file-icon-img"
                                />
                                <div className="file-name" title={file.name}>{file.name}</div>
                                <div className="file-type">
                                    {file.mimeType.split('/').pop()}
                                    {file.account_email && <div className="account-tag">{file.account_email}</div>}
                                </div>
                            </div>
                        ))}
                    </div>

                    {nextPageToken && (
                        <div className="load-more-container">
                            <button
                                className="load-more-btn"
                                onClick={handleLoadMore}
                                disabled={status === 'loading'}
                            >
                                {status === 'loading' ? 'Loading...' : 'Load More'}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* File Overlay Modal */}
            {selectedFile && (
                <div className="overlay" onClick={() => setSelectedFile(null)}>
                    <button className="close-btn" onClick={() => setSelectedFile(null)}>×</button>
                    <div className="overlay-content" onClick={(e) => e.stopPropagation()}>
                        <iframe
                            src={getFileContentUrl(selectedFile.id, selectedFile.account_id || selectedFile.accountId || selectedAccountId)}
                            className="overlay-iframe"
                            title={selectedFile.name}
                            allow="autoplay"
                        ></iframe>
                    </div>
                </div>
            )}

            {/* Custom Context Menu */}
            {contextMenu && (
                <div
                    ref={menuRef}
                    className="context-menu"
                    style={{ top: contextMenu.y, left: contextMenu.x }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {contextMenu.file ? (
                        <>
                            {contextMenu.file.mimeType === 'application/vnd.google-apps.folder' ? (
                                <div className="context-menu-item" onClick={() => handleFolderDownload(contextMenu.file)}>
                                    <span>📥 Download as ZIP</span>
                                </div>
                            ) : (
                                <div className="context-menu-item" onClick={() => handleFileDownload(contextMenu.file)}>
                                    <span>📥 Download</span>
                                </div>
                            )}
                            <div className="context-menu-item" onClick={() => window.open(contextMenu.file.webViewLink, '_blank')}>
                                <span>🔗 Open in Drive</span>
                            </div>
                            <div className="context-menu-item delete-item" onClick={() => handleDelete(contextMenu.file)}>
                                <span>🗑️ Delete</span>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="context-menu-item" onClick={handleCreateFolder}>
                                <span>📂 New Folder</span>
                            </div>
                            <div className="context-menu-item" onClick={handleUploadClick}>
                                <span>📤 Upload File</span>
                            </div>
                        </>
                    )}
                </div>
            )}

            <FolderModal
                isOpen={isFolderModalOpen}
                onClose={() => setIsFolderModalOpen(false)}
                onCreate={handleSubmitFolder}
            />

            <ConfirmModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false, file: null })}
                onConfirm={confirmDelete}
                title="Delete File"
                message={`Are you sure you want to delete "${deleteModal.file?.name}"?`}
                confirmText="Delete"
                isDanger={true}
            />

            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                style={{ display: 'none' }}
            />

            {uploading && (
                <div className="upload-overlay">
                    <div className="upload-spinner-container">
                        <div className="spinner"></div>
                        <p>Uploading file...</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FileList;
