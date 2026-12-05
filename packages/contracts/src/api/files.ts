import { defineContract } from '../contract.js';
import { PresignDtoSchema, PresignUploadCommandSchema } from '../dto/file.js';
import { ErrSchema, OkSchema } from '../errors/envelope.js';

const c = defineContract();

export const filesContract = c.router({
  presign: {
    method: 'POST',
    path: '/v1/files/presign',
    body: PresignUploadCommandSchema,
    responses: {
      201: OkSchema(PresignDtoSchema),
      401: ErrSchema,
      403: ErrSchema,
      422: ErrSchema,
    },
    summary: 'Presign an upload',
  },
});
