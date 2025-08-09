import { CognitoIdentityConfig } from '../types/aws';

const CREDENTIALS_KEY = 's3-explorer-cognito';

export class CredentialService {
  static saveCredentials(cfg: CognitoIdentityConfig): void {
    try {
      const encrypted = btoa(JSON.stringify(cfg));
      localStorage.setItem(CREDENTIALS_KEY, encrypted);
    } catch (error) {
      console.error('Failed to save config:', error);
      throw new Error('Failed to save configuration');
    }
  }

  static getCredentials(): CognitoIdentityConfig | null {
    try {
      const encrypted = localStorage.getItem(CREDENTIALS_KEY);
      if (!encrypted) return null;
      const decrypted = atob(encrypted);
      return JSON.parse(decrypted) as CognitoIdentityConfig;
    } catch (error) {
      console.error('Failed to retrieve config:', error);
      return null;
    }
  }

  static clearCredentials(): void {
    localStorage.removeItem(CREDENTIALS_KEY);
  }

  static hasCredentials(): boolean {
    return localStorage.getItem(CREDENTIALS_KEY) !== null;
  }

  static validateCredentials(cfg: CognitoIdentityConfig): string[] {
    const errors: string[] = [];

    if (!cfg.identityPoolId?.trim()) {
      errors.push('Identity Pool ID is required');
    }

    if (!cfg.region?.trim()) {
      errors.push('Region is required');
    }

    // Basic format hint (not strict; identityPoolId contains a UUID)
    if (cfg.identityPoolId && !/^[a-z0-9-]+:[0-9a-f-]{36}$/i.test(cfg.identityPoolId)) {
      errors.push('Identity Pool ID should look like region:uuid');
    }

    return errors;
  }
}
