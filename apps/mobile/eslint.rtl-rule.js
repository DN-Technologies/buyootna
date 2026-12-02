// The RTL alignment rule, shared by eslint.config.js (the full lint) and
// eslint.rtl.config.js (CI runs only this rule: the full lint still has
// older, unrelated errors).
module.exports = {
    // The app is forced RTL (src/shared/utils/rtl.ts: I18nManager.forceRTL).
    // On <Text>, React Native swaps left/right there (iOS and Android):
    // textAlign 'right' / text-right lands on the LEFT edge (owner QA,
    // بنود الفاتورة), and 'left' / text-left on the right (start) edge.
    // Only 'right' is flagged: it is the trap. Text inputs are NOT swapped
    // ('right' is right), so anything inside a *Input element is left alone.
    // Verified on the simulator and in RN's Android TextLayoutManager /
    // ReactTextInputManager. Intentional on text:
    //   // eslint-disable-next-line no-restricted-syntax -- rtl-ok: <why>
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/__tests__/**", "src/**/*.spec.{ts,tsx}", "src/**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "Property[key.name='textAlign'][value.value='right']:not(JSXOpeningElement[name.name=/Input$/] Property)",
          message:
            "RTL app: on <Text>, textAlign 'right' lands on the LEFT edge (React Native swaps it). For the right (start) edge use textAlign 'left'. Text inputs are not swapped: if this styles an input, or you really want the left edge, keep it with `// eslint-disable-next-line no-restricted-syntax -- rtl-ok: <why>`. See docs/ai/context.md (RTL).",
        },
        {
          selector:
            ":matches(Literal[value=/(^|\\s)text-right(\\s|$)/], TemplateElement[value.raw=/(^|\\s)text-right(\\s|$)/]):not(JSXOpeningElement[name.name=/Input$/] *)",
          message:
            "RTL app: on <Text>, text-right lands on the LEFT edge (React Native swaps it). For the right (start) edge use text-left. Text inputs are not swapped: if this styles an input, or you really want the left edge, keep it with `// eslint-disable-next-line no-restricted-syntax -- rtl-ok: <why>`. See docs/ai/context.md (RTL).",
        },
      ],
    },
  };
