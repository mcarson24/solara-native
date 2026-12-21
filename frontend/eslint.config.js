import tsParser from "@typescript-eslint/parser"
import simpleImportSort from "eslint-plugin-simple-import-sort"
import { defineConfig, globalIgnores } from "eslint/config"

export default defineConfig([
  // Wails generates bindings; do not lint or rewrite them.
  globalIgnores(["bindings/", "dist/"]),
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: { parser: tsParser },
    plugins: { "simple-import-sort": simpleImportSort },
    rules: {
      "simple-import-sort/imports": [
        "error",
        {
          // Each inner array is a group, separated by a blank line.
          groups: [
            ["^react$", "^react-dom(/|$)", "^@?\\w"], // Packages, React first
            ["^\\.\\."], // Parent imports
            ["^\\."], // Local imports
            ["^\\u0000"], // Side-effect imports
          ],
        },
      ],
    },
  },
])
