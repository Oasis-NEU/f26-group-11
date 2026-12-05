/** API surface needed by the catalog and joined-course screens. */
export function isCourseApiRequest(method: string, pathname: string): boolean {
  if (method === "PATCH") return pathname === "/users/me";
  if (method === "GET" || method === "HEAD") {
    return (
      /^\/communities(?:\/[a-z0-9-]+(?:\/professors)?)?$/.test(pathname) ||
      /^\/users\/me(?:\/communities)?$/.test(pathname)
    );
  }
  return (
    (method === "POST" || method === "DELETE") &&
    /^\/communities\/[a-z0-9-]+\/members\/me$/.test(pathname)
  );
}
