export const env = {
  apiUrl: (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"
  ).replace(/\/+$/, ""),
  appUrl: (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/+$/, ""),
  enableDevFixtures: process.env.NEXT_PUBLIC_ENABLE_DEV_FIXTURES === "true",
} as const;

export function getApiEndpoint(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${env.apiUrl}${normalized}`;
}
