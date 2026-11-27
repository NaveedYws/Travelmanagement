import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ItineraryMaker } from "@/components/ItineraryMaker";
import { saveQuotation } from "@/lib/quotationStorage";

const mockUser = {
  id: 3,
  email: "agency@example.com",
  company_name: "Holidays Bindas",
};

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: mockUser }),
}));

const mockApiGet = vi.fn();

vi.mock("@/lib/api", () => ({
  api: {
    get: (...args: any[]) => mockApiGet(...args),
    post: vi.fn().mockResolvedValue({}),
    put: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}));

describe("ItineraryMaker Recent Package selector (Last 10 Quotations & Manage Packages)", () => {
  beforeEach(() => {
    localStorage.clear();
    mockApiGet.mockReset();
    mockApiGet.mockResolvedValue({
      products: [
        {
          id: "901",
          user_id: "3",
          name: "Gulmarg Snow Retreat",
          title: "Gulmarg Snow Retreat",
          duration: "4 Nights / 5 Days",
          price: 32000,
          category: "travel",
          inclusions: ["Breakfast & Dinner", "Airport Transfers"],
          exclusions: ["Airfare"],
          itinerary: [
            { day: 1, title: "Arrive Srinagar", description: "Dal Lake Shikara Ride" },
            { day: 2, title: "Gulmarg Tour", description: "Gondola Phase 1" },
          ],
          created_at: "2026-11-01T10:00:00Z",
          updated_at: "2026-11-01T10:00:00Z",
        },
      ],
    });
  });

  it("shows Last 10 Quotation and Manage Packages tags without client names and preserves client details on selection", async () => {
    // Save 6 quotations in localStorage (more than old 5 limit, so both up to 10 & Manage Packages must show)
    for (let i = 1; i <= 6; i++) {
      saveQuotation({
        quotationRef: `QT-HIST-${i}`,
        clientName: i === 6 ? "Farooq" : `Past Client ${i}`,
        clientEmail: `past${i}@example.com`,
        clientPhone: `999000000${i}`,
        clientAddress: `City ${i}`,
        tripTitle: i === 6 ? "5 DAYS 4 NIGHTS" : `Trip Package ${i}`,
        destination: "Kashmir",
        startDate: "2026-11-20",
        endDate: "2026-11-24",
        finalQuotationTotal: 25000 + i * 1000,
        days: [
          {
            day: 1,
            destination: "Srinagar",
            title: `Day 1 of ${i}`,
            activities: "Sightseeing",
            description: "Arrival",
            images: [],
          },
        ],
        hotels: [],
        transports: [],
        flights: [],
        sightseeings: [],
        otherServices: [],
        inclusions: ["Houseboat Stay"],
        exclusions: [],
      });
    }

    render(
      <ItineraryMaker
        initialPrefill={{
          clientName: "Second Client Name",
          clientEmail: "second@example.com",
          clientPhone: "9876543210",
          clientAddress: "Delhi",
        }}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Create Itinerary/i }));

    // Switch to Recent Package tab
    fireEvent.click(screen.getByRole("button", { name: "Recent Package" }));

    const selectEl = await screen.findByLabelText("Recent Packages and Manage Packages") as HTMLSelectElement;

    await waitFor(() => {
      const optionTexts = Array.from(selectEl.options).map((o) => o.textContent || "");
      expect(optionTexts.some((t) => t.includes("5 DAYS 4 NIGHTS") && t.includes("Last 10 Quotation"))).toBe(true);
      expect(optionTexts.some((t) => t.includes("Gulmarg Snow Retreat") && t.includes("Manage Packages"))).toBe(true);
      // Client name must NEVER appear in any option text
      expect(optionTexts.some((t) => t.includes("Client:") || t.includes("Farooq") || t.includes("Past Client"))).toBe(false);
    });

    // Find the option for "5 DAYS 4 NIGHTS" (saved with Farooq)
    const farooqPkgOption = Array.from(selectEl.options).find((o) =>
      (o.textContent || "").includes("5 DAYS 4 NIGHTS")
    )!;
    fireEvent.change(selectEl, { target: { value: farooqPkgOption.value } });

    // Package title loads, while second client's details are NOT overwritten by Farooq's details
    expect((screen.getByPlaceholderText("e.g. 5 Days Kashmir Paradise Tour") as HTMLInputElement).value).toBe(
      "5 DAYS 4 NIGHTS"
    );
    expect((screen.getByPlaceholderText("e.g. John Doe") as HTMLInputElement).value).toBe("Second Client Name");
    expect((screen.getByPlaceholderText("client@example.com") as HTMLInputElement).value).toBe("second@example.com");
    expect((screen.getByPlaceholderText("+91 98765 43210") as HTMLInputElement).value).toBe("9876543210");
    expect((screen.getByPlaceholderText("e.g. Mumbai, India") as HTMLInputElement).value).toBe("Delhi");

    // Also test selecting a Manage Packages item preserves client details and loads package title
    const catalogOption = Array.from(selectEl.options).find((o) =>
      (o.textContent || "").includes("Gulmarg Snow Retreat")
    )!;
    fireEvent.change(selectEl, { target: { value: catalogOption.value } });

    expect((screen.getByPlaceholderText("e.g. 5 Days Kashmir Paradise Tour") as HTMLInputElement).value).toBe(
      "Gulmarg Snow Retreat"
    );
    expect((screen.getByPlaceholderText("e.g. John Doe") as HTMLInputElement).value).toBe("Second Client Name");
  }, 20000);

  it("leaves client fields blank when no client is entered and a Last 10 Quotation package is chosen", async () => {
    saveQuotation({
      quotationRef: "QT-BLANK-1",
      clientName: "Farooq",
      clientEmail: "farooq@example.com",
      clientPhone: "9900112233",
      clientAddress: "Srinagar",
      tripTitle: "Sonamarg Special",
      destination: "Kashmir",
      startDate: "2026-12-01",
      endDate: "2026-12-04",
      finalQuotationTotal: 19000,
      days: [
        {
          day: 1,
          destination: "Sonamarg",
          title: "Arrival",
          activities: "Tour",
          description: "Arrival",
          images: [],
        },
      ],
      hotels: [],
      transports: [],
      flights: [],
      sightseeings: [],
      otherServices: [],
      inclusions: [],
      exclusions: [],
    });

    render(<ItineraryMaker />);
    fireEvent.click(screen.getByRole("button", { name: /Create Itinerary/i }));
    fireEvent.click(screen.getByRole("button", { name: "Recent Package" }));

    const selectEl = (await screen.findByLabelText("Recent Packages and Manage Packages")) as HTMLSelectElement;
    const sonamargOption = Array.from(selectEl.options).find((o) =>
      (o.textContent || "").includes("Sonamarg Special")
    )!;

    fireEvent.change(selectEl, { target: { value: sonamargOption.value } });

    expect((screen.getByPlaceholderText("e.g. 5 Days Kashmir Paradise Tour") as HTMLInputElement).value).toBe(
      "Sonamarg Special"
    );
    expect((screen.getByPlaceholderText("e.g. John Doe") as HTMLInputElement).value).toBe("");
    expect((screen.getByPlaceholderText("client@example.com") as HTMLInputElement).value).toBe("");
    expect((screen.getByPlaceholderText("+91 98765 43210") as HTMLInputElement).value).toBe("");
    expect((screen.getByPlaceholderText("e.g. Mumbai, India") as HTMLInputElement).value).toBe("");
  }, 20000);
});
