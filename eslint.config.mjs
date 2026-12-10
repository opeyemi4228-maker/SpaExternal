import next from "eslint-config-next";

const config = [
  ...next,
  { ignores: [".next/**", "lib/generated/**", ".pglite/**", "node_modules/**"] },
  {
    // React Compiler advisories. The flagged code syncs with genuinely external
    // systems (sessionStorage/localStorage restore, resetting loading state before
    // a fetch), which is what effects are for. Kept visible as warnings.
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/preserve-manual-memoization": "warn",
    },
  },
];

export default config;
