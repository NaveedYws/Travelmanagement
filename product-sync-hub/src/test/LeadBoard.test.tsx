import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { LeadBoard, LEAD_STATUS_OPTIONS } from "@/components/LeadBoard";
import { RecentQuotationsPage } from "@/components/RecentQuotationsPage";
import {
  saveQuotation,
  getStoredQuotations,
  updateQuotationStatus,
  SaveQuotationInput,
} from "@/lib/quotationStorage";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: 1, email: "agency@example.com", company_name: "Trip Flow" },
    businessType: "travel",
    role: "admin",
    signOut: vi.fn(),
  }),
}));

vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn().mockResolvedValue({ message: "Saved", id: 1 }),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

function makeQuotationInput(overrides: Partial<SaveQuotationInput> = {}): SaveQuotationInput {
  return {
    quotationRef: `QT-20261113-${Math.floor(100 + Math.random() * 900)}`,
    quotationDate: "13 Nov 2026",
    validUntilDate: "13 Dec 2026",
    rateDisplayMode: "subtotal",
    clientName: "Rohan Verma",
    clientEmail: "rohan@example.com",
    clientPhone: "+91 9876543210",
    clientAddress: "Mumbai",
    adults: "2",
    children: "1",
    infants: "0",
    roomsCount: "1",
    mealPlan: "MAP (Breakfast & Dinner)",
    packageType: "Full Package",
    tripTitle: "Kashmir Tour Package",
    destination: "Kashmir",
    startDate: "2026-12-01",
    endDate: "2026-12-06",
    theme: "Honeymoon",
    heroImage: "",
    days: [],
    hotels: [],
    transports: [],
    sightseeings: [],
    flights: [],
    trains: [],
    otherServices: [],
    inclusions: ["All meals included", "Sedan transport"],
    exclusions: ["Airfare"],
    clientNotes: "Special request for lake view room",
    selectedTheme: "teal",
    includeCoverPage: false,
    gstRate: 5,
    tcsRate: 0,
    discountAmount: 0,
    finalQuotationTotal: 48500,
    status: "In Progress",
    ...overrides,
  };
}

