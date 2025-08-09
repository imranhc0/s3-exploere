import { useState } from 'react';
import { TestTube, Save, Trash2 } from 'lucide-react';
import { CredentialService } from '../services/credentialService';
import { S3Service } from '../services/s3Service';

export default function CredentialForm({ onCredentialsSet }) {
  const [credentials, setCredentials] = useState({
    identityPoolId: '',
    region: 'us-east-1'
  });
  const [isLoading, setIsLoading] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [errors, setErrors] = useState([]);

  // Load existing config on component mount
  useState(() => {
    const existing = CredentialService.getCredentials();
    if (existing) setCredentials(existing);
  }, []);

  const handleInputChange = (field, value) => {
    setCredentials(prev => ({ ...prev, [field]: value }));
    setTestResult(null);
    setErrors([]);
  };

  const validateForm = () => {
    const validationErrors = CredentialService.validateCredentials(credentials);
    setErrors(validationErrors);
    return validationErrors.length === 0;
  };

  const handleTestConnection = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    setTestResult(null);

    try {
      const s3Service = new S3Service(credentials);
      const isConnected = await s3Service.testConnection();
      setTestResult({ success: isConnected, message: isConnected ? 'Connection successful!' : 'Connection failed. Check identity pool and region.' });
    } catch (error) {
      setTestResult({ success: false, message: `Connection failed: ${error.message}` });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveCredentials = () => {
    if (!validateForm()) return;

    try {
      CredentialService.saveCredentials(credentials);
      onCredentialsSet(credentials);
      setTestResult({ success: true, message: 'Settings saved successfully!' });
    } catch (error) {
      setTestResult({ success: false, message: `Failed to save settings: ${error.message}` });
    }
  };

  const handleClearCredentials = () => {
    CredentialService.clearCredentials();
    setCredentials({ identityPoolId: '', region: 'us-east-1' });
    setTestResult(null);
    setErrors([]);
    onCredentialsSet(null);
  };

  const regions = [
    'us-east-1', 'us-east-2', 'us-west-1', 'us-west-2',
    'eu-west-1', 'eu-west-2', 'eu-west-3', 'eu-central-1',
    'ap-southeast-1', 'ap-southeast-2', 'ap-northeast-1', 'ap-northeast-2',
    'ap-south-1', 'sa-east-1', 'ca-central-1'
  ];

  return (
    <div className="max-w-lg w-full mx-auto">
      <div className="bg-white/90 shadow-lg ring-1 ring-black/5 rounded-2xl p-6 sm:p-8">
        <div className="mb-6 text-center">
          <h2 className="text-xl font-semibold text-gray-900">Connect your AWS account</h2>
          <p className="text-sm text-gray-500 mt-1">Provide your Cognito Identity Pool ID and Region. Nothing leaves your browser.</p>
        </div>

        {errors.length > 0 && (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3">
            <ul className="text-sm text-red-700 space-y-1">
              {errors.map((error, index) => (
                <li key={index}>• {error}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5">
          <div>
            <label htmlFor="identityPoolId" className="block text-sm font-medium text-gray-700">
              Cognito Identity Pool ID
            </label>
            <input
              type="text"
              id="identityPoolId"
              value={credentials.identityPoolId}
              onChange={(e) => handleInputChange('identityPoolId', e.target.value)}
              className="input mt-1"
              placeholder="us-east-1:xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            />
          </div>

          <div>
            <label htmlFor="region" className="block text-sm font-medium text-gray-700">
              Region
            </label>
            <select
              id="region"
              value={credentials.region}
              onChange={(e) => handleInputChange('region', e.target.value)}
              className="select mt-1"
            >
              {regions.map(region => (
                <option key={region} value={region}>{region}</option>
              ))}
            </select>
          </div>
        </div>

        {testResult && (
          <div className={`mt-4 p-3 rounded-md ${
            testResult.success
              ? 'bg-green-50 border border-green-200 text-green-700'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}>
            {testResult.message}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={handleTestConnection}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
          >
            <TestTube className="h-4 w-4" />
            {isLoading ? 'Testing...' : 'Test connection'}
          </button>

          <button
            onClick={handleSaveCredentials}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:from-blue-500 hover:to-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <Save className="h-4 w-4" />
            Save
          </button>

          <button
            onClick={handleClearCredentials}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium text-gray-700 border border-gray-300 shadow-sm hover:bg-gray-50"
            title="Clear credentials"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 text-xs text-gray-500 flex items-start gap-2">
          <span>⚠️</span>
          <p>Credentials are stored locally in your browser and never sent to our servers.</p>
        </div>
      </div>
    </div>
  );
}
