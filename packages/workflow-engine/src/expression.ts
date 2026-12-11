const forbidden = new Set(["__proto__", "prototype", "constructor"]);
export function readPath(value: unknown, path: string): unknown {
  if (!path || path === "$") return value;
  const parts = path
    .replace(/^\$\.?/, "")
    .replace(/\[(\d+)\]/g, ".$1")
    .split(".");
  if (parts.some((p) => forbidden.has(p) || !/^\w+$/.test(p)))
    throw new Error(
      "Unsupported path: use dotted properties and numeric indices",
    );
  let result = value;
  for (const p of parts) {
    if (
      result === null ||
      typeof result !== "object" ||
      !Object.hasOwn(result, p)
    )
      return undefined;
    result = (result as Record<string, unknown>)[p];
  }
  return result;
}
export function compare(a: unknown, operator: string, b: unknown): boolean {
  switch (operator) {
    case "eq":
      return a === b;
    case "neq":
      return a !== b;
    case "gt":
      return Number(a) > Number(b);
    case "gte":
      return Number(a) >= Number(b);
    case "lt":
      return Number(a) < Number(b);
    case "lte":
      return Number(a) <= Number(b);
    case "contains":
      return typeof a === "string"
        ? a.includes(String(b))
        : Array.isArray(a) && a.includes(b);
    case "exists":
      return a !== undefined && a !== null;
    default:
      throw new Error("Unsupported comparison");
  }
}
export function transform(
  value: unknown,
  path: string,
  mapping?: Record<string, string>,
): unknown {
  const source = readPath(value, path);
  if (!mapping || !Object.keys(mapping).length) return source;
  const map = (item: unknown) =>
    Object.fromEntries(
      Object.entries(mapping).map(([key, p]) => {
        if (forbidden.has(key)) throw new Error("Unsafe mapping key");
        return [key, readPath(item, p)];
      }),
    );
  return Array.isArray(source) ? source.map(map) : map(source);
}
