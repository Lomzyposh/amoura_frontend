declare module "base-64" {
  /** Encode a string to base64 */
  export function encode(input: string): string;

  /** Decode a base64 string */
  export function decode(input: string): string;
}
