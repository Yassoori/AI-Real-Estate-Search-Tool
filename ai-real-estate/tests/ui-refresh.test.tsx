import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import PropertyExplorer from "../app/components/property-explorer";
import AIChatbot from "../app/components/ai-chatbot";
import PropertyDetailPage from "../app/components/property-detail-page";
import HomeLoading from "../app/loading";
import PropertyLoading from "../app/properties/[id]/loading";
import { properties } from "../lib/property-data";
import type { Property } from "../lib/property-types";

const longDescription =
  "Positioned on a prized elevated site in the heart of Auckland, this residence combines timeless architecture with effortless indoor-outdoor flow.\n\n" +
  "The main living pavilion opens directly onto landscaped gardens and a heated pool, while the bespoke kitchen features natural stone benchtops and scullery.\n\n" +
  "Upstairs accommodates four generous bedrooms including a master retreat with harbour outlooks, complemented by double internal-access garaging and off-street parking.";

const home: Property = {
  ...properties[0],
  id: "test-home",
  address: "12 Garden Street",
  image: "/first.jpg",
  photoGallery: ["/first.jpg", "/second.jpg", "/third.jpg", "/fourth.jpg"],
  summary: longDescription,
  teaser: "Elevated family sanctuary",
  capitalValue: 2_350_000,
  landValue: 1_550_000,
  improvementValue: 800_000,
  valuationDate: "2024-05-01",
  rateableValueChange: "+14% since 2021 CV",
  estimateLow: 2_250_000,
  estimateMedian: 2_480_000,
  estimateHigh: 2_720_000,
  estimateConfidence: "High",
  unitaryPlanZone: "Residential - Single House Zone",
  titleNumber: "NA12B/345",
  contour: "Level",
  construction: "Weatherboard / Iron",
  pastSales: [
    {
      date: "2021-11-15",
      price: 2_120_000,
      source: "OneRoof",
      saleType: "Unconditional Sale",
    },
  ],
  valuationHistory: [
    {
      source: "OneRoof AVM Estimate",
      date: "2026-10-01",
      value: 2_480_000,
      capitalValue: 2_480_000,
      lowEstimate: 2_250_000,
      medianEstimate: 2_480_000,
      highEstimate: 2_720_000,
    },
    {
      source: "Council RV",
      date: "2024-05-01",
      value: 2_350_000,
      capitalValue: 2_350_000,
      landValue: 1_550_000,
      improvementValue: 800_000,
    },
  ],
  propertyHistory: [
    {
      date: "2024-05-01",
      type: "cv",
      label: "Rateable Value Updated",
      value: "$2,350,000",
      detail: "+14% since 2021 CV",
    },
    {
      date: "2021-11-15",
      type: "sale",
      label: "Property Sold",
      value: "$2,120,000",
      detail: "Unconditional Sale",
    },
  ],
  floodHazards: [],
  schoolDataSynced: true,
  nearbySchools: [
    {
      schoolId: 1,
      name: "Garden School",
      orgType: "Primary",
      distanceKm: 1,
      latitude: -36.85,
      longitude: 174.76,
      hasEnrolmentZone: false,
      hasZoneGeometry: false,
    },
  ],
};
const other: Property = {
  ...home,
  id: "other-home",
  address: "14 Garden Street",
  price: home.price + 100_000,
};

it("mounts the comparison overlay outside the transformed page wrapper", async () => {
  const user = userEvent.setup();
  render(
    <div className="page-transition-wrapper">
      <PropertyExplorer properties={[home]} comparableSales={[]} />
    </div>,
  );
  await user.click(
    screen.getByRole("checkbox", { name: "Compare 12 Garden Street" }),
  );
  expect(
    screen.getByRole("region", { name: "Your comparison" }).parentElement,
  ).toBe(document.body);
});

