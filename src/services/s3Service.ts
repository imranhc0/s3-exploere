import { 
  S3Client, 
  ListBucketsCommand, 
  ListObjectsV2Command,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand
} from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { fromCognitoIdentityPool } from '@aws-sdk/credential-providers';
import { CognitoIdentityConfig, S3Bucket, S3ListObjectsResponse, FileUploadProgress, S3Error } from '../types/aws';

export class S3Service {
  private client: S3Client | null = null;

  constructor(config?: CognitoIdentityConfig) {
    if (config) {
      this.initializeClient(config);
    }
  }

  initializeClient(config: CognitoIdentityConfig): void {
    this.client = new S3Client({
      region: config.region,
      credentials: fromCognitoIdentityPool({
        identityPoolId: config.identityPoolId,
        clientConfig: { region: config.region },
      }),
    });
  }

  private ensureClient(): S3Client {
    if (!this.client) {
      throw new Error('S3 client not initialized. Please provide credentials first.');
    }
    return this.client;
  }

  async testConnection(): Promise<boolean> {
    try {
      const client = this.ensureClient();
      await client.send(new ListBucketsCommand({}));
      return true;
    } catch (error) {
      console.error('Connection test failed:', error);
      return false;
    }
  }

  async listBuckets(): Promise<S3Bucket[]> {
    try {
      const client = this.ensureClient();
      const response = await client.send(new ListBucketsCommand({}));
      return response.Buckets || [];
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async listObjects(
    bucketName: string, 
    prefix?: string, 
    continuationToken?: string,
    maxKeys: number = 1000
  ): Promise<S3ListObjectsResponse> {
    try {
      const client = this.ensureClient();
      const command = new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: prefix,
        Delimiter: '/',
        MaxKeys: maxKeys,
        ContinuationToken: continuationToken,
      });

      const response = await client.send(command);
      
      return {
        Contents: response.Contents || [],
        CommonPrefixes: response.CommonPrefixes || [],
        IsTruncated: response.IsTruncated,
        NextContinuationToken: response.NextContinuationToken,
        Prefix: response.Prefix,
      };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async downloadObject(bucketName: string, key: string): Promise<Blob> {
    try {
      const client = this.ensureClient();
      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
      });

      const response = await client.send(command);
      
      if (!response.Body) {
        throw new Error('No data received from S3');
      }

      // Convert the stream to a blob
      const chunks: BlobPart[] = [];
      const reader = response.Body.transformToWebStream().getReader();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }

      return new Blob(chunks as BlobPart[]);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async uploadFile(
    bucketName: string, 
    key: string, 
    file: File,
    onProgress?: (progress: FileUploadProgress) => void
  ): Promise<void> {
    try {
      const client = this.ensureClient();
      
      const upload = new Upload({
        client,
        params: {
          Bucket: bucketName,
          Key: key,
          Body: file,
          ContentType: file.type || 'application/octet-stream',
        },
      });

      if (onProgress) {
        upload.on('httpUploadProgress', (progress) => {
          if (progress.loaded && progress.total) {
            onProgress({
              loaded: progress.loaded,
              total: progress.total,
              percentage: Math.round((progress.loaded / progress.total) * 100),
            });
          }
        });
      }

      await upload.done();
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async deleteObject(bucketName: string, key: string): Promise<void> {
    try {
      const client = this.ensureClient();
      const command = new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      });

      await client.send(command);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async deleteObjects(bucketName: string, keys: string[]): Promise<void> {
    try {
      const client = this.ensureClient();
      const command = new DeleteObjectsCommand({
        Bucket: bucketName,
        Delete: {
          Objects: keys.map(key => ({ Key: key })),
        },
      });

      await client.send(command);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async createFolder(bucketName: string, folderPath: string): Promise<void> {
    try {
      const client = this.ensureClient();
      const key = folderPath.endsWith('/') ? folderPath : `${folderPath}/`;
      
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: '',
      });

      await client.send(command);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  private handleError(error: any): S3Error {
    const message = error.message || 'An unknown error occurred';
    const code = error.name || error.Code;
    const statusCode = error.$metadata?.httpStatusCode;

    return {
      message,
      code,
      statusCode,
    };
  }
}
