import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AuthTicketShell } from "./auth-ticket-shell";

describe("AuthTicketShell", () => {
  it("renders the auth heading, contents, and reference code", () => {
    render(
      <AuthTicketShell title="Masuk" stubCode="AUTH-LOGIN">
        <label htmlFor="email">Email</label>
        <input id="email" />
      </AuthTicketShell>,
    );

    expect(screen.getByRole("heading", { name: "Masuk" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByText("AUTH-LOGIN")).toBeInTheDocument();
  });
});
