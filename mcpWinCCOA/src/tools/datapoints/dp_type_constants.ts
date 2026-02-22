/**
 * Shared constants and types for datapoint type tools (create, change, delete).
 */

import { z } from 'zod';

/**
 * Map of string type names to WinccoaElementType enum values
 */
export const ELEMENT_TYPE_MAP: Record<string, number> = {
  Struct: 1,
  Int: 21,
  Float: 22,
  Bool: 23,
  Bit32: 24,
  String: 25,
  Time: 26,
  Dpid: 27,
  Char: 19,
  UInt: 20,
  Typeref: 41,
  LangString: 42,
  Blob: 46,
  Long: 54,
  ULong: 58,
  Bit64: 50,
  // Dynamic arrays
  DynChar: 3,
  DynUInt: 4,
  DynInt: 5,
  DynFloat: 6,
  DynBool: 7,
  DynBit32: 8,
  DynString: 9,
  DynTime: 10,
  DynDpid: 29,
  DynLangString: 44,
  DynBlob: 48,
  DynBit64: 51,
  DynLong: 55,
  DynULong: 59,
  // Structs
  UIntStruct: 12,
  IntStruct: 13,
  FloatStruct: 14,
  BoolStruct: 15,
  Bit32Struct: 16,
  StringStruct: 17,
  TimeStruct: 18,
  CharStruct: 11,
  DynCharStruct: 30,
  DynUIntStruct: 31,
  DynIntStruct: 32,
  DynFloatStruct: 33,
  DynBoolStruct: 34,
  DynBit32Struct: 35,
  DynStringStruct: 36,
  DynTimeStruct: 37,
  DynDpidStruct: 38,
  DpidStruct: 39,
  LangStringStruct: 43,
  DynLangStringStruct: 45,
  BlobStruct: 47,
  DynBlobStruct: 49,
  Bit64Struct: 52,
  DynBit64Struct: 53,
  LongStruct: 56,
  DynLongStruct: 57,
  ULongStruct: 60,
  DynULongStruct: 61
};

/**
 * Valid element type names as Zod enum
 */
export const ELEMENT_TYPE_ENUM = z.enum([
  'Struct',
  'Int', 'Float', 'Bool', 'Bit32', 'String', 'Time', 'Dpid', 'Char', 'UInt',
  'Typeref', 'LangString', 'Blob', 'Long', 'ULong', 'Bit64',
  'DynChar', 'DynUInt', 'DynInt', 'DynFloat', 'DynBool', 'DynBit32', 'DynString',
  'DynTime', 'DynDpid', 'DynLangString', 'DynBlob', 'DynBit64', 'DynLong', 'DynULong',
  'UIntStruct', 'IntStruct', 'FloatStruct', 'BoolStruct', 'Bit32Struct', 'StringStruct',
  'TimeStruct', 'CharStruct', 'DynCharStruct', 'DynUIntStruct', 'DynIntStruct',
  'DynFloatStruct', 'DynBoolStruct', 'DynBit32Struct', 'DynStringStruct', 'DynTimeStruct',
  'DynDpidStruct', 'DpidStruct', 'LangStringStruct', 'DynLangStringStruct', 'BlobStruct',
  'DynBlobStruct', 'Bit64Struct', 'DynBit64Struct', 'LongStruct', 'DynLongStruct',
  'ULongStruct', 'DynULongStruct'
]);

/**
 * JSON node structure for datapoint type definition
 */
export interface JsonDpTypeNode {
  name: string;
  type: z.infer<typeof ELEMENT_TYPE_ENUM>;
  refName?: string;
  children?: JsonDpTypeNode[];
}

/**
 * Extended JSON node for change operations (supports renaming)
 */
export interface JsonDpTypeChangeNode extends JsonDpTypeNode {
  newName?: string;
  children?: JsonDpTypeChangeNode[];
}

/**
 * WinccoaDpTypeNode-compatible structure
 */
export interface DpTypeNode {
  name: string;
  type: number;
  refName: string;
  newName: string;
  children: DpTypeNode[];
}

/**
 * Convert a JSON structure to DpTypeNode tree (for create operations)
 */
export function jsonToWinccoaDpTypeNode(jsonNode: JsonDpTypeNode): DpTypeNode {
  if (!jsonNode || typeof jsonNode !== 'object') {
    throw new Error('Invalid node structure: must be an object');
  }

  if (!jsonNode.name || typeof jsonNode.name !== 'string') {
    throw new Error('Invalid node structure: name is required and must be a string');
  }

  if (!jsonNode.type || typeof jsonNode.type !== 'string') {
    throw new Error(`Invalid node structure for '${jsonNode.name}': type is required and must be a string`);
  }

  const elementType = ELEMENT_TYPE_MAP[jsonNode.type];
  if (elementType === undefined) {
    const validTypes = Object.keys(ELEMENT_TYPE_MAP).join(', ');
    throw new Error(`Invalid element type '${jsonNode.type}' for node '${jsonNode.name}'. Valid types: ${validTypes}`);
  }

  const node: DpTypeNode = {
    name: jsonNode.name,
    type: elementType,
    refName: jsonNode.refName || '',
    newName: '',
    children: []
  };

  if (Array.isArray(jsonNode.children)) {
    node.children = jsonNode.children.map(child => jsonToWinccoaDpTypeNode(child));
  }

  return node;
}

/**
 * Convert a JSON change structure to DpTypeNode tree (supports newName for renames)
 */
export function jsonToWinccoaDpTypeChangeNode(jsonNode: JsonDpTypeChangeNode): DpTypeNode {
  if (!jsonNode || typeof jsonNode !== 'object') {
    throw new Error('Invalid node structure: must be an object');
  }

  if (!jsonNode.name || typeof jsonNode.name !== 'string') {
    throw new Error('Invalid node structure: name is required and must be a string');
  }

  if (!jsonNode.type || typeof jsonNode.type !== 'string') {
    throw new Error(`Invalid node structure for '${jsonNode.name}': type is required and must be a string`);
  }

  const elementType = ELEMENT_TYPE_MAP[jsonNode.type];
  if (elementType === undefined) {
    const validTypes = Object.keys(ELEMENT_TYPE_MAP).join(', ');
    throw new Error(`Invalid element type '${jsonNode.type}' for node '${jsonNode.name}'. Valid types: ${validTypes}`);
  }

  const node: DpTypeNode = {
    name: jsonNode.name,
    type: elementType,
    refName: jsonNode.refName || '',
    newName: jsonNode.newName || '',
    children: []
  };

  if (Array.isArray(jsonNode.children)) {
    node.children = jsonNode.children.map(child => jsonToWinccoaDpTypeChangeNode(child));
  }

  return node;
}

/**
 * Recursively create WinccoaDpTypeNode instances from the winccoa-manager package
 */
export function createNodeInstance(WinccoaDpTypeNode: any, nodeData: DpTypeNode): any {
  const children = nodeData.children.map(child => createNodeInstance(WinccoaDpTypeNode, child));
  return new WinccoaDpTypeNode(nodeData.name, nodeData.type, nodeData.refName || '', children, nodeData.newName || '');
}