it("groups bedrooms, bathrooms and areas as double-ended sliders and drops architecture, school and commute controls", async () => {
  const user = userEvent.setup();
  render(
    <PropertyExplorer
      properties={[
        { ...home, bathrooms: 2, bedrooms: 4 },
        { ...other, bathrooms: 1, bedrooms: 2 },
      ]}
      comparableSales={[]}
    />,
  );

  // Free-text location, no dropdown and no "Max price" field.
  await user.click(screen.getByRole("button", { name: /more filters/i }));
  expect(screen.getByLabelText("Suburb or location filter")).toBeInTheDocument();
  expect(screen.queryByRole("combobox", { name: /Location/ })).toBeNull();
  expect(screen.queryByLabelText("Max price")).toBeNull();

  // Price range and rent range sit together in the Price group.
  expect(screen.getByRole("slider", { name: "Minimum Price range" })).toBeVisible();
  expect(screen.getByRole("slider", { name: "Minimum Rent range" })).toBeVisible();

  // Counts and areas are grouped as double-ended sliders.
  for (const label of [
    "Bedrooms",
    "Bathrooms",
    "Parking spaces",
    "Land area",
    "Floor area",
  ]) {
    expect(screen.getByRole("slider", { name: `Minimum ${label}` })).toBeVisible();
    expect(screen.getByRole("slider", { name: `Maximum ${label}` })).toBeVisible();
  }
  expect(screen.getByRole("slider", { name: "Minimum Year built" })).toBeVisible();

  // Removed entirely: architecture styles, capital value, school dropdown and
  // commute controls.
  expect(screen.queryByRole("checkbox", { name: "Character" })).toBeNull();
  expect(screen.queryByText(/Capital value/i)).toBeNull();
  expect(screen.queryByLabelText("Search by school")).toBeNull();
  expect(screen.queryByRole("checkbox", { name: /Near a school/ })).toBeNull();
  expect(screen.queryByRole("checkbox", { name: /Inside mapped school zone/ })).toBeNull();
  expect(screen.queryByLabelText(/Max commute time/)).toBeNull();
  expect(screen.queryByLabelText(/Transport Mode/i)).toBeNull();
  expect(screen.getByText("Title")).toBeVisible();
  expect(screen.getByRole("combobox", { name: "Flood risk" })).toBeVisible();

  // The bedrooms slider is the only bedroom control and filters the grid.
  const minBeds = screen.getByRole("slider", { name: "Minimum Bedrooms" });
  minBeds.focus();
  await user.keyboard("{Home}");
  for (let i = 0; i < 3; i += 1) await user.keyboard("{ArrowRight}");
  expect(minBeds).toHaveAttribute("aria-valuenow", "3");
  expect(
    screen.getByRole("link", { name: /12 Garden Street/ }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: /14 Garden Street/ }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Remove bedrooms filter" }));
  expect(
    screen.getByRole("link", { name: /14 Garden Street/ }),
  ).toBeInTheDocument();
});

it("does not apply a partial interpretation when Jev asks for clarification", async () => {
  const user = userEvent.setup();
  render(
    <PropertyExplorer
      properties={[home, { ...other, propertyType: "Apartment" }]}
      comparableSales={[]}
      aiSearch={async () => ({
        status: "needs-clarification",
        source: "jev",
        filters: { propertyTypes: ["Apartment"] },
        message: "Please clarify the bathroom range.",
      })}
    />,
  );
  await user.type(
    screen.getByRole("textbox", { name: "Describe your ideal property" }),
    "a home with conflicting bathroom limits",
  );
  await user.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("Please clarify the bathroom range.");
  expect(
    screen.getByRole("link", { name: /12 Garden Street/ }),
  ).toBeInTheDocument();
});

it("lets a manual bedroom slider replace an AI bedroom range", async () => {
  const user = userEvent.setup();
  render(
    <PropertyExplorer
      properties={[
        { ...home, bedrooms: 4 },
        { ...other, bedrooms: 2 },
      ]}
      comparableSales={[]}
      aiSearch={async () => ({
        status: "ready",
        source: "jev",
        filters: { numericCriteria: { bedrooms: { min: 3 } } },
        message: "At least three bedrooms.",
      })}
    />,
  );
  await user.type(
    screen.getByRole("textbox", { name: "Describe your ideal property" }),
    "at least three bedrooms",
  );
  await user.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("At least three bedrooms.");
  expect(
    screen.queryByRole("link", { name: /14 Garden Street/ }),
  ).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /more filters/i }));
  const minBeds = screen.getByRole("slider", { name: "Minimum Bedrooms" });
  expect(minBeds).toHaveAttribute("aria-valuenow", "3");
  minBeds.focus();
  await user.keyboard("{Home}");
  for (let i = 0; i < 2; i += 1) await user.keyboard("{ArrowRight}");
  expect(minBeds).toHaveAttribute("aria-valuenow", "2");
  expect(
    screen.getByRole("link", { name: /14 Garden Street/ }),
  ).toBeInTheDocument();
});

