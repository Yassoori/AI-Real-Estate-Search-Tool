export type PropertyType =
  "Villa" | "Townhouse" | "Apartment" | "House" | "Lifestyle block" | "Section";

export type FloodRisk = "Low" | "Moderate" | "High";
export type FloodHazardType =
  | "flood_plains"
  | "flood_prone_areas"
  | "overland_flow_paths"
  | "coastal_inundation";

export type PropertyFloodHazard = {
  type: FloodHazardType;
  sourceFeatureId: string;
  sourceUrl: string;
};

export type PropertySourceField =
  "address" | "price" | "bedrooms" | "bathrooms" | "landArea";

export type PropertySource = {
  id: string;
  title: string;
  publisher: string;
  reference: string;
  material: string;
  url: string;
  fields: PropertySourceField[];
};

export type ListingAgent = {
  name: string;
  source: "OneRoof";
  contactUrl: string;
  phone?: string;
  email?: string;
};

export type OpenHome = {
  date: string;
  startTime: string;
  endTime: string;
  label: string;
};

export type SchoolZone = {
  schoolId?: number;
  schoolName?: string;
  schoolType?: string;
  zoneName?: string;
  zoneType?: string;
  name?: string;
  type?: string;
  distanceKm?: number;
  isInZone?: boolean;
};

export type NearbySchool = {
  schoolId: number;
  latitude?: number;
  longitude?: number;
  name: string;
  orgType: string;
  distanceKm: number;
  hasEnrolmentZone: boolean;
  hasZoneGeometry: boolean;
};

export type SchoolOption = {
  schoolId: number;
  name: string;
  orgType: string;
  hasEnrolmentZone: boolean;
  hasZoneGeometry?: boolean;
  hasCoordinates?: boolean;
};

export type PropertyNotification = {
  id: string;
  propertyId: string;
  propertyAddress: string;
  type: "price_drop" | "status_update" | "open_home";
  title: string;
  message: string;
  date: string;
  read: boolean;
};

export type PastSale = {
  date: string;
  price: number;
  source: string;
  saleType?: string;
};

export type ValuationRecord = {
  date: string;
  value: number;
  source: string;
  kind?: "avm" | "rv";
  capitalValue?: number;
  landValue?: number;
  improvementValue?: number;
  lowEstimate?: number;
  medianEstimate?: number;
  highEstimate?: number;
  changePercent?: number;
};

export type ValuationEstimate = {
  source: string;
  url?: string;
  low?: number;
  medium: number;
  high?: number;
};

export type CouncilRates = {
  amount: number;
  period: "year" | "quarter";
  periodLabel?: string;
  url?: string;
};

export type AvmHistoryPoint = {
  date: string;
  value: number;
  suburbMedian?: number;
};

export type PropertyHistoryEvent = {
  type: "list" | "cv" | "sale" | "build" | string;
  date: string;
  label: string;
  value?: string | number;
  detail?: string;
};

export type Property = {
  id: string;
  address: string;
  suburb: string;
  city: string;
  region: string;
  price: number;
  saleMethod?: string;
  bedrooms: number;
  bathrooms: number;
  landArea: number;
  floorArea: number;
  yearBuilt: number;
  propertyType: PropertyType;
  floodRisk?: FloodRisk;
  floodHazards?: PropertyFloodHazard[];
  openHomes?: OpenHome[];
  latitude: number;
  longitude: number;
  image: string;
  imageAlt: string;
  imageSourceUrl?: string;
  listingAgent?: ListingAgent;
  photoGallery?: string[];
  parkingSpaces?: number;
  capitalValue?: number;
  landValue?: number;
  improvementValue?: number;
  valuationDate?: string;
  rateableValueChange?: number | string;
  estimateLow?: number;
  estimateMedian?: number;
  estimateHigh?: number;
  estimateConfidence?: string;
  valuationEstimates?: ValuationEstimate[];
  rates?: CouncilRates;
  estimatedWeeklyRent?: number;
  ownershipType?: string;
  titleNumber?: string;
  legalDescription?: string;
  estateDescription?: string;
  unitaryPlanZone?: string;
  contour?: string;
  construction?: string;
  condition?: string;
  council?: string;
  soldDate?: string;
  teaser?: string;
  summary?: string;
  sources?: PropertySource[];
  schoolZones?: SchoolZone[];
  nearbySchools?: NearbySchool[];
  schoolDataSynced?: boolean;
  pastSales?: PastSale[];
  valuationHistory?: ValuationRecord[];
  avmHistory?: AvmHistoryPoint[];
  propertyHistory?: PropertyHistoryEvent[];
  notifications?: PropertyNotification[];
};

export type ComparableSale = {
  property: Pick<
    Property,
    "id" | "address" | "bedrooms" | "floorArea" | "price" | "soldDate"
  >;
  distanceKm: number;
};

export type ComparableSalesResult = {
  comps: ComparableSale[];
  averagePrice: number;
};

/** Flood risk filter levels offered in the UI. */
export type FloodRiskLevel = "none" | "exclude_low" | "exclude_high";

export type PropertyFilters = {
  propertyTypes?: PropertyType[];
  floodHazardTypes?: FloodHazardType[];
  noMappedFloodHazard?: boolean;
  /** "exclude_low" drops every hazard layer; "exclude_high" drops the severe layers only. */
  floodRisk?: FloodRiskLevel;
  hasOpenHome?: boolean;
  yearBuiltFrom?: number;
  yearBuiltTo?: number;
  inZoneOnly?: boolean;
  hasNearbySchool?: boolean;
  nearbySchoolType?: string;
  schoolId?: number;
  schoolSearchMode?: "zone" | "nearby";
  /** Free-text locations; a property matches when it matches ANY of them. */
  locations?: string[];
  /** Single free-text location, kept for saved/legacy filters. */
  location?: string;
  /** Free-text school names; a property matches when it matches ANY of them. */
  schoolNames?: string[];
  maxPrice?: number;
  minPrice?: number;
  bedrooms?: number;
  numericCriteria?: Partial<Record<NumericSearchField, NumericCriterion>>;
  ownershipTypes?: string[];
  schoolZoneName?: string;
};

export type NumericSearchField =
  | "bedrooms"
  | "bathrooms"
  | "parkingSpaces"
  | "landArea"
  | "floorArea"
  | "estimatedWeeklyRent"
  | "capitalValue";

export type NumericCriterion = {
  min?: number;
  max?: number;
  minExclusive?: boolean;
  maxExclusive?: boolean;
};
