import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProtectedRoute } from "./protected-route";

// Mock the auth hook so we can drive ProtectedRoute through every access path.
const useAuthMock = vi.fn();
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => useAuthMock(),
}));

// Render <Navigate> as a marker element so we can assert the redirect target
// without pulling in a real router.
vi.mock("react-router-dom", () => ({
  Navigate: ({ to }: { to: string }) => <div data-testid="navigate" data-to={to} />,
}));

type AuthState = {
  user: unknown;
  loading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
};

const authState = (overrides: Partial<AuthState> = {}): AuthState => ({
  user: { id: "u1" },
  loading: false,
  isAdmin: false,
  isSuperAdmin: false,
  ...overrides,
});

const Child = () => <div data-testid="child">protected content</div>;

const redirectTarget = () =>
  screen.getByTestId("navigate").getAttribute("data-to");

describe("ProtectedRoute", () => {
  beforeEach(() => {
    useAuthMock.mockReset();
  });

  it("shows a loading indicator while auth is resolving", () => {
    useAuthMock.mockReturnValue(authState({ loading: true, user: null }));

    render(
      <ProtectedRoute>
        <Child />
      </ProtectedRoute>,
    );

    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(screen.queryByTestId("child")).not.toBeInTheDocument();
  });

  it("redirects unauthenticated users to /login", () => {
    useAuthMock.mockReturnValue(authState({ user: null }));

    render(
      <ProtectedRoute>
        <Child />
      </ProtectedRoute>,
    );

    expect(redirectTarget()).toBe("/login");
    expect(screen.queryByTestId("child")).not.toBeInTheDocument();
  });

  it("renders children for an authenticated user with no role requirement", () => {
    useAuthMock.mockReturnValue(authState());

    render(
      <ProtectedRoute>
        <Child />
      </ProtectedRoute>,
    );

    expect(screen.getByTestId("child")).toBeInTheDocument();
  });

  it("sends a super admin away from super-admin-excluded routes to /tenants", () => {
    useAuthMock.mockReturnValue(authState({ isSuperAdmin: true }));

    render(
      <ProtectedRoute excludeSuperAdmin>
        <Child />
      </ProtectedRoute>,
    );

    expect(redirectTarget()).toBe("/tenants");
  });

  it("redirects non-super-admins away from super-admin-only routes to /", () => {
    useAuthMock.mockReturnValue(authState({ isSuperAdmin: false }));

    render(
      <ProtectedRoute requireSuperAdmin>
        <Child />
      </ProtectedRoute>,
    );

    expect(redirectTarget()).toBe("/");
  });

  it("redirects non-admins away from admin-only routes to /", () => {
    useAuthMock.mockReturnValue(authState({ isAdmin: false }));

    render(
      <ProtectedRoute requireAdmin>
        <Child />
      </ProtectedRoute>,
    );

    expect(redirectTarget()).toBe("/");
  });

  it("renders children for an admin on an admin-only route", () => {
    useAuthMock.mockReturnValue(authState({ isAdmin: true }));

    render(
      <ProtectedRoute requireAdmin>
        <Child />
      </ProtectedRoute>,
    );

    expect(screen.getByTestId("child")).toBeInTheDocument();
  });
});
