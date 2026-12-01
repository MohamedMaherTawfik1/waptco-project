import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const configs = nextVitals.map((cfg) => {
  if (cfg.rules) {
    return {
      ...cfg,
      rules: {
        ...cfg.rules,
        "react-hooks/set-state-in-effect": "off",
        "@next/next/no-img-element": "warn",
      },
    };
  }
  return cfg;
});

const eslintConfig = defineConfig([
  ...configs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
