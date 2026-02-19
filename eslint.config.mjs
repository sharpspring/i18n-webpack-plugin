import js from "@eslint/js";
import importPlugin from "eslint-plugin-import";

export default [
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "test/cases/*.tmp.js",
      "src/**/*.js",  // we dont care about linting here for the plugin//
      "test/**/*.js"
    ],
  },
  js.configs.recommended,
  {
    plugins: { import: importPlugin },
    rules: {
      "import/no-unresolved": "off",
      "import/extensions": "off",
      "no-plusplus": "warn",
      "consistent-return": "warn",
      "no-multi-assign": "warn",
      "no-param-reassign": "warn",
      "prefer-destructuring": "warn",
      "no-nested-ternary": "warn",
      "prefer-rest-params": "warn",
    },
  },
];
