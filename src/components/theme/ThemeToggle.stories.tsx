import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, mocked } from "storybook/test";

import { setThemePreferenceAction } from "@/features/preferences/actions";

import { ThemeToggle } from "./ThemeToggle";

const meta = {
  title: "Layout/ThemeToggle",
  component: ThemeToggle,
  tags: ["autodocs"],
  args: {
    initialTheme: "light",
  },
} satisfies Meta<typeof ThemeToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = {
  beforeEach: () => {
    mocked(setThemePreferenceAction).mockResolvedValue({ status: "success" });
  },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: "Alternar tema" });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(setThemePreferenceAction).toHaveBeenCalledWith("dark");
  },
};

export const Dark: Story = {
  args: { initialTheme: "dark" },
  beforeEach: () => {
    mocked(setThemePreferenceAction).mockResolvedValue({ status: "success" });
  },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: "Alternar tema" });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(setThemePreferenceAction).toHaveBeenCalledWith("light");
  },
};

export const FalhaAoSalvar: Story = {
  beforeEach: () => {
    mocked(setThemePreferenceAction).mockResolvedValue({
      status: "error",
      message: "Não foi possível salvar sua preferência.",
    });
  },
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: "Alternar tema" });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "O tema mudou nesta sessão, mas não foi salvo na sua conta.",
    );
  },
};
