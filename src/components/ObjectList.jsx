import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import {
  File,
  Folder,
  Download,
  Trash2,
  RefreshCw,
  AlertCircle,
  ChevronRight,
  Home
} from 'lucide-react';
import { S3Service } from '../services/s3Service';

const ObjectList = forwardRef(({ credentials, bucketName, currentPrefix = '', onPrefixChange }, ref) => {
  const [objects, setObjects] = useState([]);
  const [folders, setFolders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedObjects, setSelectedObjects] = useState(new Set());

  const s3Service = new S3Service(credentials);

  const loadObjects = async () => {
    if (!bucketName) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await s3Service.listObjects(bucketName, currentPrefix);
      
      // Separate folders and files
      const folderList = response.CommonPrefixes?.map(prefix => ({
        name: prefix.Prefix?.replace(currentPrefix, '').replace('/', ''),
        fullPath: prefix.Prefix,
        type: 'folder'
      })) || [];

      const fileList = response.Contents?.filter(obj => 
        obj.Key !== currentPrefix && !obj.Key?.endsWith('/')
      ).map(obj => ({
        ...obj,
        name: obj.Key?.replace(currentPrefix, ''),
        type: 'file'
      })) || [];

      setFolders(folderList);
      setObjects(fileList);
      setSelectedObjects(new Set());
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Expose loadObjects method to parent component
  useImperativeHandle(ref, () => ({
    loadObjects
  }));

  useEffect(() => {
    loadObjects();
  }, [bucketName, currentPrefix]);

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  const formatDate = (date) => {
    if (!date) return 'Unknown';
    return new Date(date).toLocaleDateString();
  };

  const handleFolderClick = (folderPath) => {
    onPrefixChange(folderPath);
  };

  const handleDownload = async (objectKey) => {
    try {
      const blob = await s3Service.downloadObject(bucketName, objectKey);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = objectKey.split('/').pop() || 'download';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(`Failed to download file: ${err.message}`);
    }
  };

  const handleDelete = async (objectKey) => {
    if (!confirm(`Are you sure you want to delete "${objectKey}"?`)) return;

    try {
      await s3Service.deleteObject(bucketName, objectKey);
      loadObjects(); // Refresh the list
    } catch (err) {
      alert(`Failed to delete file: ${err.message}`);
    }
  };

  const toggleObjectSelection = (objectKey) => {
    const newSelection = new Set(selectedObjects);
    if (newSelection.has(objectKey)) {
      newSelection.delete(objectKey);
    } else {
      newSelection.add(objectKey);
    }
    setSelectedObjects(newSelection);
  };

  const getBreadcrumbs = () => {
    if (!currentPrefix) return [];
    const parts = currentPrefix.split('/').filter(Boolean);
    const breadcrumbs = [];
    let path = '';
    
    for (const part of parts) {
      path += part + '/';
      breadcrumbs.push({ name: part, path });
    }
    
    return breadcrumbs;
  };

  if (!bucketName) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-8">
          <Folder className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">Select a bucket to view its contents</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm ring-1 ring-gray-900/5">
      {/* Header with breadcrumbs */}
      <div className="px-4 py-3 border-b">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-gray-900 tracking-wide">
            {bucketName}
          </h2>
          <button
            onClick={loadObjects}
            className="p-1 text-gray-400 hover:text-gray-600"
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        {/* Breadcrumb navigation */}
        <nav className="flex items-center flex-wrap gap-1 text-xs text-gray-500">
          <button
            onClick={() => onPrefixChange('')}
            className="flex items-center hover:text-gray-700 rounded px-1.5 py-0.5 bg-gray-50"
            title="Root"
          >
            <Home className="h-3.5 w-3.5" />
          </button>
          {getBreadcrumbs().map((crumb, index) => (
            <div key={index} className="flex items-center">
              <ChevronRight className="h-3.5 w-3.5 mx-1" />
              <button
                onClick={() => onPrefixChange(crumb.path)}
                className="hover:text-gray-700 rounded px-1.5 py-0.5 hover:bg-gray-50"
              >
                {crumb.name}
              </button>
            </div>
          ))}
        </nav>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="text-center py-10">
          <RefreshCw className="h-6 w-6 text-gray-400 animate-spin mx-auto mb-2" />
          <p className="text-sm text-gray-500">Loading...</p>
        </div>
      ) : error ? (
        <div className="text-center py-10">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-2" />
          <p className="text-sm text-red-600 mb-3">{error}</p>
          <button
            onClick={loadObjects}
            className="inline-flex items-center rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {folders.length === 0 && objects.length === 0 ? (
            <div className="text-center py-12">
              <File className="h-10 w-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500">This folder is empty</p>
            </div>
          ) : (
            <>
              {/* Folders */}
              {folders.map((folder) => (
                <div
                  key={folder.fullPath}
                  className="flex items-center px-4 py-3 hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleFolderClick(folder.fullPath)}
                >
                  <Folder className="h-4 w-4 text-blue-600 mr-3 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {folder.name}
                    </p>
                    <p className="text-xs text-gray-500">Folder</p>
                  </div>
                </div>
              ))}

              {/* Files */}
              {objects.map((object) => (
                <div
                  key={object.Key}
                  className="flex items-center px-4 py-3 hover:bg-gray-50"
                >
                  <input
                    type="checkbox"
                    checked={selectedObjects.has(object.Key)}
                    onChange={() => toggleObjectSelection(object.Key)}
                    className="mr-3 rounded border-gray-300"
                  />
                  <File className="h-4 w-4 text-gray-400 mr-3 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {object.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(object.Size)} • {formatDate(object.LastModified)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDownload(object.Key)}
                      className="p-1.5 text-gray-400 hover:text-blue-600"
                      title="Download"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(object.Key)}
                      className="p-1.5 text-gray-400 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
});

ObjectList.displayName = 'ObjectList';

export default ObjectList;