it("uses one second-photo image and a full-card property link with independent save and compare", async () => {
  localStorage.clear();
  const user = userEvent.setup();
  render(<PropertyExplorer properties={[home]} comparableSales={[]} />);
  const card = screen.getByRole("article");
  expect(within(card).getAllByRole("img")).toHaveLength(1);
  expect(
    decodeURIComponent(within(card).getByRole("img").getAttribute("src")!),
  ).toContain("/second.jpg");
  expect(
    within(card).getByRole("link", { name: /12 Garden Street/ }),
  ).toHaveAttribute("href", "/properties/test-home");
  await user.click(
    within(card).getByRole("button", { name: "Save 12 Garden Street" }),
  );
  expect(localStorage.getItem("haven_saved_property_ids")).toContain(
    "test-home",
  );
  await user.click(
    within(card).getByRole("checkbox", { name: "Compare 12 Garden Street" }),
  );
  expect(
    screen.getByRole("region", { name: "Your comparison" }),
  ).toHaveTextContent("12 Garden Street");
});

it("expands extra filters above results and preserves them when collapsed", async () => {
  const user = userEvent.setup();
  render(<PropertyExplorer properties={[home]} comparableSales={[]} />);
  const more = screen.getByRole("button", { name: /more filters/i });
  expect(more).toHaveAttribute("aria-expanded", "false");
  await user.click(more);
  await user.selectOptions(
    screen.getByLabelText("Flood risk"),
    "exclude_low",
  );
  await user.click(more);
  expect(
    screen.getByRole("link", { name: /12 Garden Street/ }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", {
      name: "Remove flood risk filter",
    }),
  ).toBeInTheDocument();
});