describe("LeadBoard component and quotation status tracking", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders Kanban Board by default and Table empty state when switched to Table", () => {
    render(<LeadBoard />);
    expect(screen.getByText(/Lead Board/i)).toBeInTheDocument();
    // Default view is Kanban Board
    expect(screen.getByRole("heading", { name: "Qualified" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Converted" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Active" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Completed" })).toBeInTheDocument();

    // Switching to Table shows table empty state
    fireEvent.click(screen.getByRole("button", { name: /^Table$/i }));
    expect(screen.getByText(/No leads on the board yet/i)).toBeInTheDocument();
    expect(screen.getByText(/Create Your First Quotation/i)).toBeInTheDocument();
  });

  it("displays client name, date, quoted amount, and status dropdown for Qualified leads while excluding In Progress/Hold", () => {
    saveQuotation(
      makeQuotationInput({
        id: "draft-in-progress-1",
        clientName: "Draft Only Lead",
        status: "In Progress",
      })
    );
    saveQuotation(
      makeQuotationInput({
        id: "qualified-lead-1",
        clientName: "Aarav Sharma",
        quotationDate: "14 Nov 2026",
        finalQuotationTotal: 65000,
        tripTitle: "5N/6D Kashmir Paradise",
        destination: "Srinagar & Gulmarg",
        status: "Qualified",
      })
    );

    render(<LeadBoard />);
    fireEvent.click(screen.getByRole("button", { name: /^Table$/i }));

    expect(screen.queryByText("Draft Only Lead")).not.toBeInTheDocument();
    expect(screen.getByText("Aarav Sharma")).toBeInTheDocument();
    expect(screen.getByText("14 Nov 2026")).toBeInTheDocument();
    expect(screen.getAllByText("₹65,000").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("5N/6D Kashmir Paradise")).toBeInTheDocument();
    // Live status dropdown is present
    expect(screen.getAllByRole("combobox").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Qualified").length).toBeGreaterThanOrEqual(1);
  });

  it("updates quotation lead status to Hold, Converted, Active, or Cancel via updateQuotationStatus and persists", () => {
    const saved = saveQuotation(
      makeQuotationInput({
        id: "qt-test-status-1",
        clientName: "Priya Patel",
        finalQuotationTotal: 72000,
        status: "In Progress",
      })
    );

    expect(saved.status).toBe("In Progress");

    // Update status to Converted
    const updated = updateQuotationStatus(saved.id, "Converted");
    expect(updated?.status).toBe("Converted");

    const inStorage = getStoredQuotations().find((q) => q.id === saved.id);
    expect(inStorage?.status).toBe("Converted");

    // Update to Hold
    const updatedHold = updateQuotationStatus(saved.id, "Hold");
    expect(updatedHold?.status).toBe("Hold");

    // Update to Active
    const updatedActive = updateQuotationStatus(saved.id, "Active");
    expect(updatedActive?.status).toBe("Active");

    // Update to Completed
    const updatedCompleted = updateQuotationStatus(saved.id, "Completed");
    expect(updatedCompleted?.status).toBe("Completed");

    // Update to Canceled
    const updatedCancel = updateQuotationStatus(saved.id, "Canceled");
    expect(updatedCancel?.status).toBe("Canceled");
  });

  it("supports all 6 requested statuses in sequence: In Progress, Hold, Converted, Active, Completed, Canceled", () => {
    expect(LEAD_STATUS_OPTIONS).toEqual([
      "In Progress",
      "Hold",
      "Converted",
      "Active",
      "Completed",
      "Canceled",
    ]);
  });

  it("filters leads by status and search query", () => {
    saveQuotation(
      makeQuotationInput({
        id: "lead-1",
        clientName: "Vikas Khanna",
        destination: "Manali",
        status: "Active",
        finalQuotationTotal: 30000,
      })
    );
    saveQuotation(
      makeQuotationInput({
        id: "lead-2",
        clientName: "Ananya Roy",
        destination: "Goa",
        status: "Converted",
        finalQuotationTotal: 45000,
      })
    );

    render(<LeadBoard />);

    expect(screen.getByText("Vikas Khanna")).toBeInTheDocument();
    expect(screen.getByText("Ananya Roy")).toBeInTheDocument();

    // Filter by Converted
    const convertedFilterBtn = screen.getByRole("button", { name: /^Converted \(/i });
    fireEvent.click(convertedFilterBtn);

    expect(screen.getByText("Ananya Roy")).toBeInTheDocument();
    expect(screen.queryByText("Vikas Khanna")).not.toBeInTheDocument();

    // Switch to search
    const searchInput = screen.getByPlaceholderText(/Search leads/i);
    fireEvent.change(searchInput, { target: { value: "Goa" } });
    expect(screen.getByText("Ananya Roy")).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "Manali" } });
    expect(screen.queryByText("Ananya Roy")).not.toBeInTheDocument();
  });

  it("calls onOpenQuotation callback when clicking on lead row or open button", () => {
    const onOpenQuotation = vi.fn();
    saveQuotation(
      makeQuotationInput({
        id: "lead-open-1",
        clientName: "Kavita Rao",
        tripTitle: "Kerala Backwaters",
        status: "Qualified",
        finalQuotationTotal: 55000,
      })
    );

    render(<LeadBoard onOpenQuotation={onOpenQuotation} />);
    fireEvent.click(screen.getByRole("button", { name: /^Table$/i }));

    const leadRow = screen.getByText("Kavita Rao").closest("tr");
    expect(leadRow).toBeInTheDocument();
    fireEvent.click(leadRow!);

    expect(onOpenQuotation).toHaveBeenCalledTimes(1);
    expect(onOpenQuotation.mock.calls[0][0].clientName).toBe("Kavita Rao");
  });

  it("shows styled AlertDialog modal instead of window.confirm when deleting in LeadBoard", () => {
    const confirmSpy = vi.spyOn(window, "confirm");
    saveQuotation(
      makeQuotationInput({
        id: "lead-del-1",
        clientName: "HOLIDAYS BINDAS",
        status: "Qualified",
        finalQuotationTotal: 15960,
      })
    );

    render(<LeadBoard />);

    fireEvent.click(screen.getByTitle("Delete quotation lead"));

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.getByText("Delete this lead?")).toBeInTheDocument();
    expect(screen.getByText(/Are you sure you want to delete lead/i)).toBeInTheDocument();

    // Cancel preserves the lead
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Delete this lead?")).not.toBeInTheDocument();
    expect(screen.getByText("HOLIDAYS BINDAS")).toBeInTheDocument();

    // Re-open and confirm delete
    fireEvent.click(screen.getByTitle("Delete quotation lead"));
    fireEvent.click(screen.getByRole("button", { name: "Delete Lead" }));
    expect(screen.queryByText("HOLIDAYS BINDAS")).not.toBeInTheDocument();

    confirmSpy.mockRestore();
  });

  it("shows styled AlertDialog modal instead of window.confirm when deleting in Last 10 Quotations", () => {
    const confirmSpy = vi.spyOn(window, "confirm");
    saveQuotation(
      makeQuotationInput({
        id: "recent-del-1",
        clientName: "HOLIDAYS BINDAS",
        finalQuotationTotal: 15960,
      })
    );

    render(<RecentQuotationsPage onOpenQuotation={vi.fn()} />);

    fireEvent.click(screen.getByTitle("Delete quotation"));

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.getByText("Delete this quotation?")).toBeInTheDocument();
    expect(screen.getByText(/Are you sure you want to delete quotation for/i)).toBeInTheDocument();

    // Cancel preserves the quotation
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Delete this quotation?")).not.toBeInTheDocument();
    expect(screen.getByText("HOLIDAYS BINDAS")).toBeInTheDocument();

    // Re-open and confirm delete
    fireEvent.click(screen.getByTitle("Delete quotation"));
    fireEvent.click(screen.getByRole("button", { name: "Delete Quotation" }));
    expect(screen.queryByText("HOLIDAYS BINDAS")).not.toBeInTheDocument();

    confirmSpy.mockRestore();
  });

  it("renders Board view by default with Qualified, Converted, Active, Completed columns, View detail modal, and Add a custom stage card", () => {
    saveQuotation(
      makeQuotationInput({
        id: "board-lead-1",
        clientName: "Riya Sen",
        status: "Qualified",
        startDate: "2026-12-10",
        endDate: "2026-12-15",
        finalQuotationTotal: 42000,
      })
    );
    saveQuotation(
      makeQuotationInput({
        id: "board-lead-2",
        clientName: "Aman Verma",
        status: "Converted",
        finalQuotationTotal: 88000,
      })
    );

    render(<LeadBoard />);

    // Board view is rendered by default with all 4 stages + Add a custom stage card
    expect(screen.getByRole("heading", { name: "Qualified" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Converted" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Active" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Completed" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Add a custom stage" })).toBeInTheDocument();

    // Board cards do NOT render WhatsApp links; they render View lead details buttons
    expect(screen.queryByTitle("Message on WhatsApp")).not.toBeInTheDocument();
    const viewButtons = screen.getAllByRole("button", { name: "View lead details" });
    expect(viewButtons).toHaveLength(2);

    // Populated leads appear in Qualified and Converted; empty stages show empty states
    expect(screen.getByText("Riya Sen")).toBeInTheDocument();
    expect(screen.getByText("Aman Verma")).toBeInTheDocument();
    expect(screen.getByText("No Active leads")).toBeInTheDocument();
    expect(screen.getByText("No Completed leads")).toBeInTheDocument();

    // Clicking View on Riya Sen opens Detail Modal with Arrival, Departure, Name, Amount
    fireEvent.click(viewButtons[0]);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Riya Sen")).toBeInTheDocument();
    expect(within(dialog).getByText("Arrival Date")).toBeInTheDocument();
    expect(within(dialog).getByText("Departure Date")).toBeInTheDocument();
    expect(within(dialog).getByText("10 Dec 2026")).toBeInTheDocument();
    expect(within(dialog).getByText("15 Dec 2026")).toBeInTheDocument();
    expect(within(dialog).getByText("₹42,000")).toBeInTheDocument();
    const closeButtons = within(dialog).getAllByRole("button", { name: "Close" });
    fireEvent.click(closeButtons[0]);

    // Create a custom stage via modal
    fireEvent.click(screen.getByRole("button", { name: "Add custom stage" }));
    fireEvent.change(screen.getByLabelText(/Stage Name/i), {
      target: { value: "Negotiation" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Stage" }));

    expect(screen.getByRole("heading", { name: "Negotiation" })).toBeInTheDocument();
    expect(screen.getByText("No Negotiation leads")).toBeInTheDocument();
  }, 15000);

  it("filters leads by Today, Yesterday, Last 7 Days, and Calendar date picker", () => {
    const now = new Date();
    const todayIso = now.toISOString();
    const yesterdayDate = new Date(now);
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const fiveDaysAgoDate = new Date(now);
    fiveDaysAgoDate.setDate(fiveDaysAgoDate.getDate() - 5);
    const twentyDaysAgoDate = new Date(now);
    twentyDaysAgoDate.setDate(twentyDaysAgoDate.getDate() - 20);

    const seed = [
      {
        ...makeQuotationInput({ id: "lead-today", clientName: "Today Lead", status: "Qualified" }),
        createdAt: todayIso,
        updatedAt: todayIso,
      },
      {
        ...makeQuotationInput({ id: "lead-yesterday", clientName: "Yesterday Lead", status: "Qualified" }),
        createdAt: yesterdayDate.toISOString(),
        updatedAt: yesterdayDate.toISOString(),
      },
      {
        ...makeQuotationInput({ id: "lead-5days", clientName: "Five Days Lead", status: "Active" }),
        createdAt: fiveDaysAgoDate.toISOString(),
        updatedAt: fiveDaysAgoDate.toISOString(),
      },
      {
        ...makeQuotationInput({ id: "lead-20days", clientName: "Old Lead", status: "Converted" }),
        createdAt: twentyDaysAgoDate.toISOString(),
        updatedAt: twentyDaysAgoDate.toISOString(),
      },
    ];
    localStorage.setItem("travel_quotations_v1", JSON.stringify(seed));

    render(<LeadBoard />);

    // All Dates shows all 4
    expect(screen.getByText("Today Lead")).toBeInTheDocument();
    expect(screen.getByText("Yesterday Lead")).toBeInTheDocument();
    expect(screen.getByText("Five Days Lead")).toBeInTheDocument();
    expect(screen.getByText("Old Lead")).toBeInTheDocument();

    // Today
    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(screen.getByText("Today Lead")).toBeInTheDocument();
    expect(screen.queryByText("Yesterday Lead")).not.toBeInTheDocument();
    expect(screen.queryByText("Five Days Lead")).not.toBeInTheDocument();
    expect(screen.queryByText("Old Lead")).not.toBeInTheDocument();

    // Yesterday
    fireEvent.click(screen.getByRole("button", { name: "Yesterday" }));
    expect(screen.queryByText("Today Lead")).not.toBeInTheDocument();
    expect(screen.getByText("Yesterday Lead")).toBeInTheDocument();
    expect(screen.queryByText("Five Days Lead")).not.toBeInTheDocument();
    expect(screen.queryByText("Old Lead")).not.toBeInTheDocument();

    // Last 7 Days
    fireEvent.click(screen.getByRole("button", { name: "Last 7 Days" }));
    expect(screen.getByText("Today Lead")).toBeInTheDocument();
    expect(screen.getByText("Yesterday Lead")).toBeInTheDocument();
    expect(screen.getByText("Five Days Lead")).toBeInTheDocument();
    expect(screen.queryByText("Old Lead")).not.toBeInTheDocument();

    // Calendar popover opens and allows selecting today's date
    fireEvent.click(screen.getByRole("button", { name: /Calendar/i }));
    const todayGridBtn = screen.getAllByRole("gridcell").find((cell) => {
      return (
        !cell.hasAttribute("disabled") &&
        cell.textContent?.trim() === String(now.getDate()) &&
        !cell.className.includes("day-outside")
      );
    });
    expect(todayGridBtn).toBeTruthy();
    fireEvent.click(todayGridBtn!);

    expect(screen.getByText("Today Lead")).toBeInTheDocument();
    expect(screen.queryByText("Yesterday Lead")).not.toBeInTheDocument();

    // All Dates restores everything
    fireEvent.click(screen.getByRole("button", { name: "All Dates" }));
    expect(screen.getByText("Old Lead")).toBeInTheDocument();
  });
});
