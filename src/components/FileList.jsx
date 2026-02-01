import React, { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchFiles, navigateToFolder } from '../store/slices/driveSlice';
import api, { getFileContentUrl } from '../services/api';
import './FileList.css';

const FileList = () => {
    const dispatch = useDispatch();
    const { selectedAccountId, files, nextPageToken, status, currentFolderId, navigationPath } = useSelector((state) => state.drive);

    const [selectedFile, setSelectedFile] = useState(null);
    const [contextMenu, setContextMenu] = useState(null);
    const menuRef = useRef(null);

    useEffect(() => {
        dispatch(fetchFiles({ accountId: selectedAccountId, folderId: currentFolderId }));
    }, [selectedAccountId, currentFolderId, dispatch]);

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
            dispatch(fetchFiles({ accountId: selectedAccountId, pageToken: nextPageToken, folderId: currentFolderId }));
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

    const handleContextMenu = (e, file) => {
        e.preventDefault();
        setContextMenu({
            x: e.clientX,
            y: e.clientY,
            file: file
        });
    };

    const handleDownload = (file) => {
        const url = getFileContentUrl(file.id, file.account_id || selectedAccountId, 'download');

        // Create a hidden anchor element to trigger the download
        // The backend will handle Content-Disposition: attachment
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', file.name);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setContextMenu(null);
    };

    if (status === 'loading' && files.length === 0) return <div className="file-list-placeholder">Loading files...</div>;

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

            <h3>Files</h3>
            {files.length === 0 ? <p>No files found.</p> : (
                <div className="scroll-container">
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
                            src={getFileContentUrl(selectedFile.id, selectedFile.account_id || selectedAccountId)}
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
                    <div className="context-menu-item" onClick={() => handleDownload(contextMenu.file)}>
                        <span>📥 Download</span>
                    </div>
                    <div className="context-menu-item" onClick={() => window.open(contextMenu.file.webViewLink, '_blank')}>
                        <span>🔗 Open in Drive</span>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FileList;
