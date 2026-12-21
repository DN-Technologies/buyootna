// Only the direction rules (see eslint.rtl-rule.js), with the app's
// parsers and plugins but none of their rules. CI: pnpm --filter buyootna lint:rtl
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const rtlRules = require("./eslint.rtl-rule");

module.exports = defineConfig([
  ...expoConfig.map(({ rules: _rules, ...config }) => config),
  { ignores: ["dist/*"] },
  ...rtlRules,
]);
