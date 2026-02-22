/**
 * Datapoint Deletion Tools
 *
 * MCP tools for deleting datapoints.
 */

import { z } from 'zod';
import { createSuccessResponse, createErrorResponse } from '../../utils/helpers.js';
import type { ServerContext } from '../../types/index.js';

/**
 * Datapoint deletion request
 */
interface DeleteDatapointRequest {
  dpeName: string;
}

/**
 * Register datapoint deletion tools with the MCP server
 * @param server - MCP server instance
 * @param context - Shared context with winccoa instance
 * @returns Number of tools registered
 */
export function registerTools(server: any, context: ServerContext): number {
  const { winccoa } = context;

  server.tool(
    "delete-datapoint",
    `Delete a datapoint from the WinCC OA system.

dpeName: Name of the datapoint to be deleted (required)

Returns: Success confirmation or error message.

Throws WinccoaError if:
- Invalid argument types
- Invalid dpeName
- Datapoint does not exist`,
    {
      dpeName: z.string().min(1, "dpeName must be a non-empty string")
    },
    async ({ dpeName }: DeleteDatapointRequest) => {
      try {
        console.log(`Deleting datapoint '${dpeName}'`);

        if (!winccoa) {
          throw new Error('WinCC OA connection not available');
        }

        const result: boolean = await winccoa.dpDelete(dpeName);

        if (result) {
          const successMessage = `Successfully deleted datapoint '${dpeName}'`;
          console.log(successMessage);
          return createSuccessResponse({
            success: true,
            dpeName,
            message: successMessage
          });
        } else {
          const errorMessage = `Failed to delete datapoint '${dpeName}'`;
          console.error(errorMessage);
          return createErrorResponse(errorMessage);
        }
      } catch (error) {
        const err = error as Error;
        console.error(`Error deleting datapoint '${dpeName}':`, error);

        let errorMessage = `Error deleting datapoint '${dpeName}': ${err.message}`;
        let errorType = 'UNKNOWN_ERROR';

        if (err.message.includes('not exist') || err.message.includes('not found')) {
          errorMessage = `Datapoint '${dpeName}' does not exist`;
          errorType = 'DP_NOT_FOUND';
        } else if (err.message.includes('invalid dpeName')) {
          errorMessage = `Invalid datapoint name '${dpeName}'`;
          errorType = 'INVALID_DP_NAME';
        }

        return createErrorResponse(errorMessage, {
          errorCode: (err as any).code || undefined,
          errorType,
          dpeName,
          details: err.message
        });
      }
    }
  );

  return 1;
}
