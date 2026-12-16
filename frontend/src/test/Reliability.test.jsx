import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { AuthProvider } from "../context/AuthContext";
import { api, getToken, setToken } from "../lib/api";
import AutoCopilot from "../pages/AutoCopilot";
import JobSearch from "../pages/JobSearch";

function router(children, route = "/") {
  return <MemoryRouter initialEntries={[route]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>{children}</MemoryRouter>;
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("recovery from workflow failures", () => {
  it("keeps the session token and retries the requested page after a network error", async () => {
    setToken("test-session");
    vi.spyOn(api, "me").mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({ email: "user@example.com" });
    vi.spyOn(api, "searchJobs").mockResolvedValue([]);
    render(router(<AuthProvider><App /></AuthProvider>, "/jobs"));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t reconnect");
    expect(getToken()).toBe("test-session");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Job Search" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Workspace page" })).toHaveValue("/jobs");
  });

  it("shows a search error and allows another search to succeed", async () => {
    const search = vi.spyOn(api, "searchJobs").mockRejectedValueOnce({
      response: { data: { detail: [{ msg: "Provider temporarily unavailable" }] } },
    }).mockResolvedValueOnce([]);
    render(<JobSearch />);

    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Provider temporarily unavailable");
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(await screen.findByRole("status")).toHaveTextContent("No matching jobs");
    expect(search).toHaveBeenCalledTimes(2);
  });

  it("saves an Autopilot match without a stored job ID", async () => {
    vi.spyOn(api, "activeResume").mockResolvedValue({ parsed: {} });
    vi.spyOn(api, "runPipeline").mockResolvedValue({
      ranked_jobs: [{ job: { title: "Backend Engineer", company: "Acme" }, final_score: 0.7 }],
    });
    const save = vi.spyOn(api, "createManualApplication").mockResolvedValue({ id: 4 });
    render(router(<AutoCopilot />));

    fireEvent.click(screen.getByRole("button", { name: "Run Autopilot" }));
    fireEvent.click(await screen.findByRole("button", { name: "Save to tracker" }));
    expect(await screen.findByRole("button", { name: "Saved to tracker" })).toBeDisabled();
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ title: "Backend Engineer", company: "Acme" }));
  });
});
