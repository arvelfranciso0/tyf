import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MISSION } from "../content";
import { Hero } from "./hero";

describe("Hero", () => {
  it("shows the headline and mission", () => {
    render(<Hero />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/follows Christ/);
    expect(screen.getByText(MISSION)).toBeTruthy();
  });
});
