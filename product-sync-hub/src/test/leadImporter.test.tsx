import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { parseCsvFile, normalizeRowsToLeads } from "@/lib/leadParsers";
import { LeadImporterModal } from "@/components/LeadImporterModal";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: 3, email: "agency@example.com" },
  }),
}));

vi.mock("@/hooks/useProducts", () => ({
  useProducts: () => ({
    products: [],
    isLoading: false,
  }),
}));

describe("leadParsers & LeadImporterModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("summarizes repeated TooManyFields CSV errors instead of repeating per row", async () => {
    const header = "Campaign Name,Full Name,Phone,Email,IP Address";
    const rows = Array.from({ length: 10 }, (_, i) =>
      `Summer Camp,User ${i},+91987654321${i},user${i}@example.com,2405:201:5507:f078::${i},extra1,extra2`
    );
    const csv = [header, ...rows].join("\n");
    const file = new File([csv], "leads.csv", { type: "text/csv" });

    const result = await parseCsvFile(file);

    expect(result.leads).toHaveLength(10);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain("10 rows had extra or missing columns");
  });

  it("does not map IP Address to address and prioritizes Full Name over Campaign Name", () => {
    const leads = normalizeRowsToLeads([
      {
        "Campaign Name": "Bali Promo",
        "Full Name": "Asif Khan",
        "Phone": "+91 99999 88888",
        "Email": "Khanaasifmanzoor234@gmail.com",
        "IP Address": "2405:201:5507:f078:a0e7:5418:2e28:7798",
        "City": "Srinagar",
      },
    ]);

    expect(leads).toHaveLength(1);
    expect(leads[0].customer_name).toBe("Asif Khan");
    expect(leads[0].campaign_name).toBe("Bali Promo");
    expect(leads[0].address).toBe("Srinagar");
    expect(leads[0].message || "").not.toContain("2405:201");
  });

  it("submits product_id: null when user has no packages/products", async () => {
    const bulkImportFn = vi.fn().mockResolvedValue({ success: true, count: 1 });

    render(
      <LeadImporterModal
        open={true}
        onOpenChange={vi.fn()}
        onImportSuccess={vi.fn()}
        bulkImportFn={bulkImportFn}
      />
    );

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const csv = "Name,Phone,Email\nAarav,+919876543210,aarav@example.com";
    const file = new File([csv], "test.csv", { type: "text/csv" });

    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Import 1 Leads/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Import 1 Leads/i }));

    await waitFor(() => {
      expect(bulkImportFn).toHaveBeenCalledWith([
        expect.objectContaining({
          product_id: null,
          customer_name: "Aarav",
          contact_no: "+919876543210",
          email: "aarav@example.com",
        }),
      ]);
    });
  });
});
