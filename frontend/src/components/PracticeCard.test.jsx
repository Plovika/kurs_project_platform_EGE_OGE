import { test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PracticeCard from "./PracticeCard";

test("shows immediate feedback after checking practice", async () => {
  const user = userEvent.setup();
  const onCheck = vi.fn().mockResolvedValue({
    is_correct: true,
    correct_answer: "32",
    explanation: "2^3 * 2^2 = 2^5 = 32."
  });

  render(
    <PracticeCard
      task={{ id: 7, prompt: "Вычислите 2^3 * 2^2", hint: "Сложите показатели." }}
      onCheck={onCheck}
    />
  );

  await user.type(screen.getByPlaceholderText("Введите ответ"), "32");
  await user.click(screen.getByRole("button", { name: "Проверить сразу" }));

  expect(onCheck).toHaveBeenCalledWith(7, "32");
  expect(await screen.findByText("Ответ верный")).toBeInTheDocument();
  expect(screen.getByText(/2\^5 = 32/)).toBeInTheDocument();
});
