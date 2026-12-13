import js from '@eslint/js'
import globals from 'globals'
export default [
  js.configs.recommended,
  { files: ['src/*.js', 'preview/*.js'], languageOptions: { globals: globals.browser } },
  {
    files: ['**/*.cjs'],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser, music: 'readonly', frameAt: 'readonly' },
    },
  },
]
