/**
 * Datapoint Type Change Tool
 *
 * MCP tool for modifying existing datapoint type structures,
 * including adding/removing elements and renaming.
 */

import { z } from 'zod';
import { createSuccessResponse, createErrorResponse } from '../../utils/helpers.js';
import type { ServerContext } from '../../types/index.js';
import {
  type JsonDpTypeChangeNode,
  type DpTypeNode,
  jsonToWinccoaDpTypeChangeNode,
  createNodeInstance,
} from './dp_type_constants.js';

/**
 * Register datapoint type change tools
 */
export function registerTools(server: any, context: ServerContext): number {
  const { winccoa } = context;

  server.tool(
    "dp-type-change",
    `Modify an existing datapoint type (DPT) structure in the WinCC OA system.

Changes the structure of an existing datapoint type. Can add new elements, remove elements,
change element types, and rename elements (using the newName field).

Parameters:
- typeName: Name of the existing datapoint type to modify (required)
- structure: JSON object defining the complete modified type structure (required)
  - name: Element name (string, required)
  - type: Element type (string, required) - same types as dp-type-create
  - refName: Reference type name (string, optional, for Typeref elements)
  - newName: New name for the element (string, optional, for renaming)
  - children: Array of child elements (array, optional, for Struct types)

IMPORTANT: The structure must represent the COMPLETE desired type structure.
Elements not included will be removed. Use newName to rename elements.

Example - Add element and rename another:
{
  "typeName": "MyType",
  "structure": {
    "name": "MyType",
    "type": "Struct",
    "children": [
      { "name": "oldName", "type": "Float", "newName": "renamedElement" },
      { "name": "existing", "type": "Bool" },
      { "name": "newElement", "type": "String" }
    ]
  }
}

Returns: Success confirmation or error message.

Throws WinccoaError if:
- Type does not exist
- Invalid element types or names
- Structure validation fails`,
    {
      typeName: z.string().min(1, "typeName must be a non-empty string"),
      structure: z.any()
        .describe("JSON object defining the complete modified type structure tree")
    },
    async ({ typeName, structure }: { typeName: string; structure: JsonDpTypeChangeNode }) => {
      try {
        console.log(`Modifying datapoint type '${typeName}'`);

        if (!winccoa) {
          throw new Error('WinCC OA connection not available');
        }

        // Validate that structure name matches typeName
        if (structure.name !== typeName) {
          console.warn(`Structure name '${structure.name}' does not match typeName '${typeName}'. Using typeName.`);
          structure.name = typeName;
        }

        // Convert JSON structure to DpTypeNode tree (with newName support)
        let typeTree: DpTypeNode;
        try {
          typeTree = jsonToWinccoaDpTypeChangeNode(structure);
        } catch (conversionError) {
          const errorMessage = conversionError instanceof Error ? conversionError.message : String(conversionError);
          console.error('Error converting structure:', conversionError);
          return createErrorResponse(`Invalid structure definition: ${errorMessage}`, {
            errorType: 'INVALID_STRUCTURE',
            typeName,
            details: errorMessage
          });
        }

        console.log(`Type tree created, calling dpTypeChange...`);

        const { WinccoaDpTypeNode } = await import('winccoa-manager');
        const rootNode = createNodeInstance(WinccoaDpTypeNode, typeTree);

        const result = await winccoa.dpTypeChange(rootNode);

        if (result) {
          const successMessage = `Successfully modified datapoint type '${typeName}'`;
          console.log(successMessage);
          return createSuccessResponse({
            typeName,
            structure: typeTree,
            message: successMessage
          });
        } else {
          const errorMessage = `Failed to modify datapoint type '${typeName}'`;
          console.error(errorMessage);
          return createErrorResponse(errorMessage);
        }
      } catch (error) {
        const err = error as Error;
        console.error(`Error modifying datapoint type '${typeName}':`, error);

        let errorMessage = `Error modifying datapoint type '${typeName}': ${err.message}`;
        let errorType = 'UNKNOWN_ERROR';

        if (err.message.includes('does not exist') || err.message.includes('not found')) {
          errorMessage = `Datapoint type '${typeName}' does not exist`;
          errorType = 'DP_TYPE_NOT_FOUND';
        } else if (err.message.includes('invalid characters')) {
          errorMessage = `Invalid element name - contains invalid characters`;
          errorType = 'INVALID_NAME';
        } else if (err.message.includes('refName')) {
          errorMessage = `Referenced type does not exist or is invalid`;
          errorType = 'INVALID_REFERENCE';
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
