import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import type { SignOutState } from "@/features/auth/actions";

import { UserMenu } from "./UserMenu";

const initialSignOut = fn(async (state: SignOutState): Promise<SignOutState> => {
  void state;
  return { status: "idle" };
});
const failedSignOut = fn(async (state: SignOutState): Promise<SignOutState> => {
  void state;
  return {
    status: "error",
    message: "Não foi possível encerrar a sessão. Tente novamente.",
  };
});

const meta = {
  component: UserMenu,
  args: {
    email: "rafael@example.com",
    signOutAction: initialSignOut,
  },
} satisfies Meta<typeof UserMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Conta: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Sair" }));
    await expect(args.signOutAction).toHaveBeenCalledOnce();
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
};

export const ErroAoSair: Story = {
  args: {
    signOutAction: failedSignOut,
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Sair" }));
    await expect(canvas.findByRole("alert")).resolves.toHaveTextContent(
      "Não foi possível encerrar a sessão. Tente novamente.",
    );
  },
};