it("offers sign in from the navigation in a keyboard dismissible modal", async () => {
  const user = userEvent.setup();
  render(<PropertyExplorer properties={[home]} comparableSales={[]} />);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  const modal = screen.getByRole("dialog", { name: /your account/i });
  expect(within(modal).getByLabelText("Email")).toBeInTheDocument();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("highlights the largest numeric values in the matrix and keeps comparison removable", async () => {
  const user = userEvent.setup();
  render(
    <PropertyExplorer
      properties={[
        { ...home, bedrooms: 2, floorArea: 90 },
        { ...other, bedrooms: 4, floorArea: 180 },
      ]}
      comparableSales={[]}
    />,
  );
  await user.click(
    screen.getByRole("checkbox", { name: "Compare 12 Garden Street" }),
  );
  await user.click(
    screen.getByRole("checkbox", { name: "Compare 14 Garden Street" }),
  );
  await user.click(screen.getByRole("button", { name: "Compare 2 homes" }));
  const dialog = screen.getByRole("dialog", { name: "Property comparison" });
  expect(within(dialog).getByRole("table")).toHaveTextContent(
    "12 Garden Street",
  );
  expect(within(dialog).queryByText("Walkability")).not.toBeInTheDocument();
  const table = within(dialog).getByRole("table");
  for (const label of ["Price", "Bedrooms", "Floor area"]) {
    const row = within(table)
      .getAllByRole("row")
      .find((row) => within(row).queryByRole("rowheader", { name: label }));
    const cells = within(row!).getAllByRole("cell");
    expect(cells[0]).not.toHaveAttribute("data-highlight");
    expect(cells[1]).toHaveAttribute("data-highlight");
  }
  expect(
    within(dialog).queryByRole("checkbox", { name: "Highlight differences" }),
  ).not.toBeInTheDocument();
  await user.click(
    within(dialog).getByRole("button", { name: "Remove 14 Garden Street" }),
  );
  expect(
    within(dialog).queryByRole("link", { name: "14 Garden Street" }),
  ).not.toBeInTheDocument();
});

it("renders collapsible property description, unified 2-mode map, and market history without comparable sales or fake sunlight", async () => {
  const user = userEvent.setup();
  render(<PropertyDetailPage property={home} />);

  // Collapsible description with Read more / Show less
  expect(
    screen.getByText(/Positioned on a prized elevated site/i),
  ).toBeInTheDocument();
  const readMoreBtn = screen.getByRole("button", { name: /Read more/i });
  await user.click(readMoreBtn);
  expect(
    screen.getByRole("button", { name: /Show less/i }),
  ).toBeInTheDocument();

  // No fake sunlight or comparable sales
  expect(screen.queryByText(/Orientation & Sunlight/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/Comparable sales/i)).not.toBeInTheDocument();

  // Unified map modes: Schools is active by default and lists Garden School
  expect(screen.getByRole("tab", { name: /Schools/i })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(screen.getAllByText("Garden School").length).toBeGreaterThanOrEqual(1);

  // Market history & valuations is visible directly without accordion clicks;
  // the calculator now lives in the bottom sheet instead of the page body.
  expect(
    screen.getByRole("heading", { name: /Market history & valuations/i }),
  ).toBeInTheDocument();
  expect(screen.getAllByText("$2,480,000").length).toBeGreaterThanOrEqual(1);
  expect(screen.getAllByText("$2,120,000").length).toBeGreaterThanOrEqual(1);
  expect(screen.queryByLabelText("Property price ($)")).toBeNull();
});

it("compares low/mid/high estimates across sources, shows the Council CV split with rates, and merges history into one list", () => {
  const property: Property = {
    ...home,
    valuationEstimates: [
      { source: "Homes.co.nz", low: 2_300_000, medium: 2_450_000, high: 2_600_000 },
      { source: "Trade Me", low: 2_400_000, medium: 2_500_000, high: 2_650_000 },
      { source: "OneRoof", low: 2_250_000, medium: 2_480_000, high: 2_720_000 },
      { source: "RealEstate.co.nz", low: 2_350_000, medium: 2_470_000, high: 2_620_000 },
    ],
    rates: { amount: 3_950, period: "year" },
  };
  render(<PropertyDetailPage property={property} />);

  const table = document.querySelector(".valuation-table");
  expect(table).not.toBeNull();
  const tableText = table?.textContent ?? "";
  for (const source of ["Homes.co.nz", "Trade Me", "OneRoof", "RealEstate.co.nz"]) {
    expect(tableText).toContain(source);
  }
  // Each source keeps its own low / mid / high rather than being averaged.
  expect(tableText).toContain("$2,300,000");
  expect(tableText).toContain("$2,450,000");
  expect(tableText).toContain("$2,650,000");

  // Council CV is attributed to Auckland Council with a land/improvement split.
  expect(screen.getAllByText(/Auckland Council capital value/i).length).toBeGreaterThanOrEqual(1);
  expect(screen.getAllByText("$1,550,000").length).toBeGreaterThanOrEqual(1);
  expect(screen.getAllByText("$800,000").length).toBeGreaterThanOrEqual(1);

  // Rates and the Council lookup are on the page.
  expect(screen.getByText(/Auckland Council rates/i)).toBeInTheDocument();
  expect(screen.getAllByText("$3,950 / year").length).toBe(1);
  expect(
    screen.getByRole("link", { name: /Check this address on Auckland Council/i }),
  ).toHaveAttribute(
    "href",
    "https://www.aucklandcouncil.govt.nz/en/property-rates-valuations/find-property-rates-valuation.html",
  );

  // The trajectory graph is gone and there is a single merged timeline.
  expect(screen.queryByText(/Estimated value trajectory/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/Valuations & Past Sales/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/Property history timeline/i)).not.toBeInTheDocument();
  const timeline = document.querySelectorAll(".property-timeline-item");
  expect(timeline.length).toBeGreaterThanOrEqual(4);
  // Estimates are lower-weight: rendered in italics.
  const estimates = document.querySelectorAll(".property-timeline-item.is-estimate");
  expect(estimates.length).toBeGreaterThanOrEqual(1);
  expect(estimates[0].querySelector("strong")?.textContent).toBe(
    "Estimated value",
  );
});

it("downloads an iCalendar file when a calendar button is clicked next to an open home time", async () => {
  const user = userEvent.setup();
  const createObjectURL = vi.fn((_blob: Blob | MediaSource) => "blob:haven-open-home");
  const revokeObjectURL = vi.fn();
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: createObjectURL,
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: revokeObjectURL,
  });
  const clicked: HTMLAnchorElement[] = [];
  const clickSpy = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this);
    });

  const property: Property = {
    ...home,
    openHomes: [
      {
        date: "2026-10-24",
        startTime: "12:00",
        endTime: "12:30",
        label: "Sat, 24 Oct, 12:00pm - 12:30pm",
      },
      {
        date: "2026-10-25",
        startTime: "12:00",
        endTime: "12:30",
        label: "Sun, 25 Oct, 12:00pm - 12:30pm",
      },
    ],
  };
  render(<PropertyDetailPage property={property} />);

  const buttons = screen.getAllByRole("button", {
    name: /Add open home .* to calendar/i,
  });
  expect(buttons).toHaveLength(2);

  await user.click(buttons[0]);

  expect(createObjectURL).toHaveBeenCalledTimes(1);
  expect(clicked).toHaveLength(1);
  expect(clicked[0].download).toBe("open-home-12-garden-street.ics");

  const ics = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(createObjectURL.mock.calls[0][0] as Blob);
  });
  expect(ics).toContain("BEGIN:VCALENDAR");
  expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  expect(ics).toContain("DTSTART;TZID=Pacific/Auckland:20261024T120000");
  expect(ics).toContain("SUMMARY:Open home: 12 Garden Street");
  // The clicked button swaps to a confirmation tick.
  expect(buttons[0].querySelector(".lucide-check")).not.toBeNull();
  expect(buttons[1].querySelector(".lucide-calendar-plus")).not.toBeNull();

  // Export is per click target only: no bulk "add all" control exists.
  expect(
    screen.queryByRole("button", { name: /add all/i }),
  ).not.toBeInTheDocument();

  clickSpy.mockRestore();
});

