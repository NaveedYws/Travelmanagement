import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { InquiryDashboard } from "@/components/InquiryDashboard";
import { Inquiry } from "@/lib/types";

const mockInquiriesState: { data: Inquiry[] } = { data: [] };
const mockAddMutateAsync = vi.fn().mockResolvedValue({ success: true, id: 99 });
const mockRefetch = vi.fn();

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: 3, email: "agency@example.com", company_name: "Trip Flow" },
    businessType: "travel",
    role: "admin",
    signOut: vi.fn(),
  }),
}));

vi.mock("@/hooks/useInquiries", () => ({
  useInquiries: () => ({
    inquiries: mockInquiriesState.data,
    isLoading: false,
    refetch: mockRefetch,
    updateStatus: { mutate: vi.fn() },
    deleteInquiry: { mutate: vi.fn() },
    addInquiry: { mutateAsync: mockAddMutateAsync },
    bulkImport: { mutateAsync: vi.fn().mockResolvedValue({ success: true, count: 0 }) },
  }),
}));

vi.mock("@/hooks/useProducts", () => ({
  useProducts: () => ({
    products: [
      {
        id: "11",
        user_id: "3",
        name: "Delhi to Delhi Tour Package",
        price: 25000,
        category: "travel",
        description: null,
        image_url: null,
        stock: 10,
        whatsapp: null,
        created_at: "2026-11-01T10:00:00Z",
        updated_at: "2026-11-01T10:00:00Z",
      },
    ],
    isLoading: false,
  }),
}));

function makeInquiry(idx: number, overrides: Partial<Inquiry> = {}): Inquiry {
  return {
    id: String(idx),
    product_id: "11",
    customer_name: `Customer ${idx}`,
    address: "Kashmir",
    contact_no: `98765432${String(idx).padStart(2, "0")}`,
    email: `customer${idx}@example.com`,
    destination: "Kashmir",
    arrival_date: "2026-11-26",
    pax: "2 Adults",
    message: `Requirement note ${idx}`,
    clean_message: `Requirement note ${idx}`,
    status: "new",
    source: "website",
    created_at: `2026-11-${String(Math.min(28, idx)).padStart(2, "0")}T08:17:00Z`,
    products: { name: "Delhi to Delhi Tour Package", category: "travel" },
    ...overrides,
  };
}

describe("InquiryDashboard pagination, New Query modal, and Create Quotation prefill", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInquiriesState.data = [];
  });

  it("does not show pagination when there are 10 or fewer inquiries", () => {
    mockInquiriesState.data = Array.from({ length: 10 }, (_, i) => makeInquiry(i + 1));
    render(<InquiryDashboard />);

    expect(screen.getByText("Customer 1")).toBeInTheDocument();
    expect(screen.getByText("Customer 10")).toBeInTheDocument();
    expect(screen.queryByLabelText("Inquiries pagination")).not.toBeInTheDocument();
  });

  it("paginates after 10 inquiries and navigates between pages", () => {
    mockInquiriesState.data = Array.from({ length: 14 }, (_, i) => makeInquiry(i + 1));
    render(<InquiryDashboard />);

    // Page 1 shows 1-10
    expect(screen.getByText("Customer 1")).toBeInTheDocument();
    expect(screen.getByText("Customer 10")).toBeInTheDocument();
    expect(screen.queryByText("Customer 11")).not.toBeInTheDocument();

    const pagination = screen.getByLabelText("Inquiries pagination");
    expect(pagination).toBeInTheDocument();
    expect(pagination).toHaveTextContent("Showing 1–10 of 14 inquiries");

    // Go to page 2
    fireEvent.click(screen.getByRole("button", { name: "Page 2" }));

    expect(screen.queryByText("Customer 1")).not.toBeInTheDocument();
    expect(screen.getByText("Customer 11")).toBeInTheDocument();
    expect(screen.getByText("Customer 14")).toBeInTheDocument();
    expect(screen.getByLabelText("Inquiries pagination")).toHaveTextContent("Showing 11–14 of 14 inquiries");

    // Searching filters and resets to page 1 (hiding pagination if <= 10 results)
    fireEvent.change(screen.getByPlaceholderText(/Search leads by name/i), {
      target: { value: "Customer 12" },
    });
    expect(screen.getByText("Customer 12")).toBeInTheDocument();
    expect(screen.queryByLabelText("Inquiries pagination")).not.toBeInTheDocument();
  });

  it("opens New Query modal and submits a new inquiry", async () => {
    mockInquiriesState.data = [makeInquiry(1)];
    render(<InquiryDashboard />);

    fireEvent.click(screen.getByRole("button", { name: /New Query/i }));

    expect(screen.getByText("Add New Query")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Customer Name/i), {
      target: { value: "Aarav Mehta" },
    });
    fireEvent.change(screen.getByLabelText(/Phone \/ WhatsApp/i), {
      target: { value: "9988776655" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "aarav@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Destination/i), {
      target: { value: "Manali" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Save Query/i }));

    await waitFor(() => {
      expect(mockAddMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          product_id: "11",
          customer_name: "Aarav Mehta",
          contact_no: "9988776655",
          email: "aarav@example.com",
          destination: "Manali",
          source: "manual",
          status: "new",
        })
      );
    });
  });

  it("opens Create Quotation from + action icon with prefilled name, email, and phone if available", async () => {
    mockInquiriesState.data = [
      makeInquiry(1, {
        customer_name: "Naveed khan",
        email: "khannaveed7006@gmail.com",
        contact_no: "9797821148",
      }),
      makeInquiry(2, {
        customer_name: "Email Only Lead",
        email: "only@example.com",
        contact_no: "N/A",
      }),
    ];

    render(<InquiryDashboard />);

    const createButtons = screen.getAllByRole("button", { name: "Create Quotation" });
    expect(createButtons).toHaveLength(2);

    // Click + on first inquiry (with name, email, and phone)
    fireEvent.click(createButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Create Quotation" })).toBeInTheDocument();
    });

    expect(screen.getByDisplayValue("khannaveed7006@gmail.com")).toBeInTheDocument();
    expect(screen.getByDisplayValue("9797821148")).toBeInTheDocument();
    expect(screen.getAllByDisplayValue("Naveed khan").length).toBeGreaterThanOrEqual(1);

    // Close Create Quotation modal
    const closeButtons = screen.getAllByRole("button");
    const headerClose = closeButtons.find((b) => b.querySelector("svg.lucide-x"));
    if (headerClose) fireEvent.click(headerClose);

    // Click + on second inquiry (contact_no === "N/A" should NOT prefill "N/A")
    fireEvent.click(createButtons[1]);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Create Quotation" })).toBeInTheDocument();
    });

    expect(screen.getAllByDisplayValue("Email Only Lead").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByDisplayValue("only@example.com")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("N/A")).not.toBeInTheDocument();
  }, 20000);
});
