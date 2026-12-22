import type { Preview } from "@storybook/nextjs-vite";
import { Geist, Geist_Mono } from "next/font/google";
import { sb } from "storybook/test";

import "../src/app/globals.css";

sb.mock(import("../src/features/preferences/actions.ts"), { spy: true });

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const preview: Preview = {
  parameters: {
    layout: "centered",
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: { disable: true },
    a11y: {
      test: "todo",
    },
    nextjs: {
      appDirectory: true,
    },
  },
  globalTypes: {
    theme: {
      description: "Tema visual",
      toolbar: {
        title: "Tema",
        icon: "mirror",
        items: [
          { value: "light", title: "Claro" },
          { value: "dark", title: "Escuro" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: "light",
  },
  decorators: [
    (Story, context) => {
      const theme = (context.globals.theme as string | undefined) ?? "light";
      if (typeof document !== "undefined") {
        document.documentElement.dataset.theme = theme;
        document.documentElement.lang = "pt-BR";
        document.documentElement.style.background = "var(--background)";
        document.documentElement.style.color = "var(--foreground)";
        document.body.classList.add(geistSans.variable, geistMono.variable);
        document.body.style.background = "var(--background)";
        document.body.style.color = "var(--foreground)";
      }

      return (
        <div className="min-w-[min(92vw,24rem)] bg-[var(--background)] text-[var(--foreground)]">
          <Story />
        </div>
      );
    },
  ],
};

export default preview;
