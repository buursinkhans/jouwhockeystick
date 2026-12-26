import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import eslintConfigPrettier from "eslint-config-prettier";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  eslintConfigPrettier,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "warn",
      // next/link prefetches every link in view; the site's own Link does not.
      "no-restricted-imports": [
        "error",
        { paths: [{ name: "next/link", message: "Use @/components/ui/Link (no prefetch of links in view)." }] },
      ],
    },
  },
  {
    files: ["src/components/ui/Link.tsx"],
    rules: { "no-restricted-imports": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Remotion video project with its own dependencies; typechecked by
    // .github/workflows/video.yml.
    "video/**",
    // Generated from the PassaHockey feed by scripts/passa-import.ts.
    "src/catalog/imported/**",
  ]),
]);

export default eslintConfig;
