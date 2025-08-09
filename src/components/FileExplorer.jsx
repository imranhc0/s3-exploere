import { useState, useRef } from 'react';
import BucketList from './BucketList';
import ObjectList from './ObjectList';
import Toolbar from './Toolbar';
import FileUpload from './FileUpload';

export default function FileExplorer({ credentials }) {
  const [selectedBucket, setSelectedBucket] = useState(null);
  const [currentPrefix, setCurrentPrefix] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const objectListRef = useRef(null);

  const handleBucketSelect = (bucketName) => {
    setSelectedBucket(bucketName);
    setCurrentPrefix(''); // Reset to root when switching buckets
    setShowUpload(false); // Hide upload when switching buckets
  };

  const handlePrefixChange = (prefix) => {
    setCurrentPrefix(prefix);
  };

  const handleRefresh = () => {
    // Trigger refresh of object list
    objectListRef.current?.loadObjects?.();
  };

  const handleUploadComplete = () => {
    handleRefresh();
  };

  const handleToggleUpload = () => {
    setShowUpload(!showUpload);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bucket List - Left Panel */}
        <div className="lg:col-span-1">
          <BucketList
            credentials={credentials}
            onBucketSelect={handleBucketSelect}
            selectedBucket={selectedBucket}
          />
        </div>

        {/* Main Panel */}
        <div className="lg:col-span-2 space-y-6">
          {/* Toolbar */}
          <Toolbar
            credentials={credentials}
            bucketName={selectedBucket}
            currentPrefix={currentPrefix}
            onRefresh={handleRefresh}
            onToggleUpload={handleToggleUpload}
            showUpload={showUpload}
          />

          {/* Upload Component */}
          {showUpload && (
            <div className="bg-white rounded-xl shadow-sm ring-1 ring-gray-900/5">
              <FileUpload
                credentials={credentials}
                bucketName={selectedBucket}
                currentPrefix={currentPrefix}
                onUploadComplete={handleUploadComplete}
              />
            </div>
          )}

          {/* Object List */}
          <ObjectList
            ref={objectListRef}
            credentials={credentials}
            bucketName={selectedBucket}
            currentPrefix={currentPrefix}
            onPrefixChange={handlePrefixChange}
          />
        </div>
      </div>
    </div>
  );
}
