const tokens = ['bg', 'surface', 'raised', 'line', 'text', 'muted', 'accent', 'btn', 'btn-fg', 'selected', 'flag', 'ok',
  'critical', 'high', 'medium', 'low', 'syn-kw', 'syn-fn', 'syn-str', 'syn-com']

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: { colors: Object.fromEntries(tokens.map(t => [t, `var(--${t})`])) } },
  plugins: [],
}
