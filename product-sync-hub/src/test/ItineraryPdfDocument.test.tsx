import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import {
  ItineraryPdfDocument,
  ItineraryPdfData,
  planContentPages,
  packPagesFromMeasuredHeights,
  resolvePdfTheme,
  PDF_THEMES,
} from "@/components/ItineraryPdfDocument";

const makeDay = (day: number, title: string, bullets: string[]) => ({
  day,
  destination: "Srinagar",
  title,
  activities: "",
  description: bullets.join("\n"),
  images: ["data:image/gif;base64,R0lGODlhAQABAAAAACw="],
  highlights: ["Scenic Views"],
});

const sampleData: ItineraryPdfData = {
  clientName: "Deepak",
  tripTitle: "Kashmir Paradise Tour",
  destination: "Srinagar, Gulmarg, Pahalgam",
  startDate: "2026-05-10",
  endDate: "2026-05-16",
  duration: "6 Nights / 7 Days",
  dateRange: "10 May 2026 - 16 May 2026",
  adults: "2",
  children: "0",
  theme: "luxury",
  finalRate: "48500",
  heroImage: "",
  flights: [],
  hotels: [
    {
      hotelName: "Hotel Akbar Srinagar",
      location: "Srinagar",
      checkIn: "2026-05-10",
      checkOut: "2026-05-13",
      roomCategory: "Deluxe Room",
      mealPlan: "MAP (Breakfast & Dinner)",
      nights: 3,
      rooms: 1,
    },
    {
      hotelName: "Pine View Pahalgam",
      location: "Pahalgam",
      checkIn: "2026-05-13",
      checkOut: "2026-05-15",
      roomCategory: "Super Deluxe Room",
      mealPlan: "MAP (Breakfast & Dinner)",
      nights: 2,
      rooms: 1,
    },
  ],
  transports: [
    {
      date: "2026-05-10",
      vehicleType: "Innova Crysta",
      route: "Srinagar Airport -> Pahalgam -> Gulmarg -> Srinagar",
      pickupTime: "10:00",
      dropoff: "Airport",
      notes: "Dedicated AC cab with driver, fuel, toll and parking",
      vehiclesCount: 1,
    },
  ],
  days: [
    makeDay(1, "Arrival in Srinagar", [
      "Pickup from Srinagar Airport.",
      "Transfer to houseboat on Dal Lake.",
      "Evening Shikara ride.",
      "Dinner and overnight stay.",
    ]),
    makeDay(2, "Srinagar to Pahalgam", [
      "Breakfast at houseboat.",
      "Drive to Pahalgam via Pampore saffron fields.",
      "Visit Awantipora ruins.",
      "Evening leisure by Lidder River.",
      "Dinner and overnight stay in Pahalgam.",
    ]),
    makeDay(3, "Pahalgam Sightseeing", [
      "Breakfast at hotel.",
      "Explore Betaab Valley.",
      "Visit Aru Valley and Chandanwari.",
      "Return to hotel for dinner.",
    ]),
    makeDay(4, "Pahalgam to Srinagar", [
      "Breakfast at hotel.",
      "Drive back to Srinagar.",
      "Check-in to hotel.",
      "Evening shopping at Lal Chowk.",
      "Dinner and overnight stay.",
    ]),
    makeDay(5, "Day 5: : Srinagar – Gulmarg Excursion – Srinagar", [
      "Breakfast at the houseboat.",
      "Proceed for a full-day excursion to Gulmarg.",
      "Enjoy beautiful snow-covered mountain views (season permitting).",
      "Optional Gondola cable-car ride at your own expense.",
      "Return to Srinagar.",
      "Dinner and overnight stay at Srinagar hotel.",
    ]),
    makeDay(6, "Day 6: Srinagar Local Sightseeing", [
      "Breakfast at the hotel.",
      "Visit famous Mughal Gardens:",
      "Nishat Bagh",
      "Shalimar Bagh",
      "Chashme Shahi",
      "Pari Mahal",
      "Shankaracharya Temple",
      "Hazratbal Shrine",
      "Return to hotel.",
      "Dinner and overnight stay in Srinagar.",
    ]),
  ],
  inclusions: [
    "Accommodation on twin sharing basis",
    "Daily Breakfast & Dinner",
    "All sightseeing & transfers by private vehicle",
  ],
  exclusions: [
    "Airfare / Train tickets",
    "Gondola cable car tickets",
    "Personal expenses and tips",
  ],
  clientNotes: "Check-in time is 2:00 PM and check-out time is 11:00 AM.",
};

