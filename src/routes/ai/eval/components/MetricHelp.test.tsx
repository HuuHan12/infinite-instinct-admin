import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { TooltipProvider } from "@/component/ui/tooltip";
import { MetricHelp } from "./MetricHelp";

it("opens metric help on click and keyboard focus, and dismisses with Escape", async () => {
  const user = userEvent.setup();
  render(<TooltipProvider><MetricHelp label="MRR" content={{ title: "MRR — Mean Reciprocal Rank", description: "Hạng 2 được 0,5; không có trong Top 10 được 0.", direction: "Càng gần 1 càng tốt" }} /></TooltipProvider>);
  const trigger = screen.getByRole("button", { name: "Giải thích chỉ số MRR" });
  await user.click(trigger);
  expect(await screen.findByRole("tooltip")).toHaveTextContent("Hạng 2 được 0,5");
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
  await user.tab();
  await user.tab({ shift: true });
  expect(await screen.findByRole("tooltip")).toHaveTextContent("Càng gần 1 càng tốt");
});
