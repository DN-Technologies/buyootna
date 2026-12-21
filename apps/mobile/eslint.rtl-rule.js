// The direction rules, shared by eslint.config.js (the full lint) and
// eslint.rtl.config.js (CI runs only these: the full lint still has older,
// unrelated errors).
//
// The layout follows the language (src/shared/utils/rtl.ts): right-to-left in
// Arabic, left-to-right in English. On <Text>, React Native swaps left/right
// in RTL (iOS and Android): textAlign 'right' / text-right lands on the LEFT
// edge (owner QA, بنود الفاتورة), and 'left' / text-left on the right (start)
// edge. Only 'right' is flagged: it is the trap. Text inputs are NOT swapped
// ('right' is right), so anything inside a *Input element is left alone.
// Verified on the simulator and in RN's Android TextLayoutManager /
// ReactTextInputManager. Intentional on text:
//   // eslint-disable-next-line no-restricted-syntax -- rtl-ok: <why>
const ALIGNMENT = [
  {
    selector:
      "Property[key.name='textAlign'][value.value='right']:not(JSXOpeningElement[name.name=/Input$/] Property)",
    message:
      "On <Text> in Arabic, textAlign 'right' lands on the LEFT edge (React Native swaps it). For the start edge use textAlign 'left'. Text inputs are not swapped: if this styles an input, use INPUT_ALIGN from @/shared/utils/rtlText. If you really want this edge, keep it with `// eslint-disable-next-line no-restricted-syntax -- rtl-ok: <why>`. See docs/ai/context.md (Direction and text).",
  },
  {
    selector:
      ":matches(Literal[value=/(^|\\s)text-right(\\s|$)/], TemplateElement[value.raw=/(^|\\s)text-right(\\s|$)/]):not(JSXOpeningElement[name.name=/Input$/] *)",
    message:
      "On <Text> in Arabic, text-right lands on the LEFT edge (React Native swaps it). For the start edge use text-left. Text inputs are not swapped: if this styles an input, use INPUT_ALIGN_CLASS from @/shared/utils/rtlText. If you really want this edge, keep it with `// eslint-disable-next-line no-restricted-syntax -- rtl-ok: <why>`. See docs/ai/context.md (Direction and text).",
  },
];

// A fixed 'rtl' is wrong in English. 'ltr' is allowed: prices, phone numbers
// and emails read left to right in both languages.
const FIXED_DIRECTION = {
  selector: "Property[key.name='writingDirection'] Literal[value='rtl']",
  message:
    "writingDirection 'rtl' is wrong in English. From @/shared/utils/rtlText use TEXT_DIR for the app's own text, CONTENT_TEXT for text people typed or the server sent, INPUT_DIR for an input. If it is right-to-left in both languages, keep it with `// eslint-disable-next-line no-restricted-syntax -- rtl-ok: <why>`. See docs/ai/context.md (Direction and text).",
};

const IGNORES = [
  "src/**/__tests__/**",
  "src/**/*.spec.{ts,tsx}",
  "src/**/*.test.{ts,tsx}",
];

module.exports = [
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: IGNORES,
    rules: { "no-restricted-syntax": ["error", ...ALIGNMENT, FIXED_DIRECTION] },
  },
  {
    // Reels is built in its own branch and takes the direction styles after
    // merging dev. Until then only the alignment rules apply there; delete
    // this block once it has.
    files: ["src/features/reels/**/*.{ts,tsx}", "src/app/reels/**/*.{ts,tsx}"],
    ignores: IGNORES,
    rules: { "no-restricted-syntax": ["error", ...ALIGNMENT] },
  },
];
