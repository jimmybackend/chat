import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { config } from '../config/index.js';

let s3Client: S3Client | null = null;

const getS3Client = (): S3Client => {
  if (!s3Client) {
    s3Client = new S3Client({
      endpoint: config.s3.endpoint,
      region: config.s3.region,
      credentials: {
        accessKeyId: config.s3.accessKey,
        secretAccessKey: config.s3.secretKey,
      },
      forcePathStyle: true, // Necesario para MinIO
    });
  }
  return s3Client;
};

// Generar URL firmada para subida (upload)
export const generateUploadUrl = async (
  key: string,
  mimeType: string,
  expiresInSeconds: number = 900 // 15 minutos
): Promise<string> => {
  const command = new PutObjectCommand({
    Bucket: config.s3.bucket,
    Key: key,
    ContentType: mimeType,
  });

  const url = await getSignedUrl(getS3Client(), command, { expiresIn: expiresInSeconds });
  return url;
};

// Generar URL firmada para descarga (download)
export const generateDownloadUrl = async (
  key: string,
  expiresInSeconds: number = 3600 // 1 hora
): Promise<string> => {
  const command = new GetObjectCommand({
    Bucket: config.s3.bucket,
    Key: key,
  });

  const url = await getSignedUrl(getS3Client(), command, { expiresIn: expiresInSeconds });
  return url;
};

// Subir archivo directamente (para procesamiento interno)
export const uploadFile = async (
  key: string,
  body: Buffer | Uint8Array,
  mimeType: string
): Promise<void> => {
  const command = new PutObjectCommand({
    Bucket: config.s3.bucket,
    Key: key,
    Body: body,
    ContentType: mimeType,
  });

  await getS3Client().send(command);
};

// Eliminar archivo
export const deleteFile = async (key: string): Promise<void> => {
  const command = new DeleteObjectCommand({
    Bucket: config.s3.bucket,
    Key: key,
  });

  await getS3Client().send(command);
};

// Generar key único para archivos
export const generateS3Key = (userId: string, filename: string): string => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  const encodedFilename = encodeURIComponent(filename.replace(/\s+/g, '-'));
  return `users/${userId}/${timestamp}-${random}-${encodedFilename}`;
};

// Obtener metadata de archivo
export const getFileUrl = (key: string): string => {
  // Para MinIO local o S3 real
  return `${config.s3.endpoint}/${config.s3.bucket}/${key}`;
};
