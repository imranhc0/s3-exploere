import { useState, useRef } from 'react';
import { Upload, X, File, CheckCircle, AlertCircle } from 'lucide-react';
import { S3Service } from '../services/s3Service';

export default function FileUpload({ credentials, bucketName, currentPrefix, onUploadComplete }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadQueue, setUploadQueue] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  const s3Service = new S3Service(credentials);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    addFilesToQueue(files);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    addFilesToQueue(files);
    // Reset the input
    e.target.value = '';
  };

  const addFilesToQueue = (files) => {
    const newFiles = files.map(file => ({
      id: Date.now() + Math.random(),
      file,
      name: file.name,
      size: file.size,
      status: 'pending', // pending, uploading, completed, error
      progress: 0,
      error: null
    }));

    setUploadQueue(prev => [...prev, ...newFiles]);
  };

  const removeFromQueue = (fileId) => {
    setUploadQueue(prev => prev.filter(item => item.id !== fileId));
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  const uploadFiles = async () => {
    if (!bucketName || uploadQueue.length === 0) return;

    setIsUploading(true);

    for (const fileItem of uploadQueue) {
      if (fileItem.status !== 'pending') continue;

      // Update status to uploading
      setUploadQueue(prev => prev.map(item => 
        item.id === fileItem.id 
          ? { ...item, status: 'uploading', progress: 0 }
          : item
      ));

      try {
        const key = currentPrefix + fileItem.file.name;
        
        await s3Service.uploadFile(
          bucketName,
          key,
          fileItem.file,
          (progress) => {
            setUploadQueue(prev => prev.map(item => 
              item.id === fileItem.id 
                ? { ...item, progress: progress.percentage }
                : item
            ));
          }
        );

        // Mark as completed
        setUploadQueue(prev => prev.map(item => 
          item.id === fileItem.id 
            ? { ...item, status: 'completed', progress: 100 }
            : item
        ));

      } catch (error) {
        // Mark as error
        setUploadQueue(prev => prev.map(item => 
          item.id === fileItem.id 
            ? { ...item, status: 'error', error: error.message }
            : item
        ));
      }
    }

    setIsUploading(false);
    onUploadComplete?.();
  };

  const clearCompleted = () => {
    setUploadQueue(prev => prev.filter(item => item.status !== 'completed'));
  };

  const clearAll = () => {
    setUploadQueue([]);
  };

  if (!bucketName) {
    return (
      <div className="bg-gray-50 rounded-lg p-6 text-center">
        <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
        <p className="text-gray-500">Select a bucket to upload files</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b">
        <h3 className="text-lg font-semibold text-gray-900">Upload Files</h3>
        <p className="text-sm text-gray-500 mt-1">
          Upload to: {bucketName}{currentPrefix ? `/${currentPrefix}` : ''}
        </p>
      </div>

      {/* Drop Zone */}
      <div
        className={`m-6 border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          isDragOver 
            ? 'border-blue-400 bg-blue-50' 
            : 'border-gray-300 hover:border-gray-400'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-lg font-medium text-gray-900 mb-2">
          Drop files here or click to browse
        </p>
        <p className="text-sm text-gray-500 mb-4">
          Support for multiple files
        </p>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Choose Files
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* Upload Queue */}
      {uploadQueue.length > 0 && (
        <div className="border-t">
          <div className="p-4 bg-gray-50 flex items-center justify-between">
            <h4 className="font-medium text-gray-900">
              Upload Queue ({uploadQueue.length} files)
            </h4>
            <div className="flex space-x-2">
              <button
                onClick={clearCompleted}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Clear Completed
              </button>
              <button
                onClick={clearAll}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Clear All
              </button>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto">
            {uploadQueue.map((fileItem) => (
              <div key={fileItem.id} className="p-4 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center flex-1 min-w-0">
                    <File className="h-5 w-5 text-gray-400 mr-3 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {fileItem.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatFileSize(fileItem.size)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    {fileItem.status === 'completed' && (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    )}
                    {fileItem.status === 'error' && (
                      <AlertCircle className="h-5 w-5 text-red-500" />
                    )}
                    <button
                      onClick={() => removeFromQueue(fileItem.id)}
                      className="p-1 text-gray-400 hover:text-red-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                {fileItem.status === 'uploading' && (
                  <div className="mt-2">
                    <div className="bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${fileItem.progress}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {fileItem.progress}% uploaded
                    </p>
                  </div>
                )}

                {/* Error Message */}
                {fileItem.status === 'error' && (
                  <p className="text-xs text-red-600 mt-1">
                    Error: {fileItem.error}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="p-4 bg-gray-50">
            <button
              onClick={uploadFiles}
              disabled={isUploading || uploadQueue.every(f => f.status !== 'pending')}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUploading ? 'Uploading...' : 'Upload Files'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