it("renders immediate static headings on loading screens and uses skeletons only for loading content", () => {
  const { unmount } = render(<HomeLoading />);
  expect(screen.queryByText("Auckland, New Zealand")).not.toBeInTheDocument();
  expect(
    screen.getByRole("heading", {
      name: /Find your kind of home\./i,
    }),
  ).toBeInTheDocument();
  unmount();

  render(<PropertyLoading />);
  expect(screen.getByRole("link", { name: /All homes/i })).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: /The neighbourhood/i }),
  ).toBeInTheDocument();
});

it("opens the second photo, advances with buttons and keys, and restores focus on close", async () => {
  const user = userEvent.setup();
  render(<PropertyDetailPage property={home} />);
  const opener = screen.getByRole("button", { name: "Open photo 1" });
  await user.click(opener);
  const dialog = screen.getByRole("dialog", {
    name: /photos of 12 garden street/i,
  });
  const current = () =>
    decodeURIComponent(within(dialog).getByRole("img").getAttribute("src")!);
  expect(current()).toContain("/second.jpg");
  await user.click(within(dialog).getByRole("button", { name: "Next photo" }));
  expect(current()).not.toContain("/second.jpg");
  await user.keyboard("{ArrowLeft}");
  expect(current()).toContain("/second.jpg");
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(opener).toHaveFocus();
});

