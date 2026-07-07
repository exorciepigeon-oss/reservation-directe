import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
const nextConfig: NextConfig = {
  serverExternalPackages: ["node-ical", "rrule-temporal", "temporal-polyfill"],
};
export default withNextIntl(nextConfig);
