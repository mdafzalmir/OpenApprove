import 'server-only'

import {
  DeleteObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

import { PRESIGN_EXPIRES_SECONDS } from '@/lib/constants/uploads'
import { getEnv, isR2Configured, r2Endpoint } from '@/lib/env'
import { UnavailableError } from '@/server/errors'

let client: S3Client | undefined

function s3(): S3Client {
  const env = getEnv()
  client ??= new S3Client({
    region: 'auto',
    endpoint: r2Endpoint(env),
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID ?? '',
      secretAccessKey: env.R2_SECRET_ACCESS_KEY ?? '',
    },
    // R2 rejects the SDK's default CRC32 checksums on presigned PUTs.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  })
  return client
}

const NOT_CONFIGURED =
  'File storage is not set up yet. Add the R2 settings (see docs/cloudflare-r2.md) and restart.'

/**
 * Cloudflare R2 access for direct browser uploads (presign, verify, delete).
 * Credentials never leave the server; the browser only gets a short-lived signed URL.
 */
export class StorageGateway {
  /** True when every R2 variable is set. */
  get configured(): boolean {
    return isR2Configured()
  }

  private bucket(): string {
    if (!this.configured) throw new UnavailableError(NOT_CONFIGURED)
    return getEnv().R2_BUCKET ?? ''
  }

  /**
   * Signed PUT URL valid for PRESIGN_EXPIRES_SECONDS. Content-Type and Content-Length are
   * signed, so the browser cannot upload a different type or size than it declared.
   * @throws UnavailableError when R2 is not configured
   */
  async presignPut(
    key: string,
    contentType: string,
    contentLength: number,
  ): Promise<{ url: string; headers: Record<string, string> }> {
    const command = new PutObjectCommand({
      Bucket: this.bucket(),
      Key: key,
      ContentType: contentType,
      ContentLength: contentLength,
    })
    const url = await getSignedUrl(s3(), command, {
      expiresIn: PRESIGN_EXPIRES_SECONDS,
      signableHeaders: new Set(['content-type', 'content-length']),
    })
    return { url, headers: { 'Content-Type': contentType } }
  }

  /** Size and type of an uploaded object, or null when it does not exist. */
  async head(key: string): Promise<{ size: number; contentType: string | null } | null> {
    try {
      const res = await s3().send(new HeadObjectCommand({ Bucket: this.bucket(), Key: key }))
      return { size: res.ContentLength ?? 0, contentType: res.ContentType ?? null }
    } catch (error) {
      const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata
        ?.httpStatusCode
      if (status === 404) return null
      throw error
    }
  }

  /** Deletes an object. Deleting a missing object is not an error. */
  async delete(key: string): Promise<void> {
    await s3().send(new DeleteObjectCommand({ Bucket: this.bucket(), Key: key }))
  }
}
