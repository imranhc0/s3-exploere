import { useState } from 'react';
import { FolderPlus, Upload as UploadIcon } from 'lucide-react';
import { S3Service } from '../services/s3Service';

export default function Toolbar({ 
  credentials, 
  bucketName, 
  currentPrefix, 
  onRefresh, 
  onToggleUpload,
  showUpload 
}) {
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const s3Service = new S3Service(credentials);

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!folderName.trim() || !bucketName) return;

    setIsCreating(true);
    try {
      const folderPath = currentPrefix + folderName.trim();
      await s3Service.createFolder(bucketName, folderPath);
      
      setFolderName('');
      setShowCreateFolder(false);
      onRefresh?.();
    } catch (error) {
      alert(`Failed to create folder: ${error.message}`);
    } finally {
      setIsCreating(false);
    }
  };

  if (!bucketName) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow p-4 mb-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setShowCreateFolder(!showCreateFolder)}
            className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            <FolderPlus className="h-4 w-4 mr-2" />
            New Folder
          </button>

          <button
            onClick={onToggleUpload}
            className={`flex items-center px-3 py-2 text-sm font-medium rounded-md ${
              showUpload
                ? 'text-blue-700 bg-blue-50 border border-blue-200'
                : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
            }`}
          >
            <UploadIcon className="h-4 w-4 mr-2" />
            Upload Files
          </button>
        </div>

        <div className="text-sm text-gray-500">
          Current path: /{currentPrefix || 'root'}
        </div>
      </div>

      {/* Create Folder Form */}
      {showCreateFolder && (
        <form onSubmit={handleCreateFolder} className="mt-4 p-4 bg-gray-50 rounded-md">
          <div className="flex items-center space-x-3">
            <div className="flex-1">
              <label htmlFor="folderName" className="sr-only">
                Folder name
              </label>
              <input
                type="text"
                id="folderName"
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder="Enter folder name"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={!folderName.trim() || isCreating}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreating ? 'Creating...' : 'Create'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreateFolder(false);
                setFolderName('');
              }}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
