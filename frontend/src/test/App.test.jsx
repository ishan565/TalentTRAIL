import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { useAuth } from "../context/AuthContext";

vi.mock("../context/AuthContext", () => ({ useAuth: vi.fn() }));

function renderRoute(path) {
  return render(
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </MemoryRouter>
  );
}

describe("App routes", () => {
  const login = vi.fn();

  beforeEach(() => {
    login.mockReset();
    useAuth.mockReturnValue({ user: null, loading: false, login });
  });

  it("opens the login page from a protected deep link or an unknown path", async () => {
    const { unmount } = renderRoute("/dashboard");
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    unmount();

    renderRoute("/missing-page");
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  });

  it("shows a server validation message without crashing the login page", async () => {
    login.mockRejectedValue({ response: { data: { detail: [{ msg: "Invalid form data" }] } } });
    renderRoute("/login");

    fireEvent.change(screen.getByPlaceholderText("Email"), { target: { value: "test@example.com" } });
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "test-input" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid form data");
  });
});
