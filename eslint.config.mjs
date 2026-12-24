import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...next,
  globalIgnores(["docs/**", "public/**", "data/*.js", ".claude/**"]),
]);
