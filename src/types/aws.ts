export interface CognitoIdentityConfig {
  identityPoolId: string;
  region: string;
}

export interface S3Object {
  Key?: string;
  LastModified?: Date;
  ETag?: string;
  Size?: number;
  StorageClass?: string;
  Owner?: {
    DisplayName?: string;
    ID?: string;
  };
}

export interface S3Bucket {
  Name?: string;
  CreationDate?: Date;
}

export interface S3ListObjectsResponse {
  Contents?: S3Object[];
  CommonPrefixes?: Array<{ Prefix?: string }>;
  IsTruncated?: boolean;
  NextContinuationToken?: string;
  Prefix?: string;
}

export interface FileUploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface S3Error {
  message: string;
  code?: string;
  statusCode?: number;
}
