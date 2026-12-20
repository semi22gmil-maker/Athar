import {
  BadRequestException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Storage } from "@google-cloud/storage";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";

const SIDECAR = "http://127.0.0.1:1106";

const storage = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${SIDECAR}/token`,
    type: "external_account",
    credential_source: {
      url: `${SIDECAR}/credential`,
      format: { type: "json", subject_token_field_name: "access_token" },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

@Injectable()
export class StorageService {
  constructor(private readonly prisma: PrismaService) {}

  async requestUploadUrl(name: string, size: number, contentType: string) {
    this.assertStorageConfigured();
    if (size > 3 * 1024 * 1024) {
      throw new PayloadTooLargeException("حجم الصورة أكبر من الحد المسموح");
    }
    const objectId = randomUUID();
    const { bucketName, objectName } = this.parsePath(
      `${this.privateDirectory()}/${objectId}`,
    );
    const uploadURL = await this.signUrl(bucketName, objectName, "PUT", 900, contentType);
    return {
      uploadURL,
      objectPath: `/objects/${objectId}`,
      metadata: { name, size, contentType },
    };
  }

  async assertUploadMatches(path: string, mimeType: string, sizeBytes: number) {
    this.assertStorageConfigured();
    const file = this.fileForPath(path);
    let metadata;
    try {
      [metadata] = await file.getMetadata();
    } catch {
      throw new NotFoundException("الصورة غير موجودة");
    }
    const actualSize = Number(metadata.size ?? 0);
    const actualType = metadata.contentType ?? "";
    if (actualSize > 3 * 1024 * 1024) {
      throw new PayloadTooLargeException("يجب ألا يتجاوز حجم الصورة 3 ميغابايت");
    }
    if (actualSize !== sizeBytes || actualSize < 1) {
      throw new BadRequestException("حجم الصورة لا يطابق الملف المرفوع");
    }
    if (actualType !== mimeType) {
      throw new BadRequestException("نوع الصورة لا يطابق الملف المرفوع");
    }
  }

  async canReadObject(path: string, userId?: string) {
    const photo = await this.prisma.reportPhoto.findFirst({
      where: { fileUrl: path },
      include: {
        report: {
          select: {
            status: true,
            isArchived: true,
            reporterId: true,
          },
        },
      },
    });
    if (!photo) throw new NotFoundException("الصورة غير موجودة");
    const report = photo.report;
    if (
      !report.isArchived &&
      (report.status === "SEARCHING" || report.status === "FOUND")
    ) {
      return { photo, isPublic: true };
    }
    if (!userId) throw new NotFoundException("الصورة غير موجودة");
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, isActive: true, isArchived: true },
    });
    if (
      user?.isActive &&
      !user.isArchived &&
      (user.role === "AUTHORITY" ||
        user.role === "ADMIN" ||
        report.reporterId === user.id)
    ) {
      return { photo, isPublic: false };
    }
    throw new NotFoundException("الصورة غير موجودة");
  }

  async streamObject(path: string, isPublic: boolean) {
    const file = this.fileForPath(path);
    const [exists] = await file.exists();
    if (!exists) throw new NotFoundException("الصورة غير موجودة");
    const [metadata] = await file.getMetadata();
    return {
      stream: file.createReadStream(),
      size: Number(metadata.size ?? 0),
      contentType: metadata.contentType ?? "application/octet-stream",
      cacheControl: isPublic ? "public, max-age=3600" : "private, no-store",
    };
  }

  private fileForPath(path: string) {
    if (!path.startsWith("/objects/")) throw new NotFoundException("الصورة غير موجودة");
    const id = path.slice("/objects/".length);
    if (!/^[a-f0-9-]{36}$/i.test(id)) throw new NotFoundException("الصورة غير موجودة");
    const { bucketName, objectName } = this.parsePath(`${this.privateDirectory()}/${id}`);
    return storage.bucket(bucketName).file(objectName);
  }

  private privateDirectory() {
    return process.env.PRIVATE_OBJECT_DIR?.replace(/\/+$/, "") ?? "";
  }

  private assertStorageConfigured() {
    if (!process.env.PRIVATE_OBJECT_DIR) {
      throw new ServiceUnavailableException(
        "مساحة حفظ الصور غير مهيأة بعد. أكمل إعداد App Storage ثم حاول مرة أخرى",
      );
    }
  }

  private parsePath(input: string) {
    const normalized = input.startsWith("/") ? input : `/${input}`;
    const [, bucketName, ...parts] = normalized.split("/");
    if (!bucketName || !parts.length) throw new ServiceUnavailableException("مسار التخزين غير صالح");
    return { bucketName, objectName: parts.join("/") };
  }

  private async signUrl(
    bucketName: string,
    objectName: string,
    method: "PUT",
    ttlSeconds: number,
    contentType: string,
  ) {
    const response = await fetch(`${SIDECAR}/object-storage/signed-object-url`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bucket_name: bucketName,
        object_name: objectName,
        method,
        expires_at: new Date(Date.now() + ttlSeconds * 1000).toISOString(),
        content_type: contentType,
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) {
      throw new ServiceUnavailableException("تعذر إنشاء رابط رفع آمن");
    }
    const result = (await response.json()) as { signed_url?: string };
    if (!result.signed_url) {
      throw new ServiceUnavailableException("تعذر إنشاء رابط رفع آمن");
    }
    return result.signed_url;
  }
}
