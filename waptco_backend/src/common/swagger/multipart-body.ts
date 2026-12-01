import { ApiBodyOptions } from '@nestjs/swagger';
import { SchemaObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';

/** Swagger schema for multipart create/update: JSON `payload` + binary files. */
export function multipartPayloadBody(
  payloadExample: Record<string, unknown>,
  fileFields: string[] = [],
  dtoName = 'InputDto',
): ApiBodyOptions {
  const pretty = JSON.stringify(payloadExample, null, 2);
  const properties: Record<string, SchemaObject> = {
    payload: {
      type: 'string',
      description: `Required. JSON string matching Schemas → ${dtoName}. Example shape is pre-filled — edit values then Execute.`,
      example: pretty,
    },
  };
  for (const name of fileFields) {
    properties[name] = {
      type: 'string',
      format: 'binary',
      description: `Optional file: ${name}`,
    };
  }
  return {
    description: `multipart/form-data. Field \`payload\` must be a JSON string of ${dtoName} (see Schemas). File fields are optional.`,
    schema: {
      type: 'object',
      required: ['payload'],
      properties,
    },
  };
}
