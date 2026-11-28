import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { HotelManager } from "../components/HotelManager";
import { getStoredHotels } from "../lib/hotelStorage";

vi.mock("../lib/api", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("HotelManager Star Rating / Class editable input", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("allows typing a custom star rating and selecting presets when adding a hotel", () => {
    render(<HotelManager inline />);

    // Open Add New Hotel drawer
    fireEvent.click(screen.getByRole("button", { name: /add first hotel/i }));

    const starInput = screen.getByLabelText(/star rating \/ class/i) as HTMLInputElement;
    expect(starInput.tagName).toBe("INPUT");
    expect(starInput.value).toBe("3 Star");

    // Open dropdown presets via toggle button and select a preset
    fireEvent.click(screen.getByRole("button", { name: /toggle star rating options/i }));
    fireEvent.click(screen.getByRole("button", { name: /5 star luxury/i }));
    expect(starInput.value).toBe("5 Star Luxury");

    // Type a custom value into the star rating input
    fireEvent.change(starInput, { target: { value: "4.5 Star Boutique" } });
    expect(starInput.value).toBe("4.5 Star Boutique");

    // Fill required fields and save
    fireEvent.change(screen.getByPlaceholderText(/hotel overa hill/i), {
      target: { value: "The Pinewood Villa" },
    });
    fireEvent.change(screen.getByPlaceholderText(/srinagar, gulmarg/i), {
      target: { value: "Pahalgam" },
    });

    fireEvent.click(screen.getByRole("button", { name: /save hotel/i }));

    const stored = getStoredHotels();
    expect(stored).toHaveLength(1);
    expect(stored[0].starRating).toBe("4.5 Star Boutique");
    expect(screen.getByText("4.5 Star Boutique")).toBeInTheDocument();
  });

  it("pre-fills custom star rating when editing an existing hotel", () => {
    localStorage.setItem(
      "travel_hotel_library_v1",
      JSON.stringify([
        {
          id: "hotel-1",
          name: "Custom Resort",
          city: "Gulmarg",
          rooms: ["Deluxe Room"],
          imageUrl: "",
          starRating: "Luxury Chalet",
        },
      ])
    );

    render(<HotelManager inline />);

    fireEvent.click(screen.getByRole("button", { name: /edit hotel/i }));
    const starInput = screen.getByLabelText(/star rating \/ class/i) as HTMLInputElement;
    expect(starInput.value).toBe("Luxury Chalet");

    fireEvent.change(starInput, { target: { value: "7 Star Ultra" } });
    fireEvent.click(screen.getByRole("button", { name: /update hotel/i }));

    const stored = getStoredHotels();
    expect(stored[0].starRating).toBe("7 Star Ultra");
  });
});
