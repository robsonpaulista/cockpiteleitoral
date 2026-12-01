import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        /* Tokens legados preservados para compatibilidade com telas ainda não redesenhadas */
        graphite: {
          DEFAULT: "#242629",
          deep: "#1E2023",
          lift: "#2C2F33",
        },
        yellow: {
          DEFAULT: "#F2B900",
          hot: "#FFC933",
          soft: "#FFF6D6",
        },
        ck: {
          bg: "#F6F7F8",
          muted: "#8B929B",
          "muted-dark": "#A7ADB4",
          border: "#E3E5E8",
          card: "#FFFFFF",
          hero: "#242629",
        },

        /* Cockpit Experience 2.0 — Design Tokens */
        carbon: "var(--cx-carbon)",
        gold: {
          DEFAULT: "var(--cx-gold)",
          hover: "var(--cx-gold-hover)",
          soft: "var(--cx-gold-soft)",
          text: "var(--cx-gold-text)",
        },
        cloud: "var(--cx-cloud)",
        pure: "var(--cx-pure)",
        "cx-slate": "var(--cx-slate)",
        mist: "var(--cx-mist)",
        "cx-dark": {
          surface: "var(--cx-dark-surface)",
          elevated: "var(--cx-dark-elevated)",
          border: "var(--cx-dark-border)",
          muted: "var(--cx-dark-muted)",
        },
        semantic: {
          success: "var(--cx-success)",
          error: "var(--cx-error)",
          info: "var(--cx-info)",
        },
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        brand: ["var(--font-brand)", "var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        display: ["var(--font-plus-jakarta)", "system-ui", "-apple-system", "sans-serif"],
        ui: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
      },
      fontSize: {
        "cx-display": ["2rem", { lineHeight: "1.12", letterSpacing: "-0.03em", fontWeight: "700" }],
        "cx-page": ["1.5rem", { lineHeight: "1.2", letterSpacing: "-0.025em", fontWeight: "700" }],
        "cx-section": ["1.25rem", { lineHeight: "1.25", letterSpacing: "-0.02em", fontWeight: "600" }],
        "cx-label": ["1rem", { lineHeight: "1.35", letterSpacing: "-0.01em", fontWeight: "600" }],
        "cx-body": ["0.9375rem", { lineHeight: "1.55", fontWeight: "400" }],
        "cx-caption": ["0.75rem", { lineHeight: "1.4", letterSpacing: "0.01em", fontWeight: "500" }],
      },
      borderRadius: {
        ck: "16px",
        "cx-card": "var(--cx-radius-card)",
        "cx-input": "var(--cx-radius-input)",
        "cx-button": "var(--cx-radius-button)",
        "cx-button-lg": "var(--cx-radius-button-lg)",
      },
      boxShadow: {
        ck: "0 1px 2px rgba(36, 38, 41, 0.04), 0 10px 28px rgba(36, 38, 41, 0.06)",
        "cx-subtle": "var(--cx-shadow-subtle)",
        "cx-card": "var(--cx-shadow-card)",
        "cx-dark": "var(--cx-shadow-dark)",
      },
      transitionDuration: {
        "cx-press": "120ms",
        "cx-micro": "200ms",
        "cx-ui": "250ms",
        "cx-enter": "380ms",
      },
      transitionTimingFunction: {
        "cx-out": "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      maxWidth: {
        shell: "1120px",
      },
    },
  },
  plugins: [],
};
export default config;