it("keeps property selection usable while the chat panel is open", async () => {
  const user = userEvent.setup();
  render(
    <>
      <PropertyExplorer properties={[home]} comparableSales={[]} />
      <AIChatbot />
    </>,
  );
  await user.click(screen.getByRole("button", { name: "Open AI chat" }));
  await user.click(
    screen.getByRole("checkbox", { name: "Compare 12 Garden Street" }),
  );
  expect(
    screen.getByRole("region", { name: "Your comparison" }),
  ).toHaveTextContent("12 Garden Street");
  expect(
    screen.getByRole("dialog", { name: "Haven AI Assistant" }),
  ).toBeInTheDocument();
});

it("renders navigation in the bottom bar with icons, opens the calculator sheet, and uses icons for property card stats", async () => {
  const user = userEvent.setup();
  render(<PropertyExplorer properties={[home]} comparableSales={[]} />);

  const nav = screen.getByRole("navigation", { name: "Main navigation" });
  expect(within(nav).getByRole("link", { name: /Discover/i })).toHaveAttribute(
    "href",
    "/",
  );
  const calcLink = within(nav).getByRole("link", { name: /Calculator/i });
  expect(calcLink).toHaveAttribute("href", "#calculator");
  expect(within(nav).getByRole("link", { name: /Workspace/i })).toHaveAttribute(
    "href",
    "/profile",
  );
  expect(nav.querySelectorAll("svg").length).toBe(3);

  // Saved homes button wraps text in .saved-homes-label so mobile CSS shows only the heart icon
  const savedBtn = screen.getByRole("link", { name: /Saved Homes/i });
  expect(savedBtn).toHaveAttribute("href", "/profile#saved-homes");
  expect(savedBtn.querySelector(".saved-homes-label")).not.toBeNull();

  // "Make the numbers work" and its subtext are removed, and clicking Calculator scrolls #calculator into view
  expect(screen.queryByText(/Make the numbers work/i)).not.toBeInTheDocument();
  expect(
    screen.queryByText(
      /Explore estimated repayments and compare two fixed-rate loan options/i,
    ),
  ).not.toBeInTheDocument();

  // The calculator lives in a bottom sheet, not an inline section.
  expect(document.getElementById("calculator")).toBeNull();

  const card = screen.getByRole("article");
  const specs = card.querySelector(".property-specs");
  expect(specs).not.toBeNull();
  expect(specs?.textContent).not.toMatch(/beds|baths/i);
  expect(
    specs?.querySelectorAll(".property-spec-item").length,
  ).toBeGreaterThanOrEqual(3);
  expect(specs?.querySelectorAll("svg").length).toBeGreaterThanOrEqual(3);

  // Clicking the nav item opens the calculator sheet.
  await user.click(calcLink);
  await waitFor(() => {
    expect(document.querySelector(".mortgage-sheet")).not.toBeNull();
  });
});

it("does not auto-focus the AI chatbot text input when opened on mobile", async () => {
  const user = userEvent.setup();
  render(<AIChatbot />);
  await user.click(screen.getByRole("button", { name: "Open AI chat" }));
  const input = screen.getByRole("textbox", { name: /ask a question/i });
  expect(input).not.toHaveFocus();
});

