// Project B uses Tailwind v4 via @tailwindcss/vite (Vite plugin).
// PostCSS must NOT load the tailwindcss plugin here — doing so would
// apply Tailwind v3 (found in the parent att/ node_modules) and break
// the @import "tailwindcss" / @layer directives used in styles.css.
export default { plugins: {} };
