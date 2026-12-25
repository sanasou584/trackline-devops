/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#FAFAF8",
        ink: {
          DEFAULT: "#14213D",
          light: "#2A3A5C",
        },
        slate: {
          muted: "#6B7280",
        },
        signal: {
          todo: "#94A3B8",
          progress: "#FCA311",
          done: "#2A9D6F",
          overdue: "#E5484D",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(20, 33, 61, 0.06), 0 1px 3px rgba(20, 33, 61, 0.08)",
      },
    },
  },
  plugins: [],
};