describe("ItineraryPdfDocument uniform text sizes", () => {
  it("uses identical text size classes for section headings, day titles, and bullets across all pages", () => {
    const { container } = render(
      <ItineraryPdfDocument
        data={sampleData}
        user={{
          id: 1,
          email: "agent@example.com",
          company_name: "Holidays Bindas",
          bank_account_no: "1234567890",
          bank_ifsc: "SBIN0001234",
        }}
      />
    );

    const pages = Array.from(container.querySelectorAll("[data-pdf-page]"));
    expect(pages.length).toBeGreaterThanOrEqual(3);

    // Every section header (CONFIRMED ACCOMMODATION, TRANSPORTATION, DAY-WISE ITINERARY PART 1/2, INCLUSIONS, PAYMENT) uses text-[13px]
    const sectionHeadings = Array.from(container.querySelectorAll("h3")).filter(
      (h) => h.className.includes("uppercase tracking-wider")
    );
    expect(sectionHeadings.length).toBeGreaterThanOrEqual(5);
    for (const heading of sectionHeadings) {
      expect(heading.className).toContain("text-[13px]");
    }

    // Every Day card heading across all pages has identical text-[13.5px] class and clean Day X: prefix
    const dayHeadings = Array.from(container.querySelectorAll("h4")).filter((h) =>
      /^Day \d+:/.test(h.textContent || "")
    );
    expect(dayHeadings).toHaveLength(6);
    for (const dayHeading of dayHeadings) {
      expect(dayHeading.className).toContain("text-[13.5px]");
      expect(dayHeading.textContent).not.toMatch(/^Day \d+:\s*:/);
    }

    // Every Day bullet point across all pages has identical text-[12px] class
    const dayBulletLists = dayHeadings.map((h) =>
      h.closest("div.flex-1")?.querySelectorAll("ul li span.break-words")
    );
    for (const spans of dayBulletLists) {
      expect(spans && spans.length).toBeGreaterThan(0);
      spans?.forEach((span) => {
        expect(span.className).toContain("text-[12px]");
      });
    }

    // Inclusions/Exclusions lists and Special Agent Notes also use text-[12px]
    const incExcLists = Array.from(container.querySelectorAll("ul.text-\\[12px\\]"));
    expect(incExcLists).toHaveLength(2);
    expect(container.textContent).toContain("Day 5: Srinagar – Gulmarg Excursion – Srinagar");
  });

  it("packs Day 5 onto Page 2 alongside Days 1-4 when remaining page space fits it", () => {
    const kashmirDays = [
      { ...sampleData.days[0], highlights: [] },
      { ...sampleData.days[1], highlights: [] },
      { ...sampleData.days[2], highlights: [] },
      {
        day: 4,
        destination: "Srinagar",
        title: "Pahalgam – Srinagar Houseboat",
        activities: "",
        description: [
          "Breakfast at the hotel.",
          "Enjoy Pahalgam sightseeing.",
          "Visit beautiful valleys and scenic locations.",
          "Later drive towards Srinagar.",
          "Check in at houseboat.",
          "Enjoy a complimentary Shikara ride on Dal Lake.",
          "Dinner and overnight stay in houseboat.",
        ].join("\n"),
        images: ["data:image/gif;base64,R0lGODlhAQABAAAAACw="],
        highlights: [],
      },
      { ...sampleData.days[4], highlights: [] },
      { ...sampleData.days[5], highlights: [] },
    ];

    const pages = planContentPages({
      activeDays: kashmirDays,
      activeHotels: sampleData.hotels,
      activeTransports: sampleData.transports,
      activeActivities: [],
      effectiveInclusions: sampleData.inclusions,
      effectiveExclusions: sampleData.exclusions,
      hasPaymentDetails: true,
      clientNotes: sampleData.clientNotes,
    });

    // With 2 hotels & transport, Page 1 continues displaying Day 1 in the available space
    expect(pages[0].hotels).toBeDefined();
    expect(pages[0].transports).toBeDefined();
    expect(pages[0].days?.list.map((d) => d.day)).toEqual([1]);
    expect(pages[1].days?.list.map((d) => d.day)).toEqual([2, 3, 4, 5]);
    expect(pages[2].days?.list.map((d) => d.day)).toEqual([6]);
  });

  it("fills available space on Page 1 with itinerary days when there is only 1 hotel instead of leaving page empty", () => {
    const pages = planContentPages({
      activeDays: sampleData.days,
      activeHotels: [sampleData.hotels[0]],
      activeTransports: sampleData.transports,
      activeActivities: [],
      effectiveInclusions: sampleData.inclusions,
      effectiveExclusions: sampleData.exclusions,
      hasPaymentDetails: true,
      clientNotes: sampleData.clientNotes,
    });

    // Page 1 has 1 hotel, transport, and continues displaying Day 1 in the available space
    expect(pages[0].hotels?.list.length).toBe(1);
    expect(pages[0].transports?.list.length).toBe(1);
    expect(pages[0].days?.list.map((d) => d.day)).toEqual([1]);
    expect(pages[1].days?.list.map((d) => d.day)).toEqual([2, 3, 4, 5]);
    expect(pages[2].days?.list.map((d) => d.day)).toEqual([6]);
  });

  it("never overflows Day 6 into the footer when days have detailed titles and bullets (as in Leh Ladakh screenshot)", () => {
    const lehDays = [
      makeDay(1, "Arrival in Leh & Acclimatization", [
        "Welcome to Leh. Meet our representative at Leh Airport.",
        "Transfer to the hotel and check in.",
        "Complete rest recommended for high altitude acclimatization.",
        "Evening leisurely walk in Leh market.",
      ]),
      makeDay(2, "Leh Local Sightseeing & Sham Valley", [
        "After breakfast, visit Hall of Fame and Spituk Gompa.",
        "Witness the confluence of Indus and Zanskar rivers at Sangam.",
        "Experience the gravity-defying Magnetic Hill.",
        "Visit Gurudwara Pathar Sahib.",
        "Explore Leh Palace and Shanti Stupa at sunset.",
        "Dinner and overnight stay at Leh hotel.",
      ]),
      makeDay(3, "Leh to Nubra Valley via Khardung La Pass", [
        "Drive to Nubra Valley passing Khardung La, one of the world's highest motorable passes.",
        "Enjoy panoramic views of snow-capped peaks.",
        "Visit Diskit Monastery and the Maitreya Buddha statue.",
        "Enjoy double-humped camel ride at Hunder Sand Dunes.",
        "Check in to luxury camp in Hunder.",
        "Dinner and overnight stay in Nubra Valley.",
      ]),
      makeDay(4, "Nubra Valley to Pangong Tso via Shyok River", [
        "Drive towards Pangong Lake via scenic Shyok Valley route.",
        "Witness stunning high-altitude river landscapes.",
        "Be mesmerized by the deep blue lake that changes shades throughout the day.",
        "Spend leisure time along the shores of Pangong Lake for photography.",
        "Overnight stay in luxury lakeside camps.",
        "Dinner under the starlit sky at Pangong.",
      ]),
      makeDay(5, "Pangong Tso Sunrise & Return to Leh via Chang La Pass", [
        "Witness an unforgettable sunrise over Pangong Lake.",
        "Drive back to Leh crossing the high Chang La Pass (17,590 ft).",
        "En route visit the historic Thiksey Monastery and Shey Palace.",
        "Evening free for shopping at Leh Main Market.",
        "Dinner and overnight stay at Leh hotel.",
      ]),
      makeDay(6, "Departure from Leh Airport with Unforgettable Memories", [
        "Early morning transfer to Leh Airport.",
        "Board your return flight with memories of the magical landscapes and monasteries of Leh Ladakh.",
      ]),
    ];

    const pages = planContentPages({
      activeDays: lehDays,
      activeHotels: [
        {
          hotelName: "Grand Dragon Leh",
          location: "Leh",
          checkIn: "2026-06-10",
          checkOut: "2026-06-16",
          roomCategory: "Deluxe Room",
          mealPlan: "MAP",
          nights: 6,
          rooms: 1,
        },
      ],
      activeTransports: [
        {
          vehicleType: "Innova Crysta",
          pickupTime: "10:00 AM",
          route: "All Transfers as per itinerary",
          inclusions: ["Fuel", "Driver Allowance", "Tolls"],
          vehiclesCount: 1,
        },
      ],
      activeActivities: [],
      effectiveInclusions: ["Breakfast & Dinner", "Airport Transfers"],
      effectiveExclusions: ["Personal Expenses"],
      hasPaymentDetails: true,
      clientNotes: "",
    });

    // Page 1 holds the hotel, transport, and fits Day 1
    expect(pages[0].hotels?.list.length).toBe(1);
    expect(pages[0].days?.list.map((d) => d.day)).toEqual([1]);

    // Page 2 must NEVER pack Day 6 onto Page 2 because that would overflow into the footer!
    // Page 2 cleanly holds Days 2, 3, 4, 5
    expect(pages[1].days?.list.map((d) => d.day)).toEqual([2, 3, 4, 5]);
    expect(pages[1].days?.list.includes(6)).toBe(false);

    // Day 6 is cleanly and safely placed on Page 3 with Inclusions
    expect(pages[2].days?.list.map((d) => d.day)).toEqual([6]);
    expect(pages[2].inclusionsExclusions).toBeDefined();
  });

  it("packs up to Day 5 cleanly on Page 2 without leaving empty space when multiple hotels fill Page 1", () => {
    const lehDays = [
      makeDay(1, "Arrival in Leh & Acclimatization", [
        "Welcome to Leh. Meet our representative at Leh Airport.",
        "Transfer to the hotel and check in.",
        "Complete rest recommended for high altitude acclimatization.",
        "Evening leisurely walk in Leh market.",
      ]),
      makeDay(2, "Leh Local Sightseeing & Sham Valley", [
        "After breakfast, visit Hall of Fame and Spituk Gompa.",
        "Witness the confluence of Indus and Zanskar rivers at Sangam.",
        "Experience the gravity-defying Magnetic Hill.",
        "Visit Gurudwara Pathar Sahib.",
      ]),
      makeDay(3, "Leh to Nubra Valley via Khardung La Pass", [
        "Drive to Nubra Valley passing Khardung La, one of the world's highest motorable passes.",
        "Enjoy panoramic views of snow-capped peaks.",
        "Visit Diskit Monastery and the Maitreya Buddha statue.",
        "Enjoy double-humped camel ride at Hunder Sand Dunes.",
      ]),
      makeDay(4, "Nubra Valley to Azure Pangong Lake via Shyok River", [
        "Drive towards Pangong Lake via scenic Shyok Valley route.",
        "Witness stunning high-altitude river landscapes.",
        "Be mesmerized by the deep blue lake that changes shades throughout the day.",
        "Overnight stay in luxury lakeside camps.",
      ]),
      makeDay(5, "Pangong Tso Sunrise & Return to Leh via Chang La Pass", [
        "Witness an unforgettable sunrise over Pangong Lake.",
        "Drive back to Leh crossing the high Chang La Pass (17,590 ft).",
        "En route visit the historic Thiksey Monastery and Shey Palace.",
      ]),
      makeDay(6, "Departure from Leh Airport with Unforgettable Memories", [
        "Early morning transfer to Leh Airport.",
        "Board your return flight with memories of the magical landscapes and monasteries of Leh Ladakh.",
      ]),
    ];

    const threeHotels = [
      {
        hotelName: "Grand Dragon Leh",
        location: "Leh",
        checkIn: "2026-06-10",
        checkOut: "2026-06-12",
        roomCategory: "Deluxe Room",
        mealPlan: "MAP",
        nights: 2,
        rooms: 1,
      },
      {
        hotelName: "Nubra Organic Retreat",
        location: "Hunder",
        checkIn: "2026-06-12",
        checkOut: "2026-06-14",
        roomCategory: "Luxury Tent",
        mealPlan: "MAP",
        nights: 2,
        rooms: 1,
      },
      {
        hotelName: "Pangong Deluxe Camp",
        location: "Spangmik",
        checkIn: "2026-06-14",
        checkOut: "2026-06-16",
        roomCategory: "Cottage",
        mealPlan: "MAP",
        nights: 2,
        rooms: 1,
      },
    ];

    const pages = planContentPages({
      activeDays: lehDays,
      activeHotels: threeHotels,
      activeTransports: [
        {
          vehicleType: "Innova Crysta",
          pickupTime: "10:00 AM",
          route: "All Transfers as per itinerary",
          inclusions: ["Fuel", "Driver Allowance", "Tolls"],
          vehiclesCount: 1,
        },
      ],
      activeActivities: [],
      effectiveInclusions: ["Breakfast & Dinner", "Airport Transfers"],
      effectiveExclusions: ["Personal Expenses"],
      hasPaymentDetails: true,
      clientNotes: "",
    });

    // Page 1 holds the hotels & transports
    expect(pages[0].hotels?.list.length).toBe(3);
    expect(pages[0].transports?.list.length).toBe(1);

    // Page 2 holds Days 1 through 5 seamlessly (Day 5 adjusts easily onto Page 2)
    expect(pages[1].days?.list.map((d) => d.day)).toEqual([1, 2, 3, 4, 5]);

    // Page 3 cleanly holds Day 6 along with Inclusions, Exclusions & Payment
    expect(pages[2].days?.list.map((d) => d.day)).toEqual([6]);
    expect(pages[2].inclusionsExclusions).toBeDefined();
    expect(pages[2].payment).toBeDefined();
  });

  it("starts day-wise itinerary on the same page following transport instead of dropping the rest of the page", () => {
    // 4 hotels fill Page 1, so transports are placed on Page 2
    const fourHotels = Array.from({ length: 4 }, (_, i) => ({
      hotelName: `Hotel ${i + 1}`,
      location: `Location ${i + 1}`,
      checkIn: "2026-05-10",
      checkOut: "2026-05-12",
      roomCategory: "Deluxe Room",
      mealPlan: "MAP",
      nights: 2,
      rooms: 1,
    }));

    const pages = planContentPages({
      activeDays: sampleData.days,
      activeHotels: fourHotels,
      activeTransports: [
        {
          vehicleType: "Maruti Ertiga",
          pickupTime: "10:00 AM",
          route: "katra to srinagar to sonmarg to gulmarg to pahalgam to jammu departure",
          inclusions: ["Driver Allowance", "Toll & State Taxes", "Fuel Charges", "Parking Fees"],
          vehiclesCount: 1,
        },
      ],
      activeActivities: [],
      effectiveInclusions: [],
      effectiveExclusions: [],
      hasPaymentDetails: false,
      clientNotes: "",
    });

    // Page 1 has hotels
    expect(pages[0].hotels).toBeDefined();

    // Page 2 has transports AND starts the Day Itinerary on the same page
    expect(pages[1].transports).toBeDefined();
    expect(pages[1].days).toBeDefined();
    expect(pages[1].days?.list.length).toBeGreaterThanOrEqual(1);
    expect(pages[1].days?.list[0].day).toBe(1);
  });

  it("renders transport from/to dates and custom included services in PDF", () => {
    const { container } = render(
      <ItineraryPdfDocument
        data={{
          ...sampleData,
          transports: [
            {
              date: "2026-05-10",
              toDate: "2026-05-16",
              vehicleType: "Innova Crysta",
              route: "Srinagar Airport -> Srinagar",
              pickupTime: "10:00 AM",
              dropoff: "Airport",
              notes: "AC Cab",
              vehiclesCount: 1,
              inclusions: ["Driver Allowance", "Tolls & State Taxes", "Border Permit"],
            },
          ],
        }}
      />
    );

    expect(container.textContent).toContain("From: 10 May 2026");
    expect(container.textContent).toContain("16 May 2026");
    expect(container.textContent).toContain("Pickup: 10:00 AM");
    expect(container.textContent).toContain("Included: Driver Allowance • Tolls & State Taxes • Border Permit");
  });

  it("numbers hotel nights cumulatively instead of using hotel index", () => {
    const { container } = render(
      <ItineraryPdfDocument
        data={{
          ...sampleData,
          hotels: [
            {
              hotelName: "Heritage Luxury Hotel",
              location: "Srinagar",
              checkIn: "2026-05-10",
              checkOut: "2026-05-12",
              roomCategory: "11 Double Sharing Room",
              mealPlan: "MAP",
              nights: 2,
              rooms: 1,
            },
            {
              hotelName: "Apple Tree Resort",
              location: "Gulmarg",
              checkIn: "2026-05-12",
              checkOut: "2026-05-13",
              roomCategory: "11 Double Sharing Room",
              mealPlan: "MAP",
              nights: 1,
              rooms: 1,
            },
          ],
        }}
      />
    );

    const heritageHeader = Array.from(container.querySelectorAll("div")).find(
      (el) => el.textContent?.includes("Stay at Srinagar") && el.className.includes("border-b border-slate-100")
    );
    const appleTreeHeader = Array.from(container.querySelectorAll("div")).find(
      (el) => el.textContent?.includes("Stay at Gulmarg") && el.className.includes("border-b border-slate-100")
    );

    expect(heritageHeader?.textContent).toContain("1st Night");
    expect(heritageHeader?.textContent).toContain("2nd Night");
    expect(appleTreeHeader?.textContent).toContain("3rd Night");
    expect(appleTreeHeader?.textContent).not.toContain("2nd Night");

    // Verify startNight offset carries over when hotels paginate across pages
    const manyHotels = Array.from({ length: 6 }, (_, i) => ({
      hotelName: `Hotel ${i + 1}`,
      location: `City ${i + 1}`,
      checkIn: "2026-05-10",
      checkOut: "2026-05-12",
      roomCategory: "Deluxe Room",
      mealPlan: "MAP",
      nights: 2,
      rooms: 1,
    }));
    const pages = planContentPages({
      activeDays: [],
      activeHotels: manyHotels,
      activeTransports: [],
      activeActivities: [],
      effectiveInclusions: [],
      effectiveExclusions: [],
      hasPaymentDetails: false,
      clientNotes: "",
    });
    expect(pages[0].hotels?.startNight).toBe(1);
    const placedOnPage1 = pages[0].hotels?.list.length || 0;
    expect(placedOnPage1).toBeLessThan(manyHotels.length);
    expect(pages[1].hotels?.startNight).toBe(1 + placedOnPage1 * 2);
  });

  it("applies selectedTheme / colorTheme palette colors dynamically to headings, badges, and footers", () => {
    // 1. Verify theme resolver for all palette items
    expect(resolvePdfTheme("teal").id).toBe("teal");
    expect(resolvePdfTheme("blue").id).toBe("blue");
    expect(resolvePdfTheme("indigo").id).toBe("indigo");
    expect(resolvePdfTheme("emerald").id).toBe("emerald");
    expect(resolvePdfTheme("rose").id).toBe("rose");
    expect(resolvePdfTheme("amber").id).toBe("amber");
    expect(resolvePdfTheme("slate").id).toBe("slate");

    // 2. Render with "rose" theme
    const { container: roseContainer } = render(
      <ItineraryPdfDocument
        data={{
          ...sampleData,
          colorTheme: "rose",
        }}
        user={{
          id: 1,
          email: "agent@example.com",
          company_name: "Holidays Bindas",
        }}
      />
    );

    // Section headings should have rose primary color (rgb(190, 18, 60) for #be123c)
    const headings = roseContainer.querySelectorAll("h3");
    expect(headings.length).toBeGreaterThan(0);
    const dayHeading = Array.from(headings).find((h) =>
      h.textContent?.includes("DETAILED DAY-WISE TOUR ITINERARY")
    );
    expect((dayHeading as HTMLElement)?.style.color).toBe("rgb(190, 18, 60)");

    // Day badge circles should have rose primary color
    const dayCircles = roseContainer.querySelectorAll(".rounded-full");
    const day1Badge = Array.from(dayCircles).find((el) => el.textContent === "1");
    expect((day1Badge as HTMLElement)?.style.backgroundColor).toBe("rgb(190, 18, 60)");

    // Footer bar should have rose footer color (rgb(136, 19, 55) for #881337)
    const footers = roseContainer.querySelectorAll(".h-7");
    expect(footers.length).toBeGreaterThan(0);
    expect((footers[0] as HTMLElement)?.style.backgroundColor).toBe("rgb(136, 19, 55)");

    // 3. Render with "blue" theme
    const { container: blueContainer } = render(
      <ItineraryPdfDocument
        data={{
          ...sampleData,
          selectedTheme: "blue",
        }}
        user={{
          id: 1,
          email: "agent@example.com",
          company_name: "Holidays Bindas",
        }}
      />
    );

    const blueHeadings = blueContainer.querySelectorAll("h3");
    const blueDayHeading = Array.from(blueHeadings).find((h) =>
      h.textContent?.includes("DETAILED DAY-WISE TOUR ITINERARY")
    );
    expect((blueDayHeading as HTMLElement)?.style.color).toBe("rgb(29, 78, 216)");

    const blueFooters = blueContainer.querySelectorAll(".h-7");
    expect((blueFooters[0] as HTMLElement)?.style.backgroundColor).toBe("rgb(30, 58, 138)");
  });

  it("renders dynamic company website, phone number, and facebook/instagram social links with icons in page footer", () => {
    const { container } = render(
      <ItineraryPdfDocument
        data={sampleData}
        user={{
          id: 1,
          email: "support@customtravels.com",
          company_name: "Custom Travels",
          company_website: "https://www.customtravels.com",
          company_phone: "+91 9876543210",
          company_instagram: "@custom_travels",
          company_facebook: "facebook.com/customtravelspage",
        }}
      />
    );

    const footers = container.querySelectorAll(".h-7");
    expect(footers.length).toBeGreaterThan(0);

    const firstFooter = footers[0] as HTMLElement;
    expect(firstFooter.textContent).toMatch(/custom travels/i);
    expect(firstFooter.textContent).toContain("customtravels.com");
    expect(firstFooter.textContent).toContain("Ph: +91 9876543210");
    expect(firstFooter.textContent).toContain("@custom_travels");
    expect(firstFooter.textContent).toContain("customtravelspage");

    // Verify social links have Instagram and Facebook SVG icons
    const footerSvgs = firstFooter.querySelectorAll("svg");
    expect(footerSvgs.length).toBe(2);

    // Verify links have correct href
    const instaLink = firstFooter.querySelector('a[href*="instagram.com"]') as HTMLAnchorElement;
    expect(instaLink).toBeTruthy();
    expect(instaLink.href).toContain("instagram.com/custom_travels");

    const fbLink = firstFooter.querySelector('a[href*="facebook.com"]') as HTMLAnchorElement;
    expect(fbLink).toBeTruthy();
    expect(fbLink.href).toContain("facebook.com/customtravelspage");
  });

  it("displays extra bed in room details and traveler specifications when children count is 1 or more", () => {
    const dataWithChild = {
      ...sampleData,
      adults: "2",
      children: "1",
      rooms: "1",
    };

    const { container } = render(
      <ItineraryPdfDocument
        data={dataWithChild}
        user={{
          id: 1,
          email: "agent@example.com",
          company_name: "Holidays Bindas",
        }}
      />
    );

    // Traveler spec check
    expect(container.textContent).toContain("1 Room · 1 Extra Bed");

    // Room details check in Confirmed Accommodation section
    expect(container.textContent).toContain("+1 Extra Bed");
  });

  it("uses available bottom space on Page 2 to fit Day 5 when Page 1 ends with transport", () => {
    const kashmirSixDays = [
      {
        ...makeDay(1, "Arrival in Srinagar - Local Sightseeing", [
          "Arrival at Srinagar Airport / Railway Station.",
          "Visit the famous Mughal Gardens, such as Nishat Bagh, Shalimar Bagh,",
          "Chashme Shahi and Pari Mahal.",
          "Enjoy the beautiful surroundings of Dal Lake.",
          "Return to the hotel for dinner and overnight stay in Srinagar.",
        ]),
        highlights: [],
      },
      {
        ...makeDay(2, "Srinagar - Excursion to Sonamarg", [
          "After breakfast, proceed for a full-day excursion to Sonamarg, also known as the Meadow of Gold.",
          "Enjoy the breathtaking views of snow-capped mountains, beautiful valleys and scenic landscapes.",
          "Explore the famous attractions of Sonamarg.",
          "In the evening, return to Srinagar.",
          "Dinner and overnight stay at the same Srinagar hotel.",
        ]),
        highlights: [],
      },
      {
        ...makeDay(3, "Srinagar - Gulmarg Transfer & Sightseeing", [
          "After breakfast, check out from the Srinagar hotel.",
          "Proceed towards Gulmarg, the famous Meadow of Flowers.",
          "On arrival, check in to the Gulmarg hotel.",
          "Enjoy local sightseeing, including Drung Waterfall and other nearby attractions.",
          "Dinner and overnight stay in Gulmarg.",
        ]),
        highlights: [],
      },
      {
        ...makeDay(4, "Gulmarg - Pahalgam", [
          "After breakfast, check out from the hotel.",
          "Enjoy the famous Gulmarg Gondola Cable Car Ride (Phase 1 / Phase 2, subject to booking and availability).",
          "Explore the beautiful surroundings of Gulmarg.",
          "Later, proceed towards Pahalgam, the Valley of Shepherds.",
          "On arrival, check in to the hotel.",
          "Dinner and overnight stay in Pahalgam.",
        ]),
        highlights: [],
      },
      {
        ...makeDay(5, "Pahalgam Local Sightseeing - Srinagar", [
          "After breakfast, explore Aru Valley, Betaab Valley and Chandanwari.",
          "Enjoy scenic river views and lush green pine forests in Pahalgam.",
          "Later drive back towards Srinagar and check in to the hotel or houseboat.",
          "Evening leisure walk along Boulevard Road near Dal Lake.",
          "Dinner and overnight stay in Srinagar.",
        ]),
        highlights: [],
      },
      {
        ...makeDay(6, "Srinagar Departure", [
          "After breakfast, check out from the hotel.",
          "Transfer to Srinagar Airport for your onward journey.",
        ]),
        highlights: [],
      },
    ];

    const threeHotels = [
      { ...sampleData.hotels[0], nights: 2 },
      { ...sampleData.hotels[1], hotelName: "Gulmarg Resort", location: "Gulmarg", nights: 1 },
      { ...sampleData.hotels[1], hotelName: "Pahalgam Pine", location: "Pahalgam", nights: 2 },
    ];

    const pages = planContentPages({
      activeDays: kashmirSixDays,
      activeHotels: threeHotels,
      activeTransports: [
        {
          vehicleType: "Maruti Ertiga",
          pickupTime: "10:00 AM",
          route: "All Transfers",
          inclusions: ["Driver Allowance", "Tolls & State Taxes", "Fuel Charges", "Parking Fees"],
          vehiclesCount: 1,
        },
      ],
      activeActivities: [],
      effectiveInclusions: sampleData.inclusions,
      effectiveExclusions: sampleData.exclusions,
      hasPaymentDetails: true,
      clientNotes: sampleData.clientNotes,
    });

    // Page 1 has hotels + transport
    expect(pages[0].hotels?.list.length).toBe(3);
    expect(pages[0].transports?.list.length).toBe(1);

    // Page 2 must fit Days 1 through 5 instead of leaving Day 5 space empty at the bottom
    expect(pages[1].days?.list.map((d) => d.day)).toEqual([1, 2, 3, 4, 5]);
    expect(pages[2].days?.list.map((d) => d.day)).toEqual([6]);
  });

  it("packs Day 6 onto Page 2 alongside Days 1-5 when days fit within Page 2 height instead of leaving empty space", () => {
    const compactSixDays = [
      {
        day: 1,
        destination: "Pahalgam",
        title: "Day 1: Arrival in Srinagar - Pahalgam",
        activities: "",
        description: [
          "Pick up from Srinagar Airport and proceed straight to Pahalgam.",
          "En route visit saffron fields and Awantipora ruins.",
          "Check in at hotel and overnight stay in Pahalgam.",
        ].join("\n"),
        images: [],
        highlights: [],
      },
      {
        day: 2,
        destination: "Srinagar",
        title: "Day 2: Pahalgam Sightseeing - Srinagar",
        activities: "",
        description: [
          "After breakfast explore Aru, Betaab and Chandanwari valleys.",
          "Later drive back to Srinagar and check in at hotel.",
          "Dinner and overnight stay in Srinagar.",
        ].join("\n"),
        images: [],
        highlights: [],
      },
      {
        day: 3,
        destination: "Gulmarg",
        title: "Day 3: Day Gulmarg Day Excursion",
        activities: "",
        description: [
          "After breakfast, depart for Gulmarg, known for beautiful mountain scenery. Enjoy free time to explore. Gulmarg",
          "Gondola tickets, pony rides and other activities are excluded and payable directly. Return to Srinagar in the evening. Overnight at Royal Arabia.",
        ].join("\n"),
        images: [],
        highlights: [],
      },
      {
        day: 4,
        destination: "Sonamarg",
        title: "Day 4: srinagar to Sonamarg Excursion",
        activities: "",
        description: [
          "Srinagar. Proceed for a day excursion to Sonamarg, famous for its mountain",
          "scenery and the Sindh River. Enjoy leisure time and photography. Return to Srinagar by evening and check in at Hotel Royal Arabia. Dinner and overnight stay in Srinagar.",
        ].join("\n"),
        images: [],
        highlights: [],
      },
      {
        day: 5,
        destination: "Srinagar",
        title: "Day 5: Day - Srinagar Local Sightseeing",
        activities: "",
        description: [
          "After breakfast, full-day sightseeing from the hotel. Enjoy Srinagar local sightseeing, including the famous Mughal Gardens (visitor tickets payable directly). For your onward journey with beautiful memories of Kashmir.",
        ].join("\n"),
        images: [],
        highlights: [],
      },
      {
        day: 6,
        destination: "Srinagar",
        title: "Day 6: Day Departure from Srinagar",
        activities: "",
        description: [
          "After breakfast, check out and transfer to Srinagar Airport for your onward journey with wonderful Kashmir memories.",
        ].join("\n"),
        images: [],
        highlights: [],
      },
    ];

    const threeHotels = [
      { ...sampleData.hotels[0], hotelName: "super resort", location: "pahalgam", nights: 1 },
      { ...sampleData.hotels[1], hotelName: "new majestic", location: "Srinagar", nights: 1 },
      { ...sampleData.hotels[1], hotelName: "Royal arbia", location: "Srinagar", nights: 1 },
    ];

    const pages = planContentPages({
      activeDays: compactSixDays,
      activeHotels: threeHotels,
      activeTransports: [
        {
          date: "2026-11-30",
          toDate: "2026-12-05",
          vehicleType: "Maruti Ertiga",
          pickupTime: "10:00 AM",
          route: "srinagar to pahalgam and srinagar to gulmarg and sonmarg",
          inclusions: [
            "Driver Allowance",
            "Tolls & State Taxes",
            "Fuel Charges",
            "Parking Fees",
            "All Sightseeing Transfers",
            "Airport / Station Transfers",
            "Grand welcome tea \\water",
            "shikara ride",
            "wi fi",
            "hb cross",
          ],
          vehiclesCount: 2,
        },
      ],
      activeActivities: [],
      effectiveInclusions: sampleData.inclusions,
      effectiveExclusions: sampleData.exclusions,
      hasPaymentDetails: true,
      clientNotes: sampleData.clientNotes,
    });

    // Page 1 packs 3 hotels + transport cleanly
    expect(pages[0].hotels?.list.length).toBe(3);
    expect(pages[0].transports?.list.length).toBe(1);

    // Page 2 packs ALL 6 days (including Day 6) without leaving empty space after Day 5
    expect(pages[1].days?.list.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(pages[1].days?.partTitle).toBe("DETAILED DAY-WISE TOUR ITINERARY");
  });

  it("packs Days 2-6 onto Page 2 when Page 1 fits Day 1 and Days 2-6 fit within Page 2 height", () => {
    const compactSixDays = Array.from({ length: 6 }, (_, idx) => ({
      day: idx + 1,
      destination: "Srinagar",
      title: `Day ${idx + 1}: Kashmir Tour`,
      activities: "",
      description: [
        "After breakfast proceed for local sightseeing.",
        "Enjoy scenic valley views and leisure time.",
        "Dinner and overnight stay at hotel.",
      ].join("\n"),
      images: [],
      highlights: [],
    }));

    const pages = planContentPages({
      activeDays: compactSixDays,
      activeHotels: sampleData.hotels,
      activeTransports: sampleData.transports,
      activeActivities: [],
      effectiveInclusions: sampleData.inclusions,
      effectiveExclusions: sampleData.exclusions,
      hasPaymentDetails: true,
      clientNotes: "",
    });

    expect(pages[0].days?.list.map((d) => d.day)).toEqual([1]);
    expect(pages[1].days?.list.map((d) => d.day)).toEqual([2, 3, 4, 5, 6]);
  });

  it("packs content up to the bottom border line and spills overflow sections cleanly to the next page", () => {
    const days = Array.from({ length: 4 }, (_, idx) =>
      makeDay(idx + 1, `Leh Tour Day ${idx + 1}`, [
        "Morning transfer and sightseeing.",
        "Evening leisure and dinner.",
      ])
    );

    const pages = packPagesFromMeasuredHeights({
      activeDays: days,
      activeHotels: sampleData.hotels,
      activeTransports: sampleData.transports,
      activeActivities: [],
      effectiveInclusions: ["Inc 1", "Inc 2", "Inc 3", "Inc 4", "Inc 5"],
      effectiveExclusions: ["Exc 1", "Exc 2", "Exc 3", "Exc 4", "Exc 5"],
      hasPaymentDetails: false,
      clientNotes: "Check-in 2 PM",
      metrics: {
        usablePage1Px: 760,
        usableSubsequentPx: 1039,
        sectionGapPx: 10,
        hotelsHeaderPx: 30,
        hotelCardHeightsPx: [145, 145], // 2 hotels = 30 + 145 + 6 + 145 = 326px
        hotelGapPx: 6,
        transportsHeaderPx: 50,
        transportRowHeightsPx: [40], // 90px
        activitiesHeaderPx: 50,
        activityRowHeightsPx: [],
        daysHeaderPx: 30,
        dayItemHeightsPx: [140, 140, 140, 140], // Day 1 + Day 2 fit in remaining 324px (30+140+8+140 = 318px <= 324px)! Day 3 spills!
        dayGapPx: 8,
        incExcChromePx: 64,
        incItemHeightsPx: [20, 20, 20, 20, 20],
        excItemHeightsPx: [20, 20, 20, 20, 20],
        incExcItemGapPx: 4,
        policiesHeightPx: 60,
        paymentHeightPx: 520,
      },
    });

    // Page 1 packs 2 hotels + transport + Day 1 + Day 2 right down to the bottom border line
    expect(pages[0].hotels?.list.length).toBe(2);
    expect(pages[0].transports?.list.length).toBe(1);
    expect(pages[0].days?.list.map((d) => d.day)).toEqual([1, 2]);
    expect(pages[0].days?.partTitle).toBe("DETAILED DAY-WISE TOUR ITINERARY (PART 1)");

    // Page 2 picks up Day 3 & 4 + Inclusions/Exclusions + Policies without wasting Page 1 space
    expect(pages[1].days?.list.map((d) => d.day)).toEqual([3, 4]);
    expect(pages[1].days?.partTitle).toBe("DETAILED DAY-WISE TOUR ITINERARY (PART 2)");
    expect(pages[1].inclusionsExclusions?.inclusions).toHaveLength(5);
    expect(pages[1].policies).toBeDefined();
  });

  it("renders bottom border line above footer disclaimer on every page", () => {
    const { container } = render(<ItineraryPdfDocument data={sampleData} />);
    const pages = container.querySelectorAll("[data-pdf-page]");
    const borderLines = container.querySelectorAll(".bottom-\\[51px\\].border-t");
    expect(borderLines.length).toBe(pages.length);
  });
});
