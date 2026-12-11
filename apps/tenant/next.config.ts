import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  transpilePackages: [
    "@rizdom/ui",
    "@rizdom/i18n",
    "@rizdom/auth",
    "@rizdom/api",
    "@rizdom/config",
    "@rizdom/logger",
    "@rizdom/types",
    "@rizdom/validation",
    "@rizdom/database",
  ],
  serverExternalPackages: ["@prisma/client", "prisma"],
};

export default withNextIntl(nextConfig);
