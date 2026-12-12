import type { PresignDto, PresignUploadCommand } from '@ysk-kit/contracts';
import { AppError } from '@ysk-kit/domain-kernel';
import type { IStoragePort } from '@ysk-kit/storage';
import type { IAuditLogger } from '../../audit-log/domain/audit-logger';

export const sanitizeFilename = (name: string): string => {
  const base = name.replaceAll('\\', '/').split('/').pop()?.trim() || 'file';
  const stripped = base.replaceAll('..', '_').replace(/[\0\r\n]/g, '_') || 'file';
  return stripped.slice(0, 180);
};

export const assertOwnedStorageKey = (ownerId: string, key: string): void => {
  if (key.includes('..') || key.includes('\\') || key.startsWith('/')) {
    throw new AppError('FORBIDDEN');
  }
  if (!key.startsWith(`${ownerId}/`)) throw new AppError('FORBIDDEN');
};

export type FileMeta = {
  id: string;
  ownerId: string;
  key: string;
  mime: string;
  byteSize: number;
};

export interface IFileRepository {
  create(input: Omit<FileMeta, 'id'>): Promise<FileMeta>;
}

export const createFileService = (
  files: IFileRepository,
  storage: IStoragePort,
  audit: IAuditLogger,
) => ({
  assertOwnedStorageKey,
  presign: async (ownerId: string, body: PresignUploadCommand): Promise<PresignDto> => {
    const id = crypto.randomUUID();
    const key = `${ownerId}/${id}/${sanitizeFilename(body.filename)}`;
    const file = await files.create({
      ownerId,
      key,
      mime: body.mime,
      byteSize: body.byteSize,
    });
    const signed = await storage.presignPut({ key, mime: body.mime, byteSize: body.byteSize });
    await audit.record({
      actorId: ownerId,
      action: 'file.upload',
      resourceType: 'file',
      resourceId: file.id,
    });
    return { fileId: file.id, uploadUrl: signed.url, headers: signed.headers };
  },
});

export type FileService = ReturnType<typeof createFileService>;
