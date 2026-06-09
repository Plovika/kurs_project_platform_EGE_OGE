import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import MarkdownMessage from "./MarkdownMessage";

describe("MarkdownMessage", () => {
  it("renders markdown structure and LaTeX formulas", () => {
    const { container } = render(
      <MarkdownMessage
        content={`## Разбор\n\n- Шаг 1\n- Шаг 2\n\nФормула: $x^2 + y^2 = z^2$`}
      />
    );

    expect(screen.getByRole("heading", { name: "Разбор", level: 2 })).toBeInTheDocument();
    expect(screen.getByText("Шаг 1")).toBeInTheDocument();
    expect(container.querySelector(".katex")).not.toBeNull();
  });

  it("renders code blocks without losing content", () => {
    render(
      <MarkdownMessage
        content={"```text\nПодсказка\n```"}
      />
    );

    expect(screen.getByText("Подсказка")).toBeInTheDocument();
  });
});
