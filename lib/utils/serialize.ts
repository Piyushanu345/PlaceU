/** Converts Mongoose lean docs (ObjectIds, Dates) into plain JSON for client components. */
export function serialize<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
