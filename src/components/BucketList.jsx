import { useState, useEffect } from 'react';
import { Folder, RefreshCw, AlertCircle } from 'lucide-react';
import { S3Service } from '../services/s3Service';

export default function BucketList({ credentials, onBucketSelect, selectedBucket }) {
  const [buckets, setBuckets] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const s3Service = new S3Service(credentials);

  const loadBuckets = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const bucketList = await s3Service.listBuckets();
      setBuckets(bucketList);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (credentials) {
      loadBuckets();
    }
  }, [credentials]);

  const formatDate = (date) => {
    if (!date) return 'Unknown';
    return new Date(date).toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm ring-1 ring-gray-900/5 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-900 tracking-wide">Buckets</h2>
          <RefreshCw className="h-4 w-4 text-gray-400 animate-spin" />
        </div>
        <div className="space-y-2">
          <div className="h-4 bg-gray-100 rounded" />
          <div className="h-4 bg-gray-100 rounded w-3/4" />
          <div className="h-4 bg-gray-100 rounded w-2/3" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm ring-1 ring-gray-900/5 p-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-900 tracking-wide">Buckets</h2>
          <button
            onClick={loadBuckets}
            className="p-1 text-gray-400 hover:text-gray-600"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
        <div className="text-center py-6">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-2" />
          <p className="text-sm text-red-600 mb-3">{error}</p>
          <button
            onClick={loadBuckets}
            className="inline-flex items-center rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm ring-1 ring-gray-900/5">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <h2 className="text-sm font-semibold text-gray-900 tracking-wide">
          Buckets <span className="text-gray-400 font-normal">({buckets.length})</span>
        </h2>
        <button
          onClick={loadBuckets}
          className="p-1 text-gray-400 hover:text-gray-600"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {buckets.length === 0 ? (
        <div className="text-center py-10">
          <Folder className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="text-sm text-gray-500">No buckets found</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {buckets.map((bucket) => (
            <button
              key={bucket.Name}
              onClick={() => onBucketSelect(bucket.Name)}
              className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${
                selectedBucket === bucket.Name ? 'bg-blue-50/50 border-l-2 border-blue-600' : ''
              }`}
            >
              <div className="flex items-center">
                <Folder className="h-4 w-4 text-blue-600 mr-3 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {bucket.Name}
                  </p>
                  <p className="text-xs text-gray-500">
                    Created {formatDate(bucket.CreationDate)}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
