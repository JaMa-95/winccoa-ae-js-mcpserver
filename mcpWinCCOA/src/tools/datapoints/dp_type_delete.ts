/**
 * Datapoint Type Delete Tool
 *
 * MCP tool for deleting datapoint types from the WinCC OA system.
 */

import { z } from 'zod';
import { createSuccessResponse, createErrorResponse } from '../../utils/helpers.js';
import type { ServerContext } from '../../types/index.js';

/**
 * Register datapoint type delete tools
 */
export function registerTools(server: any, context: ServerContext): number {
  const { winccoa } = context;

  server.tool(
    "dp-type-delete",
    `Delete a datapoint type (DPT) from the WinCC OA system.

Permanently removes a datapoint type definition. The type must have no existing
datapoint instances - delete all instances first before deleting the type.

Parameters:
- typeName: Name of the datapoint type to delete (required)

Returns: Success confirmation or error message.

Throws WinccoaError if:
- Type does not exist
- Type still has datapoint instances
- Type is a system/internal type`,
    {
      typeName: z.string().min(1, "typeName must be a non-empty string"),
    },
    async ({ typeName }: { typeName: string }) => {
      try {
        console.log(`Deleting datapoint type '${typeName}'`);

        if (!winccoa) {
          throw new Error('WinCC OA connection not available');
        }

        const result = await winccoa.dpTypeDelete(typeName);

        if (result) {
          const successMessage = `Successfully deleted datapoint type '${typeName}'`;
          console.log(successMessage);
          return createSuccessResponse({
            typeName,
            message: successMessage
          });
        } else {
          const errorMessage = `Failed to delete datapoint type '${typeName}'`;
          console.error(errorMessage);
          return createErrorResponse(errorMessage);
        }
      } catch (error) {
        const err = error as Error;
        console.error(`Error deleting datapoint type '${typeName}':`, error);

        let errorMessage = `Error deleting datapoint type '${typeName}': ${err.message}`;
        let errorType = 'UNKNOWN_ERROR';

        if (err.message.includes('does not exist') || err.message.includes('not found')) {
          errorMessage = `Datapoint type '${typeName}' does not exist`;
          errorType = 'DP_TYPE_NOT_FOUND';
        } else if (err.message.includes('instance') || err.message.includes('datapoint')) {
          errorMessage = `Cannot delete '${typeName}': type still has datapoint instances`;
          errorType = 'HAS_INSTANCES';
        }

        return createErrorResponse(errorMessage, {
          errorCode: (err as any).code || undefined,
          errorType,
          typeName,
          details: err.message
        });
      }
    }
  );

  return 1;
}
