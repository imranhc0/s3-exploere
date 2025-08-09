import { useState, useEffect } from 'react';
import CredentialForm from './components/CredentialForm';
import FileExplorer from './components/FileExplorer';
import { CredentialService } from './services/credentialService';

function App() {
  const [credentials, setCredentials] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for existing credentials on app load
    const existingCredentials = CredentialService.getCredentials();
    if (existingCredentials) {
      setCredentials(existingCredentials);
    }
    setIsLoading(false);
  }, []);

  const handleCredentialsSet = (newCredentials) => {
    setCredentials(newCredentials);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen app-bg">
      <header className="sticky top-0 z-10 border-b bg-white/70 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-500 to-fuchsia-500 text-white flex items-center justify-center text-xs font-extrabold shadow-sm">S3</div>
              <div className="leading-tight">
                <div className="font-semibold text-gray-900 tracking-tight">S3 Explorer</div>
                <div className="text-xs text-gray-500">Client-only S3 manager</div>
              </div>
            </div>
            {credentials ? (
              <button onClick={() => handleCredentialsSet(null)} className="btn-outline">Change credentials</button>
            ) : (
              <span className="hidden md:inline-block text-xs text-gray-500">Provide Cognito Identity Pool to start</span>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {!credentials ? (
          <div className="grid place-items-center min-h-[60vh]">
            <div className="gradient-card">
              <div className="card p-6 sm:p-8">
                <div className="mb-6 text-center">
                  <h1 className="text-2xl sm:text-3xl font-bold brand-gradient">Welcome to S3 Explorer</h1>
                  <p className="mt-2 text-sm text-gray-600">Enter your Cognito Identity Pool ID and Region to connect.</p>
                </div>
                <CredentialForm onCredentialsSet={handleCredentialsSet} />
              </div>
            </div>
          </div>
        ) : (
          <FileExplorer credentials={credentials} />
        )}
      </main>
    </div>
  );
}

export default App;