it("no longer offers a commute mode or destination planner on the property map", () => {
  render(<PropertyDetailPage property={home} />);
  expect(screen.getByRole("tab", { name: /Schools/i })).toBeInTheDocument();
  expect(
    screen.getByRole("tab", { name: /Flood assessment/i }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("tab", { name: /Commute/i }),
  ).not.toBeInTheDocument();
  expect(screen.queryByText(/live commute routes/i)).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Add destination" }),
  ).not.toBeInTheDocument();
});

it("reflects combined AI filters in the editable controls without showing a range as an exact count", async () => {
  const user = userEvent.setup();
  render(
    <PropertyExplorer
      properties={[home, other]}
      comparableSales={[]}
      aiSearch={async () => ({
        status: "ready",
        source: "jev",
        message: "Combined filters applied.",
        filters: {
          propertyTypes: ["House", "Townhouse"],
          numericCriteria: {
            bedrooms: { min: 3, max: 3 },
            bathrooms: { min: 2 },
            parkingSpaces: { min: 4 },
            landArea: { min: 600 },
          },
          yearBuiltFrom: 2000,
          maxPrice: 1_200_000,
        },
      })}
    />,
  );
  await user.type(
    screen.getByRole("textbox", { name: "Describe your ideal property" }),
    "three bedrooms and parking for four",
  );
  await user.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("Combined filters applied.");
  expect(screen.getByRole("button", { name: "House" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(screen.getByRole("button", { name: "Townhouse" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  // The editable controls mirror the AI filters.
  await user.click(screen.getByRole("button", { name: "More filters" }));
  expect(
    screen.getByRole("slider", { name: "Minimum Bedrooms" }),
  ).toHaveAttribute("aria-valuenow", "3");
  expect(
    screen.getByRole("slider", { name: "Maximum Bedrooms" }),
  ).toHaveAttribute("aria-valuenow", "3");
  expect(
    screen.getByRole("slider", { name: "Minimum Bathrooms" }),
  ).toHaveAttribute("aria-valuenow", "2");
  expect(
    screen.getByRole("slider", { name: "Minimum Parking spaces" }),
  ).toHaveAttribute("aria-valuenow", "4");
  expect(
    screen.getByRole("slider", { name: "Minimum Land area" }),
  ).toHaveAttribute("aria-valuenow", "600");
  expect(
    screen.getByRole("slider", { name: "Minimum Year built" }),
  ).toHaveAttribute("aria-valuenow", "2000");
  await user.click(
    screen.getByRole("button", { name: "Clear property search" }),
  );
  expect(
    screen.getByRole("textbox", { name: "Describe your ideal property" }),
  ).toHaveValue("");
  expect(
    screen.getByRole("slider", { name: "Minimum Parking spaces" }),
  ).toHaveAttribute("aria-valuenow", "0");
});

it("switches the mobile search action from loading to clear and prevents a cleared search from restoring old filters", async () => {
  const user = userEvent.setup();
  let finish!: (value: {
    status: "ready";
    source: "jev";
    message: string;
    filters: { location: string };
  }) => void;
  render(
    <PropertyExplorer
      properties={[home]}
      comparableSales={[]}
      aiSearch={() =>
        new Promise((resolve) => {
          finish = resolve;
        })
      }
    />,
  );
  const input = screen.getByRole("textbox", {
    name: "Describe your ideal property",
  });
  expect(
    screen.getByRole("button", { name: "Search properties" }),
  ).toBeInTheDocument();
  await user.type(input, "Ponsonby");
  await user.click(screen.getByRole("button", { name: "Search" }));
  expect(
    screen.getByRole("button", { name: "Searching properties" }),
  ).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Clear search query" }));
  await act(async () =>
    finish({
      status: "ready",
      source: "jev",
      message: "Old search applied",
      filters: { location: "Ponsonby" },
    }),
  );
  await screen.findByRole("button", { name: "Search properties" });
  expect(input).toHaveValue("");
  expect(
    screen.queryByRole("button", { name: "Remove Ponsonby" }),
  ).not.toBeInTheDocument();
  expect(screen.queryByText("Old search applied")).not.toBeInTheDocument();
});
