import { defineContract } from '../contract.js';
import {
  CourseDtoSchema,
  CreateCourseCommandSchema,
  PaginatedCourseSchema,
} from '../dto/course.js';
import { PageQuerySchema } from '../dto/user.js';
import { ErrSchema, OkSchema } from '../errors/envelope.js';

const c = defineContract();

export const courseContract = c.router({
  list: {
    method: 'GET',
    path: '/v1/course',
    query: PageQuerySchema,
    responses: { 200: OkSchema(PaginatedCourseSchema), 401: ErrSchema },
    summary: 'List my courses',
  },
  create: {
    method: 'POST',
    path: '/v1/course',
    body: CreateCourseCommandSchema,
    responses: {
      201: OkSchema(CourseDtoSchema),
      401: ErrSchema,
      422: ErrSchema,
    },
    summary: 'Create a course',
  },
});
