import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CompanyProfileSettings } from "@/components/CompanyProfileSettings";

const mockUpdateProfile = vi.fn().mockResolvedValue(undefined);
const mockUser = {
  id: 3,
  email: "holidaysbindas@gmail.com",
  company_name: "HOLIDAYS BINDAS TOUR & TRAVELS",
  tourism_reg_no: "JKTDC/REG/2026/101",
};

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: mockUser,
    updateProfile: mockUpdateProfile,
  }),
}));

describe("CompanyProfileSettings Tourism Registration No.", () => {
  beforeEach(() => {
    localStorage.clear();
    mockUpdateProfile.mockClear();
  });

  it("renders Tourism Registration No. field with existing value and submits updated value", async () => {
    render(<CompanyProfileSettings />);

    const input = screen.getByLabelText(/Tourism Registration No\./i) as HTMLInputElement;
    expect(input).toBeInTheDocument();
    expect(input.value).toBe("JKTDC/REG/2026/101");

    fireEvent.change(input, { target: { value: "JK-TOUR-2026-999" } });
    expect(input.value).toBe("JK-TOUR-2026-999");

    const saveBtn = screen.getByRole("button", { name: /Save Profile & Bank Details/i });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(mockUpdateProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          company_name: "HOLIDAYS BINDAS TOUR & TRAVELS",
          tourism_reg_no: "JK-TOUR-2026-999",
        })
      );
    });
  });
});
