import { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  FileText,
  Trash2,
  Hotel,
  Car,
  Plane,
  Download,
  CheckCircle2,
  XCircle,
  Save,
  User as UserIcon,
  Eye,
  X,
  Menu,
  Loader2,
  ChevronDown,
  ChevronUp,
  MapPin,
  Calendar,
  Compass,
  Share2,
  Mail,
  MessageCircle,
  ShieldCheck,
  Edit2,
  Upload,
  Check,
  Sparkles,
  Settings,
  Camera,
  Layers,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Plus,
  Bus,
  Train,
  Ship,
  Anchor,
  FileCheck,
  Ticket,
  UserCheck,
  ArrowRight,
  Bed,
} from "lucide-react";
import {
  DetailedItineraryDay,
  ItineraryFlight,
  ItineraryHotel,
  ItineraryTransport,
  ItinerarySightseeing,
  ItineraryTrain,
  ItineraryService,
  SavedQuotation,
  QuotationLeadStatus,
  Product,
} from "@/lib/types";
import {
  saveQuotation,
  SaveQuotationInput,
  getRecentQuotations,
  QUOTATIONS_UPDATED_EVENT,
} from "@/lib/quotationStorage";
import { toast } from "sonner";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { api } from "@/lib/api";
import { normalizeProduct } from "@/lib/packageParser";
import { useAuth } from "@/hooks/useAuth";
import { ItineraryPdfDocument, ItineraryPdfData } from "./ItineraryPdfDocument";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DestinationItem,
  DestinationDayTemplate,
  getStoredDestinations,
  fetchDestinationsFromDb,
  addDayToDestination,
  saveDestination,
} from "@/lib/destinationStorage";
import { DestinationManager } from "./DestinationManager";
import {
  HotelItem,
  getStoredHotels,
  fetchHotelsFromDb,
} from "@/lib/hotelStorage";
import { HotelManager } from "./HotelManager";

const COLOR_THEMES = [
  { id: "teal", name: "Teal Modern", color: "#0f766e", ring: "ring-teal-500", bg: "bg-teal-600" },
  { id: "blue", name: "Royal Blue", color: "#1d4ed8", ring: "ring-blue-500", bg: "bg-blue-600" },
  { id: "indigo", name: "Deep Indigo", color: "#4338ca", ring: "ring-indigo-500", bg: "bg-indigo-600" },
  { id: "emerald", name: "Emerald Pine", color: "#047857", ring: "ring-emerald-500", bg: "bg-emerald-600" },
  { id: "rose", name: "Ruby Rose", color: "#be123c", ring: "ring-rose-500", bg: "bg-rose-600" },
  { id: "amber", name: "Sunset Gold", color: "#b45309", ring: "ring-amber-500", bg: "bg-amber-600" },
  { id: "slate", name: "Corporate Slate", color: "#334155", ring: "ring-slate-500", bg: "bg-slate-700" },
];

const DEFAULT_TRANSPORT_INCLUSIONS = [
  "Driver Allowance",
  "Tolls & State Taxes",
  "Fuel Charges",
  "Parking Fees",
];

const PRESET_TRANSPORT_INCLUSIONS = [
  ...DEFAULT_TRANSPORT_INCLUSIONS,
  "State & Border Permits",
  "Night Driving Charges",
  "Airport / Station Transfers",
  "All Sightseeing Transfers",
  "24x7 Travel Assistance",
];

export const POPULAR_CAB_NAMES = [
  "Sedan (Dzire / Etios)",
  "Innova Crysta",
  "Maruti Ertiga",
  "Toyota Innova",
  "Tempo Traveller (12 / 17 Seater)",
  "Force Urbania",
  "SUV (Scorpio / Bolero)",
];

const HOTEL_MEAL_PLAN_OPTIONS = [
  "CP (Breakfast Included)",
  "MAP (Breakfast & Dinner)",
  "AP (All Meals Included)",
  "EP (Room Only)",
  "MAPAI (Breakfast + Dinner + Taxes)",
  "CPAI (Breakfast + Taxes)",
];

const HOTEL_MEAL_PLAN_QUICK_PICKS = [
  { label: "CP", full: "CP (Breakfast Included)", code: "CP" },
  { label: "MAP", full: "MAP (Breakfast & Dinner)", code: "MAP" },
  { label: "AP", full: "AP (All Meals Included)", code: "AP" },
  { label: "EP", full: "EP (Room Only)", code: "EP" },
  { label: "MAPAI", full: "MAPAI (Breakfast + Dinner + Taxes)", code: "MAPAI" },
];

const createQuotationRef = () => {
  const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `QT-${todayStr}-${Math.floor(100 + Math.random() * 900)}`;
};

const formatDisplayDate = (timestamp = Date.now()) =>
  new Date(timestamp).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

export interface ItineraryPrefillData {
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  clientAddress?: string;
}

export interface ItineraryMakerProps {
  trigger?: React.ReactNode;
  className?: string;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  initialQuotation?: SavedQuotation | null;
  initialPrefill?: ItineraryPrefillData | null;
}

export function ItineraryMaker({
  trigger,
  className,
  isOpen: controlledIsOpen,
  onOpenChange,
  initialQuotation,
  initialPrefill,
}: ItineraryMakerProps = {}) {
  const { user } = useAuth();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledIsOpen !== undefined;
  const isOpen = isControlled ? controlledIsOpen : internalOpen;
  const setIsOpen = (val: boolean) => {
    if (!isControlled) setInternalOpen(val);
    onOpenChange?.(val);
  };
  const [showPreview, setShowPreview] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Metadata
  const [quotationId, setQuotationId] = useState<string | null>(null);
  const [quotationRef, setQuotationRef] = useState(createQuotationRef);
  const [quotationDate, setQuotationDate] = useState(() => formatDisplayDate());
  const [validUntilDate, setValidUntilDate] = useState(() =>
    formatDisplayDate(Date.now() + 30 * 24 * 60 * 60 * 1000)
  );

  // Rate Display Mode Switch: "subtotal" (only show subtotal) vs "full" (full customized rate: hotel, transport, flight, airfare)
  const [rateDisplayMode, setRateDisplayMode] = useState<"subtotal" | "full">("subtotal");

  // Amount Mode Switch: "calculated" (auto-calculated from services + taxes) vs "manual" (direct custom amount)
  const [amountMode, setAmountMode] = useState<"calculated" | "manual">("calculated");
  const [manualAmount, setManualAmount] = useState<string>("");

  // Section collapse states
  const [sectionsOpen, setSectionsOpen] = useState({
    customer: true,
    package: true,
    itinerary: true,
    hotels: true,
    transport: true,
    sightseeing: false,
    flights: false,
    trains: false,
    services: false,
    policies: false,
    settings: true,
  });

  const toggleSection = (sec: keyof typeof sectionsOpen) => {
    setSectionsOpen((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  // 1. Customer Details (Blank clean start)
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [quotationStatus, setQuotationStatus] = useState<QuotationLeadStatus>("In Progress");
  const [adults, setAdults] = useState("2");
  const [children, setChildren] = useState("0");
  const [infants, setInfants] = useState("0");
  const [roomsCount, setRoomsCount] = useState("1");
  const [mealPlan, setMealPlan] = useState("MAP (Breakfast & Dinner)");
  const [isEditingPax, setIsEditingPax] = useState(false);

  // 2. Package Overview (Blank clean start)
  const [packageType, setPackageType] = useState<"Customized" | "Recent Package" | string>("Customized");
  const [selectedRecentPackageId, setSelectedRecentPackageId] = useState<string>("");
  const [catalogPackages, setCatalogPackages] = useState<Product[]>([]);
  const [storedQuotationsList, setStoredQuotationsList] = useState<SavedQuotation[]>(() => getRecentQuotations(10));
  const [tripTitle, setTripTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [theme, setTheme] = useState("");
  const [heroImage, setHeroImage] = useState("");

  // 3. Itinerary Days (Blank clean start)
  const [days, setDays] = useState<DetailedItineraryDay[]>([]);
  const [editingDayIndex, setEditingDayIndex] = useState<number | null>(null);
  const [newDayNumber, setNewDayNumber] = useState(1);
  const [newDayDestination, setNewDayDestination] = useState("");
  const [newDayTitle, setNewDayTitle] = useState("");
  const [newDayDescription, setNewDayDescription] = useState("");
  const [newDayImageUrl, setNewDayImageUrl] = useState("");
  const [newDayHighlights, setNewDayHighlights] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const dayFormRef = useRef<HTMLDivElement>(null);

  // Pre-fed Destination Itineraries Library
  const [destLibrary, setDestLibrary] = useState<DestinationItem[]>([]);
  const [selectedDestId, setSelectedDestId] = useState<string>("");
  const [selectedDayTemplateId, setSelectedDayTemplateId] = useState<string>("");
  const [saveToLibrary, setSaveToLibrary] = useState<boolean>(false);
  const [targetDestNameForSave, setTargetDestNameForSave] = useState<string>("");

  useEffect(() => {
    const load = () => {
      const items = getStoredDestinations();
      setDestLibrary(items);
    };
    load();
    fetchDestinationsFromDb().catch(() => {});
    window.addEventListener("destination_library_updated", load);
    return () => window.removeEventListener("destination_library_updated", load);
  }, []);

  const selectedDest = useMemo(() => {
    return destLibrary.find((d) => d.id === selectedDestId) || null;
  }, [destLibrary, selectedDestId]);

  const allKnownCities = useMemo(() => {
    const set = new Set<string>();
    destLibrary.forEach((d) => {
      if (d.name) set.add(d.name.split(" ")[0]);
      d.days.forEach((day) => {
        if (day.destinationCity) set.add(day.destinationCity);
      });
    });
    return Array.from(set);
  }, [destLibrary]);

  // Sync recent quotations (Last 10) and catalog packages (Manage Packages) for Recent Package dropdown
  useEffect(() => {
    const handleUpdate = () => {
      setStoredQuotationsList(getRecentQuotations(10));
    };
    if (isOpen) {
      handleUpdate();
    }
    window.addEventListener(QUOTATIONS_UPDATED_EVENT, handleUpdate);
    return () => window.removeEventListener(QUOTATIONS_UPDATED_EVENT, handleUpdate);
  }, [isOpen]);

  useEffect(() => {
    const endpoint = user?.id ? `/api/products/index.php?user_id=${user.id}` : "/api/products/index.php";
    api?.get?.<{ products: Product[] }>(endpoint)
      ?.then((res) => {
        if (res && Array.isArray(res.products)) {
          setCatalogPackages(res.products.map(normalizeProduct));
        }
      })
      ?.catch(() => {});
  }, [user?.id, isOpen]);

  const recentPackages = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      sourceTag: "Last 10 Quotation" | "Manage Packages";
      daysCount?: number;
      type: "quotation" | "catalog";
      raw: SavedQuotation | Product;
    }> = [];

    for (const q of storedQuotationsList) {
      if (q.tripTitle?.trim()) {
        list.push({
          id: `q_${q.id || q.quotationRef}`,
          title: q.tripTitle,
          sourceTag: "Last 10 Quotation",
          daysCount: q.days?.length,
          type: "quotation",
          raw: q,
        });
      }
      if (list.length >= 10) break;
    }

    for (const p of catalogPackages) {
      const title = p.title || p.name;
      if (title?.trim()) {
        list.push({
          id: `p_${p.id}`,
          title,
          sourceTag: "Manage Packages",
          daysCount: p.itinerary?.length,
          type: "catalog",
          raw: p,
        });
      }
    }

    return list;
  }, [storedQuotationsList, catalogPackages]);

  // 4. Hotels (Pre-saved library + Blank clean start)
  const [savedHotels, setSavedHotels] = useState<HotelItem[]>([]);
  const [selectedSavedHotelId, setSelectedSavedHotelId] = useState<string>("");
  const [hotels, setHotels] = useState<ItineraryHotel[]>([]);
  const [editingHotelIndex, setEditingHotelIndex] = useState<number | null>(null);
  const [isUploadingHotelImage, setIsUploadingHotelImage] = useState(false);
  const [hotelForm, setHotelForm] = useState<ItineraryHotel>({
    hotelName: "",
    location: "",
    checkIn: "",
    checkOut: "",
    roomCategory: "Deluxe Room",
    mealPlan: "CP (Breakfast Included)",
    starRating: "3 Star",
    nights: 1,
    rooms: 1,
    extraBed: 0,
    extraBedRate: 0,
    ratePerNight: 0,
    price: 0,
    amenities: "",
    imageUrl: "",
  });

  useEffect(() => {
    const loadHotels = () => {
      const items = getStoredHotels();
      setSavedHotels(items);
    };
    loadHotels();
    fetchHotelsFromDb().catch(() => {});
    window.addEventListener("hotel_library_updated", loadHotels);
    return () => window.removeEventListener("hotel_library_updated", loadHotels);
  }, []);

  const matchedHotelRooms = useMemo(() => {
    if (!hotelForm.hotelName || selectedSavedHotelId === "manual") return [];
    const found = savedHotels.find(
      (h) =>
        h.id === selectedSavedHotelId ||
        h.name.toLowerCase().trim() === hotelForm.hotelName.toLowerCase().trim()
    );
    return found?.rooms || [];
  }, [hotelForm.hotelName, selectedSavedHotelId, savedHotels]);

  // 5. Transports (Blank clean start)
  const [transports, setTransports] = useState<ItineraryTransport[]>([]);
  const [editingTransportIndex, setEditingTransportIndex] = useState<number | null>(null);
  const [transportForm, setTransportForm] = useState<ItineraryTransport>({
    date: "",
    toDate: "",
    vehicleType: "",
    route: "",
    pickupTime: "10:00 AM",
    dropoff: "",
    notes: "",
    vehiclesCount: 1,
    price: 0,
    inclusions: [...DEFAULT_TRANSPORT_INCLUSIONS],
  });
  const [isCabDropdownOpen, setIsCabDropdownOpen] = useState(false);
  const cabDropdownRef = useRef<HTMLDivElement>(null);
  const [transportInclusionsOpen, setTransportInclusionsOpen] = useState(false);
  const [newTransportInclusionInput, setNewTransportInclusionInput] = useState("");
  const [customTransportInclusions, setCustomTransportInclusions] = useState<string[]>([]);
  const transportInclusionsDropdownRef = useRef<HTMLDivElement>(null);

  const availableTransportInclusions = useMemo(() => {
    const merged: string[] = [];
    const seen = new Set<string>();
    for (const item of [
      ...PRESET_TRANSPORT_INCLUSIONS,
      ...customTransportInclusions,
      ...(transportForm.inclusions || []),
    ]) {
      const trimmed = item.trim();
      const key = trimmed.toLowerCase();
      if (trimmed && !seen.has(key)) {
        seen.add(key);
        merged.push(trimmed);
      }
    }
    return merged;
  }, [customTransportInclusions, transportForm.inclusions]);

  useEffect(() => {
    if (!transportInclusionsOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        transportInclusionsDropdownRef.current &&
        !transportInclusionsDropdownRef.current.contains(event.target as Node)
      ) {
        setTransportInclusionsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setTransportInclusionsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [transportInclusionsOpen]);

  // Close Cab Dropdown on outside click or Escape
  useEffect(() => {
    if (!isCabDropdownOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        cabDropdownRef.current &&
        !cabDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCabDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsCabDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCabDropdownOpen]);

  // 6. Sightseeing / Activities (Blank clean start)
  const [sightseeings, setSightseeings] = useState<ItinerarySightseeing[]>([]);
  const [newSightseeing, setNewSightseeing] = useState<ItinerarySightseeing>({
    title: "",
    city: "",
    pax: 2,
    price: 0,
    notes: "",
  });

  // 7. Flights (Blank clean start)
  const [flights, setFlights] = useState<ItineraryFlight[]>([]);
  const [newFlight, setNewFlight] = useState<ItineraryFlight>({
    airline: "",
    flightNo: "",
    date: "",
    departure: "",
    arrival: "",
    pnr: "",
    baggage: "15 kg Check-in",
    price: 0,
  });

  // 8. Trains
  const [trains, setTrains] = useState<ItineraryTrain[]>([]);
  const [newTrain, setNewTrain] = useState<ItineraryTrain>({
    trainName: "",
    trainNo: "",
    route: "",
    date: "",
    travelClass: "2A",
    price: 0,
  });

  // 9. Custom Bookings & Services (Bus, Train, Ferry, Visa, Custom Entities)
  const [otherServices, setOtherServices] = useState<ItineraryService[]>([]);
  const [editingCustomIndex, setEditingCustomIndex] = useState<number | null>(null);
  const [customEntityForm, setCustomEntityForm] = useState<ItineraryService>({
    category: "Bus",
    title: "",
    details: "",
    quantity: "1",
    date: "",
    price: 0,
    notes: "",
  });

  // 10. Inclusions & Exclusions (Blank clean start - user can add custom items)
  const [inclusions, setInclusions] = useState<string[]>([]);
  const [exclusions, setExclusions] = useState<string[]>([]);
  const [newInclusionInput, setNewInclusionInput] = useState("");
  const [newExclusionInput, setNewExclusionInput] = useState("");
  const [clientNotes, setClientNotes] = useState("");

  const handleAddInclusion = () => {
    const val = newInclusionInput.trim();
    if (val) {
      if (!inclusions.includes(val)) {
        setInclusions((prev) => [...prev, val]);
      }
      setNewInclusionInput("");
    }
  };

  const handleAddExclusion = () => {
    const val = newExclusionInput.trim();
    if (val) {
      if (!exclusions.includes(val)) {
        setExclusions((prev) => [...prev, val]);
      }
      setNewExclusionInput("");
    }
  };

  // 11. Quotation Settings & Policies (WITHOUT AGENT PRICE)
  const [selectedTheme, setSelectedTheme] = useState<string>("teal");
  const [includeCoverPage, setIncludeCoverPage] = useState<boolean>(false);
  const [gstRate, setGstRate] = useState<number>(5); // 5% GST
  const [tcsRate, setTcsRate] = useState<number>(0); // 0%
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  // States for save & generate
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingProgress, setGeneratingProgress] = useState("");
  const [previewZoom, setPreviewZoom] = useState<number>(85);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const pdfRef = useRef<HTMLDivElement>(null);
  const wasDarkRef = useRef(false);

  const resetForm = () => {
    setQuotationId(null);
    setQuotationRef(createQuotationRef());
    setQuotationDate(formatDisplayDate());
    setValidUntilDate(formatDisplayDate(Date.now() + 30 * 24 * 60 * 60 * 1000));
    setRateDisplayMode("subtotal");
    setAmountMode("calculated");
    setManualAmount("");
    setClientName("");
    setClientEmail("");
    setClientPhone("");
    setClientAddress("");
    setQuotationStatus("In Progress");
    setAdults("2");
    setChildren("0");
    setInfants("0");
    setRoomsCount("1");
    setMealPlan("MAP (Breakfast & Dinner)");
    setIsEditingPax(false);
    setPackageType("Customized");
    setSelectedRecentPackageId("");
    setTripTitle("");
    setDestination("");
    setStartDate("");
    setEndDate("");
    setTheme("");
    setHeroImage("");
    setDays([]);
    setEditingDayIndex(null);
    setNewDayNumber(1);
    setNewDayDestination("");
    setNewDayTitle("");
    setNewDayDescription("");
    setNewDayImageUrl("");
    setNewDayHighlights("");
    setHotels([]);
    setEditingHotelIndex(null);
    setSelectedSavedHotelId("");
    setTransports([]);
    setEditingTransportIndex(null);
    setSightseeings([]);
    setFlights([]);
    setTrains([]);
    setOtherServices([]);
    setEditingCustomIndex(null);
    setInclusions([]);
    setExclusions([]);
    setClientNotes("");
    setSelectedTheme("teal");
    setIncludeCoverPage(false);
    setGstRate(5);
    setTcsRate(0);
    setDiscountAmount(0);
    setIsSaved(false);
    setShowPreview(false);
    setShowShareModal(false);
    setMobileMenuOpen(false);
  };

  const loadQuotation = (q: SavedQuotation, options?: { preserveClient?: boolean }) => {
    const preserveClient = Boolean(options?.preserveClient);

    if (!preserveClient) {
      setQuotationId(q.id);
      setQuotationRef(q.quotationRef || createQuotationRef());
      setQuotationDate(q.quotationDate || formatDisplayDate());
      setValidUntilDate(q.validUntilDate || formatDisplayDate(Date.now() + 30 * 24 * 60 * 60 * 1000));
    }
    setRateDisplayMode(q.rateDisplayMode || "subtotal");
    setAmountMode(q.amountMode === "manual" ? "manual" : "calculated");
    setManualAmount(
      q.manualAmount !== undefined
        ? q.manualAmount
        : q.amountMode === "manual"
          ? String(q.finalQuotationTotal || "")
          : ""
    );
    if (!preserveClient) {
      setClientName(q.clientName || "");
      setClientEmail(q.clientEmail || "");
      setClientPhone(q.clientPhone || "");
      setClientAddress(q.clientAddress || "");
      const loadedStatus = (q.status as QuotationLeadStatus) || "In Progress";
      setQuotationStatus(loadedStatus === "Cancel" ? "Canceled" : loadedStatus);
    }
    setAdults(q.adults || "2");
    setChildren(q.children || "0");
    setInfants(q.infants || "0");
    setRoomsCount(q.roomsCount || "1");
    setMealPlan(q.mealPlan || "MAP (Breakfast & Dinner)");
    setIsEditingPax(false);
    setPackageType(q.packageType || "Customized");
    setTripTitle(q.tripTitle || "");
    setDestination(q.destination || "");
    setStartDate(q.startDate || "");
    setEndDate(q.endDate || "");
    setTheme(q.theme || "");
    setHeroImage(q.heroImage || "");
    const loadedDays = Array.isArray(q.days) ? q.days : [];
    setDays(loadedDays);
    setEditingDayIndex(null);
    setNewDayNumber(loadedDays.length + 1);
    setNewDayDestination("");
    setNewDayTitle("");
    setNewDayDescription("");
    setNewDayImageUrl("");
    setNewDayHighlights("");
    setHotels(Array.isArray(q.hotels) ? q.hotels : []);
    setEditingHotelIndex(null);
    setSelectedSavedHotelId("");
    setTransports(Array.isArray(q.transports) ? q.transports : []);
    setEditingTransportIndex(null);
    setSightseeings(Array.isArray(q.sightseeings) ? q.sightseeings : []);
    setFlights(Array.isArray(q.flights) ? q.flights : []);
    setTrains(Array.isArray(q.trains) ? q.trains : []);
    setOtherServices(Array.isArray(q.otherServices) ? q.otherServices : []);
    setEditingCustomIndex(null);
    setInclusions(Array.isArray(q.inclusions) ? q.inclusions : []);
    setExclusions(Array.isArray(q.exclusions) ? q.exclusions : []);
    setClientNotes(q.clientNotes || "");
    setSelectedTheme(q.selectedTheme || "teal");
    setIncludeCoverPage(Boolean(q.includeCoverPage));
    setGstRate(typeof q.gstRate === "number" ? q.gstRate : 5);
    setTcsRate(typeof q.tcsRate === "number" ? q.tcsRate : 0);
    setDiscountAmount(typeof q.discountAmount === "number" ? q.discountAmount : 0);
    setIsSaved(!preserveClient);
    setShowPreview(false);
    setShowShareModal(false);
    setMobileMenuOpen(false);
  };

  const handleClearPackageForm = () => {
    resetForm();
    setPackageType("Recent Package");
    setSelectedRecentPackageId("");
    toast.info("Form cleared");
  };

  const handleSelectRecentPackage = (id: string) => {
    setSelectedRecentPackageId(id);
    if (!id) {
      handleClearPackageForm();
      return;
    }

    const item = recentPackages.find((pkg) => pkg.id === id);
    if (!item) return;

    if (item.type === "quotation") {
      const q = item.raw as SavedQuotation;
      // Load as a reusable package template only — never overwrite/auto-fill client info or quotation ID
      loadQuotation(q, { preserveClient: true });
      setPackageType("Recent Package");
      setSelectedRecentPackageId(id);
      toast.success(`Loaded "${q.tripTitle || "Recent Package"}" package details`);
    } else {
      const p = item.raw as Product;
      setTripTitle(p.title || p.name);
      if (p.itinerary && p.itinerary.length > 0) {
        const loadedDays: DetailedItineraryDay[] = p.itinerary.map((d, i) => ({
          day: i + 1,
          destination: (d as any).destination || "",
          title: d.title || `Day ${i + 1}`,
          activities: d.description || d.title || "",
          description: d.description || "",
          images: d.imageUrl ? [d.imageUrl] : [],
          highlights: d.highlights,
        }));
        setDays(loadedDays);
        setNewDayNumber(loadedDays.length + 1);
      }
      if (p.inclusions && p.inclusions.length > 0) {
        setInclusions(p.inclusions);
      }
      if (p.exclusions && p.exclusions.length > 0) {
        setExclusions(p.exclusions);
      }
      if (p.price) {
        setAmountMode("manual");
        setManualAmount(String(p.price));
      }
      toast.success(`Loaded "${p.title || p.name}" from catalog`);
    }
  };

  useEffect(() => {
    if (isOpen && initialQuotation) {
      loadQuotation(initialQuotation);
    } else if (isOpen && initialPrefill) {
      resetForm();
      if (initialPrefill.clientName) setClientName(initialPrefill.clientName);
      if (initialPrefill.clientEmail) setClientEmail(initialPrefill.clientEmail);
      if (initialPrefill.clientPhone) setClientPhone(initialPrefill.clientPhone);
      if (initialPrefill.clientAddress) setClientAddress(initialPrefill.clientAddress);
      setSectionsOpen((prev) => ({ ...prev, customer: true }));
    }
  }, [isOpen, initialQuotation, initialPrefill]);

  // Auto-fit preview zoom based on device screen width
  useEffect(() => {
    if (showPreview) {
      if (typeof window !== "undefined") {
        if (window.innerWidth < 640) {
          setPreviewZoom(Math.max(35, Math.floor(((window.innerWidth - 32) / 794) * 100)));
        } else if (window.innerWidth < 1024) {
          setPreviewZoom(75);
        } else {
          setPreviewZoom(85);
        }
      }
    }
  }, [showPreview]);

  useEffect(() => {
    document.body.style.overflow = isOpen || showPreview ? "hidden" : "unset";

    // "Create Itinerary" is strictly displayed in pure light mode
    if (isOpen || showPreview) {
      if (document.documentElement.classList.contains("dark")) {
        wasDarkRef.current = true;
        document.documentElement.classList.remove("dark");
      }
    } else {
      if (wasDarkRef.current) {
        document.documentElement.classList.add("dark");
        wasDarkRef.current = false;
      }
    }

    return () => {
      document.body.style.overflow = "unset";
      if (wasDarkRef.current) {
        document.documentElement.classList.add("dark");
        wasDarkRef.current = false;
      }
    };
  }, [isOpen, showPreview]);

  // Duration
  const duration = useMemo(() => {
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
      return `${nights} Nights / ${nights + 1} Days`;
    }
    return days.length ? `${days.length} Days` : "Dates not set";
  }, [startDate, endDate, days.length]);

  const dateRange = useMemo(() => {
    if (startDate && endDate) {
      const fmt = (d: string) =>
        new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      return `${fmt(startDate)} – ${fmt(endDate)}`;
    }
    return "Dates to be confirmed";
  }, [startDate, endDate]);

  // Calculations (WITHOUT AGENT PRICE - Direct transparent calculation from services + tax)
  const hotelsTotal = useMemo(() => hotels.reduce((sum, h) => sum + (Number(h.price) || 0), 0), [hotels]);
  const transportsTotal = useMemo(() => transports.reduce((sum, t) => sum + (Number(t.price) || 0), 0), [transports]);
  const sightseeingsTotal = useMemo(() => sightseeings.reduce((sum, s) => sum + (Number(s.price) || 0), 0), [sightseeings]);
  const flightsTotal = useMemo(() => flights.reduce((sum, f) => sum + (Number(f.price) || 0), 0), [flights]);
  const trainsTotal = useMemo(() => trains.reduce((sum, t) => sum + (Number(t.price) || 0), 0), [trains]);
  const otherTotal = useMemo(() => otherServices.reduce((sum, o) => sum + (Number(o.price) || 0), 0), [otherServices]);

  const subTotal = useMemo(
    () => hotelsTotal + transportsTotal + sightseeingsTotal + flightsTotal + trainsTotal + otherTotal,
    [hotelsTotal, transportsTotal, sightseeingsTotal, flightsTotal, trainsTotal, otherTotal]
  );

  const gstAmount = useMemo(() => Math.round((subTotal * gstRate) / 100), [subTotal, gstRate]);
  const tcsAmount = useMemo(() => Math.round((subTotal * tcsRate) / 100), [subTotal, tcsRate]);

  // Auto-calculated total from services + taxes - discount
  const calculatedQuotationTotal = useMemo(() => {
    const tot = subTotal + gstAmount + tcsAmount - (Number(discountAmount) || 0);
    return Math.max(0, tot);
  }, [subTotal, gstAmount, tcsAmount, discountAmount]);

  // Final Quotation Total (either auto-calculated or manually edited)
  const finalQuotationTotal = useMemo(() => {
    if (amountMode === "manual") {
      const parsed = Number(manualAmount);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    }
    return calculatedQuotationTotal;
  }, [amountMode, manualAmount, calculatedQuotationTotal]);

  const handleToggleAmountMode = (useEditMode: boolean) => {
    if (useEditMode) {
      if (manualAmount === "" && calculatedQuotationTotal > 0) {
        setManualAmount(String(calculatedQuotationTotal));
      }
      setAmountMode("manual");
    } else {
      setAmountMode("calculated");
    }
  };

  // Breakdown metrics for top summary bar matching screenshot
  const numAdults = Math.max(1, parseInt(adults) || 1);
  const numChildren = parseInt(children) || 0;
  const adultProportion = numAdults / (numAdults + numChildren * 0.7 || 1);
  const adultMetric = useMemo(() => {
    if (finalQuotationTotal === 0) return 0;
    const share = Math.round(finalQuotationTotal * adultProportion);
    return share;
  }, [finalQuotationTotal, adultProportion]);

  const childMetric = useMemo(() => {
    if (finalQuotationTotal === 0 || numChildren === 0) return 0;
    return finalQuotationTotal - adultMetric;
  }, [finalQuotationTotal, adultMetric, numChildren]);

  // Day handlers
  const handleSelectDayTemplate = (dayId: string) => {
    setSelectedDayTemplateId(dayId);
    if (!dayId || !selectedDest) return;

    const dayTemplate = selectedDest.days.find((d) => d.id === dayId);
    if (dayTemplate) {
      setNewDayDestination(dayTemplate.destinationCity || selectedDest.name.split(" ")[0]);
      setNewDayTitle(dayTemplate.title);
      setNewDayDescription(dayTemplate.description);
      setNewDayImageUrl(dayTemplate.imageUrl || "");
      toast.success(`Loaded "${dayTemplate.title}" into form`);
    }
  };

  const handleImportAllDays = () => {
    if (!selectedDest || selectedDest.days.length === 0) {
      toast.error("Please select a destination with pre-fed days first");
      return;
    }

    const startIdx = days.length;
    const importedDays: DetailedItineraryDay[] = selectedDest.days.map((template, idx) => ({
      day: startIdx + idx + 1,
      destination: template.destinationCity || selectedDest.name,
      title: template.title,
      activities: template.title,
      description: template.description,
      images: template.imageUrl ? [template.imageUrl] : [],
    }));

    setDays([...days, ...importedDays]);
    setNewDayNumber(days.length + importedDays.length + 1);
    toast.success(`Imported all ${importedDays.length} days from ${selectedDest.name}!`);
  };

  const handleSaveDay = () => {
    if (!newDayTitle.trim()) {
      toast.error("Please enter a day title");
      return;
    }

    const currentDayNum = editingDayIndex !== null ? newDayNumber : days.length + 1;

    if (editingDayIndex !== null) {
      const updated = [...days];
      updated[editingDayIndex] = {
        ...updated[editingDayIndex],
        day: currentDayNum,
        destination: newDayDestination.trim(),
        title: newDayTitle.trim(),
        activities: newDayDescription.trim() || newDayTitle.trim(),
        description: newDayDescription.trim(),
        highlights: undefined,
        images: newDayImageUrl ? [newDayImageUrl] : updated[editingDayIndex].images || [],
      };
      setDays(updated);
      setEditingDayIndex(null);
      toast.success(`Day ${currentDayNum} updated`);
    } else {
      const newDay: DetailedItineraryDay = {
        day: currentDayNum,
        destination: newDayDestination.trim(),
        title: newDayTitle.trim(),
        activities: newDayDescription.trim() || newDayTitle.trim(),
        description: newDayDescription.trim(),
        highlights: undefined,
        images: newDayImageUrl ? [newDayImageUrl] : [],
      };
      setDays([...days, newDay]);
      toast.success(`Day ${newDay.day} added`);
    }

    // Optionally save custom day to destination library
    if (saveToLibrary) {
      const destName = targetDestNameForSave.trim() || newDayDestination.trim() || destination.trim() || "My Destinations";
      let destObj = destLibrary.find((d) => d.name.toLowerCase() === destName.toLowerCase());
      if (!destObj) {
        destObj = saveDestination({
          name: destName,
          stateOrCountry: "",
          description: `Custom itinerary collection for ${destName}`,
        });
      }
      addDayToDestination(destObj.id, {
        dayNumber: (destObj.days?.length || 0) + 1,
        destinationCity: newDayDestination.trim() || destName,
        title: newDayTitle.trim(),
        description: newDayDescription.trim(),
        imageUrl: newDayImageUrl || undefined,
      });
      toast.success(`Saved day to "${destName}" destination library!`);
      setSaveToLibrary(false);
      setTargetDestNameForSave("");
    }

    setNewDayTitle("");
    setNewDayDescription("");
    setNewDayImageUrl("");
    setNewDayDestination("");
    setNewDayHighlights("");
    setSelectedDayTemplateId("");
    setNewDayNumber(days.length + 2);
  };

  const handleEditDay = (idx: number) => {
    const d = days[idx];
    setEditingDayIndex(idx);
    setNewDayNumber(d.day);
    setNewDayDestination(d.destination || "");
    setNewDayTitle(d.title.replace(/^Day\s*\d+\s*[:\-]\s*/i, ""));
    setNewDayDescription(d.description || d.activities || "");
    setNewDayHighlights(d.highlights?.join(", ") || (d.activities && d.activities !== d.title ? d.activities : ""));
    setNewDayImageUrl(d.images[0] || "");
    setSectionsOpen((p) => ({ ...p, itinerary: true }));

    // Auto scroll smoothly to the day edit form
    setTimeout(() => {
      dayFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleRemoveDay = (idx: number) => {
    const updated = days.filter((_, i) => i !== idx).map((d, i) => ({ ...d, day: i + 1 }));
    setDays(updated);
    toast.info("Day removed");
  };

  // Helper to read file as optimized Base64 Data URL purely in the frontend (never calls backend upload)
  const readFileAsDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const img = new Image();
        img.onload = () => {
          const MAX_DIM = 1600;
          let width = img.width;
          let height = img.height;
          if (width > MAX_DIM || height > MAX_DIM) {
            if (width > height) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            } else {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL("image/jpeg", 0.88));
          } else {
            resolve(result);
          }
        };
        img.onerror = () => resolve(result);
        img.src = result;
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  };

  // Image Upload helper (Pure frontend: converts directly to Data URL for instant display & PDF generation)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingImage(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setNewDayImageUrl(dataUrl);
      toast.success("Photo loaded for itinerary day");
    } catch (err) {
      console.error("Error reading image:", err);
      toast.error("Failed to process image file");
    } finally {
      setIsUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleHotelFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingHotelImage(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setHotelForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      toast.success("Hotel photo loaded");
    } catch (err) {
      console.error("Error reading hotel image:", err);
      toast.error("Failed to process hotel image file");
    } finally {
      setIsUploadingHotelImage(false);
      e.target.value = "";
    }
  };

  // Hotel calculation helpers & handlers
  const calculateHotelNights = (inDate?: string, outDate?: string): number => {
    if (!inDate || !outDate) return 1;
    const d1 = new Date(inDate);
    const d2 = new Date(outDate);
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 1;
    const diff = Math.ceil((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  };

  const calculateHotelAutoCost = (
    rate: number,
    nights: number,
    rooms: number,
    extraBeds: number = 0,
    extraBedRate: number = 0
  ): number => {
    const roomCost = (rate || 0) * (nights || 1) * (rooms || 1);
    const bedCost = (extraBedRate || 0) > 0 ? (extraBedRate || 0) * (nights || 1) * (extraBeds || 0) : 0;
    return Math.max(0, roomCost + bedCost);
  };

  const handleHotelDateChange = (field: 'checkIn' | 'checkOut', value: string) => {
    const updatedIn = field === 'checkIn' ? value : hotelForm.checkIn;
    const updatedOut = field === 'checkOut' ? value : hotelForm.checkOut;
    const n = calculateHotelNights(updatedIn, updatedOut);
    const r = hotelForm.rooms || 1;
    const rate = hotelForm.ratePerNight || 0;
    const eb = hotelForm.extraBed !== undefined ? hotelForm.extraBed : (parseInt(children) >= 1 ? 1 : 0);
    const ebRate = hotelForm.extraBedRate || 0;
    const newPrice = (rate > 0 || ebRate > 0) ? calculateHotelAutoCost(rate, n, r, eb, ebRate) : hotelForm.price;

    setHotelForm({
      ...hotelForm,
      [field]: value,
      nights: n,
      price: newPrice,
    });
  };

  const handleHotelNightsChange = (nights: number) => {
    const validN = Math.max(1, nights);
    const r = hotelForm.rooms || 1;
    const rate = hotelForm.ratePerNight || 0;
    const eb = hotelForm.extraBed !== undefined ? hotelForm.extraBed : (parseInt(children) >= 1 ? 1 : 0);
    const ebRate = hotelForm.extraBedRate || 0;
    const newPrice = (rate > 0 || ebRate > 0) ? calculateHotelAutoCost(rate, validN, r, eb, ebRate) : hotelForm.price;

    setHotelForm({
      ...hotelForm,
      nights: validN,
      price: newPrice,
    });
  };

  const handleHotelRoomsChange = (rooms: number) => {
    const validR = Math.max(1, rooms);
    const n = hotelForm.nights || 1;
    const rate = hotelForm.ratePerNight || 0;
    const eb = hotelForm.extraBed !== undefined ? hotelForm.extraBed : (parseInt(children) >= 1 ? 1 : 0);
    const ebRate = hotelForm.extraBedRate || 0;
    const newPrice = (rate > 0 || ebRate > 0) ? calculateHotelAutoCost(rate, n, validR, eb, ebRate) : hotelForm.price;

    setHotelForm({
      ...hotelForm,
      rooms: validR,
      price: newPrice,
    });
  };

  const handleHotelRateChange = (rate: number) => {
    const n = hotelForm.nights || 1;
    const r = hotelForm.rooms || 1;
    const eb = hotelForm.extraBed !== undefined ? hotelForm.extraBed : (parseInt(children) >= 1 ? 1 : 0);
    const ebRate = hotelForm.extraBedRate || 0;
    const newPrice = calculateHotelAutoCost(rate, n, r, eb, ebRate);

    setHotelForm({
      ...hotelForm,
      ratePerNight: rate,
      price: newPrice,
    });
  };

  const handleHotelExtraBedChange = (extraBeds: number) => {
    const validEB = Math.max(0, extraBeds);
    const n = hotelForm.nights || 1;
    const r = hotelForm.rooms || 1;
    const rate = hotelForm.ratePerNight || 0;
    const ebRate = hotelForm.extraBedRate || 0;
    const newPrice = calculateHotelAutoCost(rate, n, r, validEB, ebRate);

    setHotelForm({
      ...hotelForm,
      extraBed: validEB,
      price: (rate > 0 || ebRate > 0) ? newPrice : hotelForm.price,
    });
  };

  const handleHotelExtraBedRateChange = (ebRate: number) => {
    const validRate = Math.max(0, ebRate);
    const n = hotelForm.nights || 1;
    const r = hotelForm.rooms || 1;
    const rate = hotelForm.ratePerNight || 0;
    const eb = hotelForm.extraBed !== undefined ? hotelForm.extraBed : (parseInt(children) >= 1 ? 1 : 0);
    const newPrice = calculateHotelAutoCost(rate, n, r, eb, validRate);

    setHotelForm({
      ...hotelForm,
      extraBedRate: validRate,
      price: newPrice,
    });
  };

  const handleHotelTotalCostChange = (total: number) => {
    const n = hotelForm.nights || 1;
    const r = hotelForm.rooms || 1;
    const newRate = total > 0 && n * r > 0 ? Math.round(total / (n * r)) : hotelForm.ratePerNight;

    setHotelForm({
      ...hotelForm,
      price: total,
      ratePerNight: newRate,
    });
  };

  const handleSelectSavedHotel = (hotelId: string) => {
    setSelectedSavedHotelId(hotelId);
    if (!hotelId || hotelId === "manual") {
      if (hotelId === "manual") {
        setHotelForm((prev) => ({
          ...prev,
          hotelName: "",
          location: destination || "",
          roomCategory: "Deluxe Room",
          mealPlan: "CP (Breakfast Included)",
          starRating: "3 Star",
          ratePerNight: 0,
          price: 0,
          amenities: "",
          imageUrl: "",
        }));
        toast.info("Manual Entry: Enter your custom hotel details below");
      }
      return;
    }

    const matched = savedHotels.find((h) => h.id === hotelId);
    if (!matched) return;

    const chosenRoom = matched.rooms && matched.rooms.length > 0 ? matched.rooms[0] : (hotelForm.roomCategory || "Deluxe Room");
    const rate = matched.defaultRatePerNight || hotelForm.ratePerNight || 0;
    const n = hotelForm.nights || 1;
    const r = hotelForm.rooms || 1;
    const eb = hotelForm.extraBed !== undefined ? hotelForm.extraBed : (parseInt(children) >= 1 ? 1 : 0);
    const ebRate = hotelForm.extraBedRate || 0;
    const autoPrice = (rate > 0 || ebRate > 0) ? calculateHotelAutoCost(rate, n, r, eb, ebRate) : hotelForm.price;

    setHotelForm((prev) => ({
      ...prev,
      hotelName: matched.name,
      location: matched.city,
      roomCategory: chosenRoom,
      mealPlan: matched.defaultMealPlan || prev.mealPlan || "CP (Breakfast Included)",
      starRating: matched.starRating || prev.starRating || "3 Star",
      ratePerNight: rate,
      price: autoPrice,
      amenities: matched.amenities || prev.amenities,
      imageUrl: matched.imageUrl || prev.imageUrl,
    }));
    toast.success(`Selected ${matched.name} (${matched.city})`);
  };

  // Hotel handlers
  const handleSaveHotel = () => {
    if (!hotelForm.hotelName.trim()) {
      toast.error("Please enter Hotel Name");
      return;
    }
    const n = hotelForm.nights || calculateHotelNights(hotelForm.checkIn, hotelForm.checkOut);
    const r = hotelForm.rooms || 1;
    const rate = hotelForm.ratePerNight || 0;
    const eb = hotelForm.extraBed !== undefined ? hotelForm.extraBed : (parseInt(children) >= 1 ? 1 : 0);
    const ebRate = hotelForm.extraBedRate || 0;
    const autoCost = calculateHotelAutoCost(rate, n, r, eb, ebRate);
    const finalPrice = hotelForm.price !== undefined && hotelForm.price > 0 ? hotelForm.price : autoCost;

    const savedHotel: ItineraryHotel = {
      ...hotelForm,
      nights: n,
      rooms: r,
      extraBed: eb,
      extraBedRate: ebRate,
      ratePerNight: rate,
      price: finalPrice,
    };

    if (editingHotelIndex !== null) {
      const updated = [...hotels];
      updated[editingHotelIndex] = savedHotel;
      setHotels(updated);
      setEditingHotelIndex(null);
      toast.success("Hotel updated");
    } else {
      setHotels([...hotels, { ...savedHotel, id: `h-${Date.now()}` }]);
      toast.success("Hotel added");
    }
    setSelectedSavedHotelId("");
    setHotelForm({
      hotelName: "",
      location: destination || "",
      checkIn: startDate || "",
      checkOut: endDate || "",
      roomCategory: "Deluxe Room",
      mealPlan: "CP (Breakfast Included)",
      starRating: "3 Star",
      nights: 1,
      rooms: 1,
      extraBed: parseInt(children) >= 1 ? 1 : 0,
      extraBedRate: 0,
      ratePerNight: 0,
      price: 0,
      amenities: "",
      imageUrl: "",
    });
  };

  const handleEditHotel = (idx: number) => {
    setEditingHotelIndex(idx);
    const h = hotels[idx];
    const n = h.nights || calculateHotelNights(h.checkIn, h.checkOut);
    const r = h.rooms || 1;
    const eb = h.extraBed !== undefined ? h.extraBed : (parseInt(children) >= 1 ? 1 : 0);
    const ebRate = h.extraBedRate || 0;
    const rate = h.ratePerNight || (h.price ? Math.round(h.price / (n * r)) : 0);
    const matched = savedHotels.find((sh) => sh.name.toLowerCase() === h.hotelName.toLowerCase());
    setSelectedSavedHotelId(matched ? matched.id : "");
    setHotelForm({
      ...h,
      nights: n,
      rooms: r,
      extraBed: eb,
      extraBedRate: ebRate,
      ratePerNight: rate,
      price: h.price || calculateHotelAutoCost(rate, n, r, eb, ebRate),
      imageUrl: h.imageUrl || "",
    });
    setSectionsOpen((p) => ({ ...p, hotels: true }));
  };

  const handleRemoveHotel = (idx: number) => {
    setHotels(hotels.filter((_, i) => i !== idx));
  };

  // Transport handlers
  const resetTransportForm = () => {
    setTransportForm({
      date: startDate || "",
      toDate: endDate || "",
      vehicleType: "",
      route: "",
      pickupTime: "10:00 AM",
      dropoff: "",
      notes: "",
      vehiclesCount: 1,
      price: 0,
      inclusions: [...DEFAULT_TRANSPORT_INCLUSIONS],
    });
    setNewTransportInclusionInput("");
    setTransportInclusionsOpen(false);
    setIsCabDropdownOpen(false);
  };

  const handleToggleTransportInclusion = (service: string) => {
    const trimmed = service.trim();
    if (!trimmed) return;
    setTransportForm((prev) => {
      const current = prev.inclusions || [];
      const exists = current.some((item) => item.toLowerCase() === trimmed.toLowerCase());
      return {
        ...prev,
        inclusions: exists
          ? current.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())
          : [...current, trimmed],
      };
    });
  };

  const handleAddCustomTransportInclusion = () => {
    const trimmed = newTransportInclusionInput.trim();
    if (!trimmed) return;
    const matchedExisting = availableTransportInclusions.find(
      (item) => item.toLowerCase() === trimmed.toLowerCase()
    );
    const labelToUse = matchedExisting || trimmed;

    if (!matchedExisting) {
      setCustomTransportInclusions((prev) => [...prev, labelToUse]);
    }
    setTransportForm((prev) => {
      const current = prev.inclusions || [];
      if (current.some((item) => item.toLowerCase() === labelToUse.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        inclusions: [...current, labelToUse],
      };
    });
    setNewTransportInclusionInput("");
  };

  const handleRemoveTransportInclusion = (service: string) => {
    setTransportForm((prev) => ({
      ...prev,
      inclusions: (prev.inclusions || []).filter((item) => item !== service),
    }));
  };

  const handleSaveTransport = () => {
    if (!transportForm.vehicleType.trim()) {
      toast.error("Please specify Vehicle Type");
      return;
    }
    if (transportForm.date && transportForm.toDate && transportForm.toDate < transportForm.date) {
      toast.error("To Date cannot be earlier than From Date");
      return;
    }
    const payload: ItineraryTransport = {
      ...transportForm,
      toDate: transportForm.toDate || "",
      inclusions: [...(transportForm.inclusions || [])],
    };
    if (editingTransportIndex !== null) {
      const updated = [...transports];
      updated[editingTransportIndex] = payload;
      setTransports(updated);
      setEditingTransportIndex(null);
      toast.success("Transport updated");
    } else {
      setTransports([...transports, { ...payload, id: `t-${Date.now()}` }]);
      toast.success("Transport added");
    }
    resetTransportForm();
  };

  const handleEditTransport = (idx: number) => {
    const selected = transports[idx];
    setEditingTransportIndex(idx);
    setTransportForm({
      ...selected,
      toDate: selected.toDate || "",
      inclusions: Array.isArray(selected.inclusions)
        ? [...selected.inclusions]
        : [...DEFAULT_TRANSPORT_INCLUSIONS],
    });
    setTransportInclusionsOpen(false);
    setIsCabDropdownOpen(false);
    setNewTransportInclusionInput("");
    setSectionsOpen((p) => ({ ...p, transport: true }));
  };

  const handleRemoveTransport = (idx: number) => {
    setTransports(transports.filter((_, i) => i !== idx));
  };

  // PDF Data Bundle
  const pdfData: ItineraryPdfData = useMemo(
    () => ({
      quotationRef,
      quotationDate,
      validUntilDate,
      clientName,
      clientPhone,
      clientEmail,
      tripTitle,
      destination,
      startDate,
      endDate,
      adults,
      children,
      infants,
      rooms: roomsCount,
      extraBed: parseInt(children) >= 1 ? 1 : undefined,
      mealPlan,
      theme,
      colorTheme: selectedTheme,
      selectedTheme,
      includeCoverPage,
      subTotal,
      discountAmount,
      discountPercent: discountAmount && subTotal ? Math.round((discountAmount / subTotal) * 100) : 10,
      gstAmount,
      gstRate,
      finalRate: String(finalQuotationTotal),
      heroImage:
        heroImage ||
        (days.find((d) => d.images && d.images[0]?.trim())?.images[0]) ||
        "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&q=80&w=1200",
      days,
      flights,
      hotels,
      transports,
      sightseeings,
      customServices: otherServices,
      inclusions,
      exclusions,
      clientNotes,
      duration,
      dateRange,
    }),
    [
      quotationRef,
      quotationDate,
      validUntilDate,
      clientName,
      clientPhone,
      clientEmail,
      tripTitle,
      destination,
      startDate,
      endDate,
      adults,
      children,
      infants,
      roomsCount,
      mealPlan,
      theme,
      selectedTheme,
      includeCoverPage,
      subTotal,
      discountAmount,
      gstAmount,
      gstRate,
      finalQuotationTotal,
      heroImage,
      days,
      flights,
      hotels,
      transports,
      sightseeings,
      otherServices,
      inclusions,
      exclusions,
      clientNotes,
      duration,
      dateRange,
    ]
  );

  const buildQuotationSnapshot = (): SaveQuotationInput => ({
    ...(quotationId ? { id: quotationId } : {}),
    quotationRef,
    quotationDate,
    validUntilDate,
    rateDisplayMode,
    amountMode,
    manualAmount,
    clientName,
    clientEmail,
    clientPhone,
    clientAddress,
    adults,
    children,
    infants,
    roomsCount,
    mealPlan,
    packageType,
    tripTitle,
    destination,
    startDate,
    endDate,
    theme,
    heroImage,
    days,
    hotels,
    transports,
    sightseeings,
    flights,
    trains,
    otherServices,
    inclusions: inclusions.filter((i) => i.trim()),
    exclusions: exclusions.filter((e) => e.trim()),
    clientNotes,
    selectedTheme,
    includeCoverPage,
    gstRate,
    tcsRate,
    discountAmount,
    finalQuotationTotal,
    status: quotationStatus || "In Progress",
  });

  // Save Quotation / Draft locally & to API
  const handleSave = async () => {
    if (!clientName.trim() && !tripTitle.trim()) {
      toast.error("Please fill in Client Name or Trip Title");
      return;
    }
    setIsSaving(true);
    try {
      const savedLocal = saveQuotation(buildQuotationSnapshot());
      setQuotationId(savedLocal.id);
      setIsSaved(true);

      try {
        await api.post("/api/itineraries/create.php", {
          client_name: clientName,
          trip_title: tripTitle,
          destination,
          start_date: startDate || null,
          end_date: endDate || null,
          adults: parseInt(adults) || 1,
          children: parseInt(children) || 0,
          theme,
          final_rate: finalQuotationTotal,
          days,
          hotels,
          transports,
          flights,
          sightseeings,
          other_services: otherServices,
          inclusions: inclusions.filter((i) => i.trim()),
          exclusions: exclusions.filter((e) => e.trim()),
          client_notes: clientNotes,
        });
        toast.success("Quotation saved successfully!");
      } catch (apiError) {
        console.warn("Backend itinerary sync unavailable, saved locally:", apiError);
        toast.success("Quotation saved to Last 10 Quotations!");
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to save draft");
    } finally {
      setIsSaving(false);
    }
  };

  // Export PDF - Optimized for speed, reliability and crisp resolution
  const generatePDF = async (): Promise<string | null> => {
    if (!pdfRef.current) return null;
    setIsGenerating(true);
    setGeneratingProgress("Preparing document…");
    const toastId = toast.loading("Generating Quotation PDF…");

    try {
      // 1. Ensure all images are completely loaded & pre-convert remote images to Data URLs for 100% reliable PDF rendering
      const activeLogo = user?.company_logo || (typeof window !== "undefined" ? localStorage.getItem("agency_company_logo_data") : null);
      if (activeLogo && activeLogo.startsWith("data:image")) {
        const logoImgs = pdfRef.current.querySelectorAll("img[alt='HB'], img[alt='Agency'], img[alt*='HOLIDAYS'], img[alt*='Holidays']");
        logoImgs.forEach((img: any) => {
          img.src = activeLogo;
        });
      }

      const allImgs = Array.from(pdfRef.current.querySelectorAll("img"));
      await Promise.all(
        allImgs.map(async (img) => {
          if (!img.complete || img.naturalWidth === 0) {
            await new Promise((resolve) => {
              img.onload = () => resolve(true);
              img.onerror = () => resolve(true);
              setTimeout(() => resolve(true), 2000);
            });
          }
          if (img.complete && img.naturalWidth > 0 && !img.src.startsWith("data:") && !img.src.startsWith("blob:")) {
            try {
              // Attempt fetch to blob first (cleanest CORS Data URL creation)
              const resp = await fetch(img.src, { mode: "cors" });
              if (resp.ok) {
                const blob = await resp.blob();
                const reader = new FileReader();
                await new Promise((res) => {
                  reader.onloadend = () => {
                    if (reader.result && typeof reader.result === "string" && reader.result.startsWith("data:image")) {
                      img.src = reader.result;
                    }
                    res(true);
                  };
                  reader.onerror = () => res(true);
                  reader.readAsDataURL(blob);
                });
              }
            } catch (e) {
              // Fallback canvas attempt
              try {
                const c = document.createElement("canvas");
                c.width = img.naturalWidth;
                c.height = img.naturalHeight;
                const ctx = c.getContext("2d");
                if (ctx) {
                  ctx.drawImage(img, 0, 0);
                  const b64 = c.toDataURL("image/png");
                  if (b64 && b64.length > 50) {
                    img.src = b64;
                  }
                }
              } catch (err) {
                // Keep image as is if both attempts fail
              }
            }
          }
        })
      );

      const pages = Array.from(pdfRef.current.querySelectorAll("[data-pdf-page]")) as HTMLElement[];
      if (!pages.length) throw new Error("No pages found in itinerary document.");

      const totalPages = pages.length;
      const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });

      // Ensure web fonts are completely resolved before rasterizing
      if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      await new Promise((resolve) => setTimeout(resolve, 80));

      // 2. High-speed concurrent rendering (render in chunks of 3 for multi-core parallelism)
      const BATCH_SIZE = 3;
      const renderedCanvases: { index: number; dataUrl: string }[] = [];

      for (let batchStart = 0; batchStart < totalPages; batchStart += BATCH_SIZE) {
        const currentBatch = pages.slice(batchStart, batchStart + BATCH_SIZE);
        setGeneratingProgress(`Rendering pages ${batchStart + 1}–${Math.min(batchStart + BATCH_SIZE, totalPages)} of ${totalPages}…`);

        const batchResults = await Promise.all(
          currentBatch.map(async (page, offset) => {
            const pageIndex = batchStart + offset;
            const canvas = await html2canvas(page, {
              scale: 2.5, // ~240 DPI: sharp enough to read on phone screens when zoomed
              useCORS: true,
              logging: false,
              backgroundColor: "#ffffff",
              width: 794,
              height: 1123,
              windowWidth: 794,
              windowHeight: 1123,
              x: 0,
              y: 0,
              scrollX: 0,
              scrollY: 0,
              removeContainer: true,
              imageTimeout: 3000,
              onclone: (_clonedDoc, clonedElem) => {
                // 1. Ensure cloned document inherits stylesheets and Google Fonts
                if (_clonedDoc.head) {
                  const fontStyles = document.querySelectorAll<HTMLLinkElement | HTMLStyleElement>(
                    'link[rel="stylesheet"], link[rel="preconnect"], style'
                  );
                  fontStyles.forEach((node) => {
                    if (node.tagName === "LINK") {
                      const href = (node as HTMLLinkElement).getAttribute("href");
                      if (href && !_clonedDoc.head.querySelector(`link[href="${href}"]`)) {
                        _clonedDoc.head.appendChild(node.cloneNode(true));
                      }
                    } else if (node.tagName === "STYLE") {
                      _clonedDoc.head.appendChild(node.cloneNode(true));
                    }
                  });
                }

                clonedElem.style.width = "794px";
                clonedElem.style.minWidth = "794px";
                clonedElem.style.maxWidth = "794px";
                clonedElem.style.height = "1123px";
                clonedElem.style.minHeight = "1123px";
                clonedElem.style.maxHeight = "1123px";
                clonedElem.style.boxSizing = "border-box";
                clonedElem.style.margin = "0";
                clonedElem.style.opacity = "1";
                clonedElem.style.visibility = "visible";
                clonedElem.style.transform = "none";
                clonedElem.style.letterSpacing = "normal";

                // 2. Fix footer elements: prevent upward baseline shift from clipping top of text
                const footers = clonedElem.querySelectorAll<HTMLElement>("[data-pdf-footer], .h-7");
                footers.forEach((footer) => {
                  footer.style.height = "32px";
                  footer.style.minHeight = "32px";
                  footer.style.maxHeight = "32px";
                  footer.style.display = "flex";
                  footer.style.alignItems = "center";
                  footer.style.overflow = "visible";
                  footer.style.paddingTop = "1px";
                  footer.querySelectorAll<HTMLElement>("*").forEach((child) => {
                    child.style.overflow = "visible";
                    child.style.lineHeight = "1.4";
                  });
                });

                // 3. Fix tight line-height and overflow clipping on badges & text across the page
                clonedElem.querySelectorAll<HTMLElement>("*").forEach((el) => {
                  el.style.letterSpacing = "normal";
                  el.style.opacity = "1";

                  const comp = window.getComputedStyle(el);
                  const lh = comp.lineHeight;
                  const fs = parseFloat(comp.fontSize) || 12;
                  const parsedLh = parseFloat(lh);
                  if (lh === "normal" || (!isNaN(parsedLh) && parsedLh < fs * 1.25)) {
                    el.style.lineHeight = "1.35";
                  }

                  if (el.classList.contains("truncate")) {
                    el.style.textOverflow = "clip";
                    el.style.overflow = "visible";
                    el.style.whiteSpace = "normal";
                  }
                });
              },
            });

            return {
              index: pageIndex,
              dataUrl: canvas.toDataURL("image/jpeg", 0.96),
            };
          })
        );
        renderedCanvases.push(...batchResults);
      }

      setGeneratingProgress("Assembling PDF…");

      // 3. Assemble PDF in exact page order
      renderedCanvases.sort((a, b) => a.index - b.index);
      for (let i = 0; i < renderedCanvases.length; i++) {
        if (i > 0) pdf.addPage();
        pdf.addImage(renderedCanvases[i].dataUrl, "JPEG", 0, 0, 210, 297, undefined, "FAST");
      }

      // Set PDF Document Metadata & Viewer Preferences (forces standard Print Layout in PDF viewers)
      pdf.setProperties({
        title: `${tripTitle || "Travel Quotation"} - ${clientName || "Valued Client"}`,
        subject: `Quotation Ref: ${quotationRef}`,
        author: (user?.company_name || "Travel Partner").replace(/^\.+/, "").trim(),
        creator: "Trip Flow Itinerary Engine",
      });
      pdf.setDisplayMode("fullpage", "continuous", "UseNone");

      const filename = `${(clientName || "Quotation").replace(/\s+/g, "_")}_${(tripTitle || "Itinerary").slice(0, 30).replace(/\s+/g, "_")}.pdf`;
      pdf.save(filename);

      const hasContent = Boolean(
        clientName.trim() ||
        tripTitle.trim() ||
        destination.trim() ||
        days.length > 0 ||
        hotels.length > 0 ||
        transports.length > 0 ||
        subTotal > 0 ||
        finalQuotationTotal > 0
      );
      if (hasContent) {
        const savedLocal = saveQuotation(buildQuotationSnapshot());
        setQuotationId(savedLocal.id);
        setIsSaved(true);
      }

      toast.success("Quotation PDF downloaded! (In mobile Office/Word, use 'Print Layout' mode)", { 
        id: toastId,
        duration: 5000,
      });
      return filename;
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast.error("Failed to generate PDF. Please try again.", { id: toastId });
      return null;
    } finally {
      setIsGenerating(false);
      setGeneratingProgress("");
    }
  };

  // Share message composer for WhatsApp respecting rateDisplayMode and finalQuotationTotal
  const getShareText = () => {
    const itemizedRates =
      rateDisplayMode === "full"
        ? `\n📊 *Rate Breakdown:*
🏨 Hotels: ₹${hotelsTotal.toLocaleString("en-IN")}
🚗 Transport: ₹${transportsTotal.toLocaleString("en-IN")}${
            flightsTotal > 0 ? `\n✈️ Flight/Airfare: ₹${flightsTotal.toLocaleString("en-IN")}` : ""
          }${sightseeingsTotal > 0 ? `\n🎯 Sightseeing: ₹${sightseeingsTotal.toLocaleString("en-IN")}` : ""}${otherServices.length > 0 ? otherServices.map(s => `\n🏷️ ${s.category ? `[${s.category}] ` : ""}${s.title}: ₹${(Number(s.price) || 0).toLocaleString("en-IN")}`).join("") : ""}`
        : "";

    return `*Quotation for ${tripTitle || "Travel Package"}*
👤 *Client:* ${clientName || "Valued Client"}
📍 *Destination:* ${destination || "Not specified"}
🗓️ *Duration:* ${duration} (${dateRange})
👥 *Pax:* ${adults} Adults${parseInt(children) > 0 ? `, ${children} Child` : ""}${parseInt(infants) > 0 ? `, ${infants} Infant` : ""}${roomsCount ? ` · 🏨 *Rooms:* ${roomsCount}` : ""}${mealPlan ? ` · 🍽️ *Meal Plan:* ${mealPlan}` : ""}${itemizedRates}

💰 *Quotation Total:* ₹${finalQuotationTotal.toLocaleString("en-IN")}
(Inclusive of all specified services & applicable GST)

Thank you for choosing ${user?.company_name || "us"}!`;
  };

  const handleWhatsAppShare = async () => {
    const filename = await generatePDF();

    const baseText = getShareText();
    const pdfNote = filename 
      ? `\n\n📄 *I have attached your customized Quotation PDF (${filename}) above.*`
      : "";
    const text = encodeURIComponent(baseText + pdfNote);
    const phone = clientPhone.replace(/\D/g, "");
    const url = phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
    
    window.open(url, "_blank");
    toast.success(
      phone 
        ? `Quotation PDF downloaded! WhatsApp chat opened with ${clientName || "client"} (${phone}). Simply attach the downloaded PDF file.` 
        : "Quotation PDF downloaded! WhatsApp opened. Please attach the downloaded PDF file to your chat."
    );
  };

  const handleOpenFromTrigger = () => {
    if (!initialQuotation && !initialPrefill && isSaved) {
      resetForm();
    }
    setIsOpen(true);
  };

  const triggerElement = trigger ? (
    <div onClick={handleOpenFromTrigger} className={cn("inline-flex", className)}>
      {trigger}
    </div>
  ) : isControlled ? null : (
    <Button
      onClick={handleOpenFromTrigger}
      className={cn("bg-teal-700 hover:bg-teal-800 text-white gap-2 h-11 sm:h-12 px-5 sm:px-6 rounded-xl shadow-md shadow-teal-900/10 font-medium transition-all", className)}
    >
      <FileText className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
      <span>Create Itinerary</span>
    </Button>
  );

  return (
    <>
      {triggerElement}

      {isOpen && typeof document !== "undefined" && createPortal(
        <>
          <div className="fixed inset-0 z-[9999] bg-slate-100 flex flex-col w-full max-w-full h-[100dvh] overflow-hidden force-light">
        {/* --- 1. TOP HEADER & NAVBAR MATCHING SCREENSHOT --- */}
        <header className="shrink-0 bg-white border-b border-slate-200 shadow-sm z-30">
          <div className="min-h-16 py-2 sm:py-0 sm:h-16 px-3 sm:px-8 flex items-center justify-between gap-2 sm:gap-4">
            {/* Left brand & title */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shrink-0">
                <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-sm sm:text-lg font-bold text-slate-800 tracking-tight truncate">Create Quotation</h1>
                  <span className={cn(
                    "hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded border shrink-0",
                    isSaved
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  )}>
                    {isSaved ? "Saved" : "Draft"}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-slate-500">
                  <span className="whitespace-nowrap">Ref: #{quotationRef}</span>
                  <span className="hidden sm:inline">•</span>
                  <span className="whitespace-nowrap">Date: {quotationDate}</span>
                </div>
              </div>
            </div>

            {/* Desktop Action Buttons */}
            <div className="hidden lg:flex items-center gap-2.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPreview(true)}
                className="rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 gap-1.5 h-9"
              >
                <Eye className="w-4 h-4 text-teal-600" />
                <span>Preview PDF</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleWhatsAppShare}
                disabled={isGenerating}
                className="rounded-xl border-emerald-200 text-emerald-700 bg-emerald-50/50 hover:bg-emerald-50 gap-1.5 h-9 font-medium"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                    <span>{generatingProgress || "Generating PDF…"}</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4 text-emerald-600 fill-emerald-600/20" />
                    <span>WhatsApp</span>
                  </>
                )}
              </Button>

              <Button
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
                className="rounded-xl bg-teal-700 hover:bg-teal-800 text-white gap-1.5 h-9 px-4 font-semibold shadow-sm"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{isSaving ? "Saving…" : "Save Draft"}</span>
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="h-9 w-9 rounded-xl text-slate-400 hover:text-slate-700 ml-1"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Mobile Actions Toggle */}
            <div className="flex lg:hidden items-center gap-1.5 shrink-0">
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
                className="bg-teal-700 hover:bg-teal-800 text-white h-9 px-3 rounded-lg text-xs"
              >
                {isSaving ? "Saving…" : "Save Draft"}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 text-slate-600"
                onClick={() => setMobileMenuOpen((v) => !v)}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </Button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-slate-100 px-4 py-3 bg-white space-y-2 animate-in slide-in-from-top-1">
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowPreview(true)} className="w-full gap-1.5">
                  <Eye className="w-4 h-4 text-teal-600" /> Preview
                </Button>
                <Button variant="outline" size="sm" onClick={generatePDF} disabled={isGenerating} className="w-full gap-1.5">
                  {isGenerating ? <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> : <Download className="w-4 h-4 text-blue-600" />}
                  <span>{isGenerating ? "Exporting…" : "Export PDF"}</span>
                </Button>
                <Button variant="outline" size="sm" onClick={handleWhatsAppShare} disabled={isGenerating} className="w-full col-span-2 gap-1.5 text-emerald-700 bg-emerald-50/50">
                  {isGenerating ? <Loader2 className="w-4 h-4 animate-spin text-emerald-600" /> : <MessageCircle className="w-4 h-4" />}
                  <span>{isGenerating ? "Generating PDF…" : "WhatsApp"}</span>
                </Button>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setIsOpen(false)} className="w-full text-slate-500">
                Close Studio
              </Button>
            </div>
          )}
        </header>

        {/* --- 2. MAIN SCROLLABLE CONTENT AREA --- */}
        <div className="flex-1 w-full min-w-0 overflow-y-auto overflow-x-hidden">
          <div className="w-full min-w-0 max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-28 space-y-5 sm:space-y-6">
            {/* --- TOP SUMMARY BAR (QUOTATION TOTAL) EXACT MATCH TO SCREENSHOT --- */}
            <Card className="p-4 sm:p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Quotation Total</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                    ₹{finalQuotationTotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="text-xs text-slate-400">Inclusive of all services, transfers & applicable taxes</p>
              </div>

              {/* Metric stats badges on right */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <div className="px-3 sm:px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-100 text-center min-w-[76px] sm:min-w-[90px] flex-1 sm:flex-none">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Adult</p>
                  <p className="text-sm font-bold text-slate-800">₹{adultMetric.toLocaleString("en-IN")}</p>
                </div>
                <div className="px-3 sm:px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-100 text-center min-w-[76px] sm:min-w-[90px] flex-1 sm:flex-none">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Child</p>
                  <p className="text-sm font-bold text-slate-800">₹{childMetric.toLocaleString("en-IN")}</p>
                </div>
                <div className="px-3 sm:px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-100 text-center min-w-[72px] sm:min-w-[80px] flex-1 sm:flex-none">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Infant</p>
                  <p className="text-sm font-bold text-slate-800">₹0</p>
                </div>
                <div className="px-3 sm:px-3.5 py-2 rounded-xl bg-teal-50/60 border border-teal-100 text-center min-w-[72px] sm:min-w-[80px] flex-1 sm:flex-none">
                  <p className="text-[10px] uppercase font-bold text-teal-600">GST</p>
                  <p className="text-sm font-bold text-teal-800">{gstRate}%</p>
                </div>
                <div className="px-3 sm:px-3.5 py-2 rounded-xl bg-teal-50/60 border border-teal-100 text-center min-w-[72px] sm:min-w-[80px] flex-1 sm:flex-none">
                  <p className="text-[10px] uppercase font-bold text-teal-600">TCS</p>
                  <p className="text-sm font-bold text-teal-800">{tcsRate}%</p>
                </div>
              </div>
            </Card>

            {/* --- CARD 1: CUSTOMER DETAILS --- */}
            <Card className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-sm">
              <div
                onClick={() => toggleSection("customer")}
                className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
                    <UserIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">Customer Details</h2>
                    <p className="text-xs text-slate-400">Client and Pax information</p>
                  </div>
                </div>
                <div className="text-slate-400">
                  {sectionsOpen.customer ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {sectionsOpen.customer && (
                <div className="p-4 sm:p-6 border-t border-slate-100 space-y-5">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-600">Select Customer</Label>
                    <Input
                      placeholder="Search existing customer or enter details below..."
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="h-10 rounded-xl bg-slate-50/50 border-slate-200"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-600">Full Name</Label>
                      <Input
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="e.g. John Doe"
                        className="h-10 rounded-xl border-slate-200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-600">Email Address</Label>
                      <Input
                        type="email"
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        placeholder="client@example.com"
                        className="h-10 rounded-xl border-slate-200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-600">Phone / WhatsApp</Label>
                      <Input
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="h-10 rounded-xl border-slate-200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-600">City / Address</Label>
                      <Input
                        value={clientAddress}
                        onChange={(e) => setClientAddress(e.target.value)}
                        placeholder="e.g. Mumbai, India"
                        className="h-10 rounded-xl border-slate-200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-600">Lead Status</Label>
                      <Select
                        value={quotationStatus}
                        onValueChange={(val) => setQuotationStatus(val as QuotationLeadStatus)}
                      >
                        <SelectTrigger className="h-10 rounded-xl border-slate-200 bg-white font-medium text-xs">
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="In Progress">In Progress</SelectItem>
                          <SelectItem value="Hold">Hold</SelectItem>
                          <SelectItem value="Qualified">Qualified</SelectItem>
                          <SelectItem value="Converted">Converted</SelectItem>
                          <SelectItem value="Active">Active</SelectItem>
                          <SelectItem value="Completed">Completed</SelectItem>
                          <SelectItem value="Canceled">Canceled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Pax Details Box */}
                  <div className="rounded-xl border border-sky-200/80 bg-sky-50/60 p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-slate-800">Pax Details</h3>
                        <p className="text-xs text-slate-500">Detailed Pax breakdown for quotation</p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsEditingPax(!isEditingPax)}
                        className="text-xs text-sky-700 hover:text-sky-800 hover:bg-sky-100/60 font-semibold h-8"
                      >
                        <Edit2 className="w-3.5 h-3.5 mr-1" />
                        {isEditingPax ? "Done" : "Edit Pax"}
                      </Button>
                    </div>

                    {isEditingPax ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
                        <div className="space-y-1">
                          <Label className="text-[11px] font-bold text-slate-600">Adults (12+ yrs)</Label>
                          <Input
                            type="number"
                            min="1"
                            value={adults}
                            onChange={(e) => setAdults(e.target.value)}
                            className="h-9 bg-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px] font-bold text-slate-600">Children (2-11 yrs)</Label>
                          <Input
                            type="number"
                            min="0"
                            value={children}
                            onChange={(e) => setChildren(e.target.value)}
                            className="h-9 bg-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px] font-bold text-slate-600">Infants (&lt;2 yrs)</Label>
                          <Input
                            type="number"
                            min="0"
                            value={infants}
                            onChange={(e) => setInfants(e.target.value)}
                            className="h-9 bg-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px] font-bold text-slate-600">Rooms Required</Label>
                          <Input
                            type="text"
                            placeholder="e.g. 2 Rooms or 1 Double Deluxe"
                            value={roomsCount}
                            onChange={(e) => setRoomsCount(e.target.value)}
                            className="h-9 bg-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px] font-bold text-slate-600">Meal Plan</Label>
                          <Input
                            type="text"
                            placeholder="e.g. MAP (Breakfast & Dinner)"
                            value={mealPlan}
                            onChange={(e) => setMealPlan(e.target.value)}
                            className="h-9 bg-white"
                            list="pax-meal-plan-options"
                          />
                          <datalist id="pax-meal-plan-options">
                            <option value="MAP (Breakfast & Dinner)" />
                            <option value="CP (Breakfast Included)" />
                            <option value="EP (Room Only / No Meals)" />
                            <option value="AP (All Meals - B, L, D)" />
                            <option value="MAPAI (Breakfast + Dinner + Taxes)" />
                            <option value="CPAI (Breakfast + Taxes)" />
                          </datalist>
                        </div>
                        {parseInt(children) >= 1 && (
                          <div className="sm:col-span-2 lg:col-span-5 flex items-center gap-2 mt-1 px-3 py-2 rounded-lg bg-amber-50/90 border border-amber-200 text-xs text-amber-900">
                            <Bed className="w-4 h-4 text-amber-700 shrink-0" />
                            <div className="flex-1">
                              <span className="font-bold">Child Extra Bed Active: </span>
                              <span>
                                {children} child detected. Extra Bed is automatically provisioned for hotel stays.
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-xs">
                        <div>
                          <span className="text-slate-400 block font-medium">Adults</span>
                          <span className="text-sm font-bold text-slate-800">{adults} Adults</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-medium">Children</span>
                          <span className="text-sm font-bold text-slate-800">{children} Children</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-medium">Infants</span>
                          <span className="text-sm font-bold text-slate-800">{infants} Infants</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-medium">Rooms</span>
                          <span className="text-sm font-bold text-slate-800 break-words">
                            {roomsCount
                              ? /^\d+$/.test(roomsCount.trim())
                                ? `${roomsCount.trim()} Room${roomsCount.trim() === "1" ? "" : "s"}`
                                : roomsCount
                              : "1 Room"}
                          </span>
                          {parseInt(children) >= 1 && (
                            <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100/90 text-amber-900 border border-amber-200">
                              <Bed className="w-3 h-3 text-amber-700" />
                              +{Math.max(1, parseInt(children) || 1)} Extra Bed
                            </span>
                          )}
                        </div>
                        <div>
                          <span className="text-slate-400 block font-medium">Meal Plan</span>
                          <span className="text-sm font-bold text-slate-800 break-words">
                            {mealPlan || "MAP (Breakfast & Dinner)"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Card>

            {/* --- CARD 2: PACKAGE OVERVIEW --- */}
            <Card className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-sm">
              <div
                onClick={() => toggleSection("package")}
                className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">Package Overview</h2>
                    <p className="text-xs text-slate-400">Duration, destination, and package type</p>
                  </div>
                </div>
                <div className="text-slate-400">
                  {sectionsOpen.package ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {sectionsOpen.package && (
                <div className="p-4 sm:p-6 border-t border-slate-100 space-y-5">
                  {/* Segmented control: Customized vs Recent Package */}
                  <div className="flex p-1 rounded-xl bg-slate-100 w-fit">
                    {(["Customized", "Recent Package"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setPackageType(type)}
                        className={cn(
                          "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                          packageType === type ? "bg-white text-teal-800 shadow-sm" : "text-slate-600 hover:text-slate-900"
                        )}
                      >
                        {type}
                      </button>
                    ))}
                  </div>

                  {/* Dropdown for Recent Package (Last 10 Quotations & Manage Packages) */}
                  {packageType === "Recent Package" && (
                    <div className="space-y-2 p-3.5 rounded-xl border border-teal-200 bg-teal-50/70 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                          Select from Last 10 Quotations &amp; Manage Packages
                        </Label>
                        {(selectedRecentPackageId || tripTitle || days.length > 0) && (
                          <button
                            type="button"
                            onClick={handleClearPackageForm}
                            className="text-[11px] text-teal-800 hover:text-teal-950 font-bold hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <select
                        aria-label="Recent Packages and Manage Packages"
                        value={selectedRecentPackageId}
                        onChange={(e) => handleSelectRecentPackage(e.target.value)}
                        className="w-full min-w-0 max-w-full h-10 px-3 rounded-xl border border-teal-300 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs"
                      >
                        <option value="">
                          {recentPackages.length > 0
                            ? "-- Choose from Last 10 Quotations or Manage Packages --"
                            : "No saved packages found"}
                        </option>
                        {recentPackages.some((pkg) => pkg.type === "quotation") && (
                          <optgroup label="Last 10 Quotations">
                            {recentPackages
                              .filter((pkg) => pkg.type === "quotation")
                              .map((pkg, idx) => (
                                <option key={pkg.id} value={pkg.id}>
                                  #{idx + 1}: {pkg.title} {pkg.daysCount ? `(${pkg.daysCount} Days)` : ""} · Last 10 Quotation
                                </option>
                              ))}
                          </optgroup>
                        )}
                        {recentPackages.some((pkg) => pkg.type === "catalog") && (
                          <optgroup label="Manage Packages">
                            {recentPackages
                              .filter((pkg) => pkg.type === "catalog")
                              .map((pkg, idx) => (
                                <option key={pkg.id} value={pkg.id}>
                                  #{idx + 1}: {pkg.title} {pkg.daysCount ? `(${pkg.daysCount} Days)` : ""} · Manage Packages
                                </option>
                              ))}
                          </optgroup>
                        )}
                      </select>
                      {selectedRecentPackageId && (
                        <p className="text-[11px] text-teal-700 font-medium">
                          ✓ Package details and day itinerary loaded into the quotation form (client details preserved).
                        </p>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1.5 sm:col-span-2 lg:col-span-2">
                      <Label className="text-xs font-semibold text-slate-600">Package / Trip Title</Label>
                      <Input
                        value={tripTitle}
                        onChange={(e) => setTripTitle(e.target.value)}
                        placeholder="e.g. 5 Days Kashmir Paradise Tour"
                        className="h-10 rounded-xl border-slate-200 font-medium"
                      />
                    </div>

                    <div className="space-y-1.5 col-span-1">
                      <Label className="text-xs font-semibold text-slate-600">Start Date</Label>
                      <Input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="h-10 rounded-xl border-slate-200"
                      />
                    </div>

                    <div className="space-y-1.5 col-span-1">
                      <Label className="text-xs font-semibold text-slate-600">End Date</Label>
                      <Input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="h-10 rounded-xl border-slate-200"
                      />
                    </div>
                  </div>

                  {/* Duration badge */}
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-100 rounded-lg px-3 py-2 w-fit max-w-full">
                    <Calendar className="w-4 h-4 text-teal-600 shrink-0" />
                    <span className="break-words">Calculated Duration: {duration} ({dateRange})</span>
                  </div>


                </div>
              )}
            </Card>

            {/* --- CARD 3: ITINERARY DETAILS (DAY WISE) --- */}
            <Card className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-sm">
              <div
                onClick={() => toggleSection("itinerary")}
                className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">Itinerary Details</h2>
                    <p className="text-xs text-slate-400">Day-wise plan with sightseeing & stay</p>
                  </div>
                </div>
                <div className="text-slate-400">
                  {sectionsOpen.itinerary ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {sectionsOpen.itinerary && (
                <div className="p-4 sm:p-6 border-t border-slate-100 space-y-6">
                  {/* Form to add or edit a day */}
                  <div ref={dayFormRef} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-4 scroll-mt-6">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        {editingDayIndex !== null ? `Edit Day ${newDayNumber}` : "+ Add Day Itinerary"}
                      </span>
                      {editingDayIndex !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDayIndex(null);
                            setNewDayTitle("");
                            setNewDayDescription("");
                            setNewDayImageUrl("");
                            setNewDayDestination("");
                          }}
                          className="text-xs text-rose-600 font-semibold hover:underline"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    {/* Quick Fill Dropdown from Destination Library */}
                    <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-3.5 sm:p-4 space-y-3 shadow-2xs">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-teal-900">
                          <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />
                          <span>Quick Fill from Pre-fed Destination Itinerary</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {selectedDest && selectedDest.days.length > 0 && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={handleImportAllDays}
                              className="h-7 px-2.5 text-[11px] font-semibold text-teal-800 bg-white border-teal-300 hover:bg-teal-100/60 gap-1 shadow-2xs"
                              title={`Import all ${selectedDest.days.length} days at once`}
                            >
                              <Layers className="w-3.5 h-3.5 text-teal-600" />
                              Import All ({selectedDest.days.length}) Days
                            </Button>
                          )}

                          {/* <DestinationManager
                            trigger={
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 px-3 text-xs font-semibold text-teal-700 bg-white border-teal-300 hover:bg-teal-50 hover:text-teal-900 gap-1 rounded-lg shadow-2xs"
                              >
                                <Plus className="w-3.5 h-3.5 text-teal-600" />
                                Add Destination
                              </Button>
                            }
                          /> */}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1 min-w-0">
                          <Label className="text-[10px] font-bold uppercase tracking-wider text-teal-900">
                            1. SELECT DESTINATION ({destLibrary.length})
                          </Label>
                          <select
                            value={selectedDestId}
                            onChange={(e) => {
                              const destId = e.target.value;
                              setSelectedDestId(destId);
                              setSelectedDayTemplateId("");
                              const found = destLibrary.find((d) => d.id === destId);
                              if (found && !destination) {
                                setDestination(found.name);
                              }
                            }}
                            className="w-full min-w-0 max-w-full h-10 px-3 rounded-xl border border-teal-200 bg-white text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs"
                          >
                            <option value="">-- Choose Pre-fed Destination --</option>
                            {destLibrary.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name} ({d.days.length} Days)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1 min-w-0">
                          <Label className="text-[10px] font-bold uppercase tracking-wider text-teal-900">
                            2. CHOOSE ITINERARY DAY FROM DROPDOWN
                          </Label>
                          <select
                            disabled={!selectedDest || selectedDest.days.length === 0}
                            value={selectedDayTemplateId}
                            onChange={(e) => handleSelectDayTemplate(e.target.value)}
                            className="w-full min-w-0 max-w-full h-10 px-3 rounded-xl border border-teal-200 bg-white text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                          >
                            <option value="">
                              {selectedDest
                                ? selectedDest.days.length > 0
                                  ? "-- Select Day to Autofill Form --"
                                  : "No days fed for this destination yet"
                                : "Select a destination first"}
                            </option>
                            {selectedDest?.days.map((day) => (
                              <option key={day.id} value={day.id}>
                                Day {day.dayNumber}: {day.title.length > 40 ? day.title.substring(0, 40) + "..." : day.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {selectedDayTemplateId && (
                        <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-teal-800 bg-teal-100/70 px-3 py-1.5 rounded-lg border border-teal-200">
                          <span className="flex items-center gap-1.5 font-medium min-w-0">
                            <Check className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                            <span>Template loaded into fields below. Edit anything or click "+ Add Day to Itinerary"!</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDayTemplateId("");
                              setNewDayTitle("");
                              setNewDayDescription("");
                              setNewDayImageUrl("");
                            }}
                            className="text-teal-800 hover:text-teal-950 font-bold hover:underline shrink-0"
                          >
                            Clear
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          DAY {editingDayIndex !== null ? newDayNumber : days.length + 1} TITLE
                        </Label>
                        <Input
                          value={newDayTitle}
                          onChange={(e) => setNewDayTitle(e.target.value)}
                          placeholder="e.g. Arrival & Leisure"
                          className="h-11 rounded-xl bg-white border border-slate-200/90 text-sm text-slate-800 placeholder:text-slate-400 focus-visible:ring-1 focus-visible:ring-teal-500 shadow-2xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          PLACE (SUB-TITLE)
                        </Label>
                        <Input
                          value={newDayDestination}
                          onChange={(e) => setNewDayDestination(e.target.value)}
                          placeholder="e.g. Srinagar"
                          className="h-11 rounded-xl bg-white border border-slate-200/90 text-sm text-slate-800 placeholder:text-slate-400 focus-visible:ring-1 focus-visible:ring-teal-500 shadow-2xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        ACTIVITIES / DESCRIPTION
                      </Label>
                      <Textarea
                        rows={4}
                        value={newDayDescription}
                        onChange={(e) => setNewDayDescription(e.target.value)}
                        placeholder="Describe the day's highlights..."
                        className="min-h-[120px] rounded-xl bg-white border border-slate-200/90 text-sm text-slate-800 placeholder:text-slate-400 focus-visible:ring-1 focus-visible:ring-teal-500 shadow-2xs resize-y"
                      />
                    </div>

                    {/* Day Image Section */}
                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-bold text-slate-600">Day Image</Label>
                      <div className="border-2 border-dashed border-slate-200 rounded-2xl p-5 bg-white text-center flex flex-col items-center justify-center gap-2 hover:border-teal-400 transition-colors">
                        {newDayImageUrl ? (
                          <div className="relative w-full max-w-xs h-32 rounded-lg overflow-hidden border border-slate-200 group">
                            <img src={newDayImageUrl} alt="Day preview" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setNewDayImageUrl("")}
                              className="absolute top-2 right-2 bg-slate-900/75 hover:bg-slate-900 text-white p-1 rounded-full text-xs opacity-90 transition-opacity"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400">
                              <Upload className="w-5 h-5 text-slate-400" />
                            </div>
                            <div className="text-xs text-slate-500">
                              <label className="font-semibold text-teal-700 hover:text-teal-800 cursor-pointer">
                                <span>Browse or drop image</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={handleFileUpload}
                                  disabled={isUploadingImage}
                                />
                              </label>
                              <span className="block text-[10px] text-slate-400 mt-0.5">PNG, JPG, WebP up to 5MB</span>
                            </div>
                            <div className="w-full max-w-sm min-w-0 flex items-center gap-2 mt-1">
                              <Input
                                placeholder="Or paste image URL (https://...)"
                                value={newDayImageUrl}
                                onChange={(e) => setNewDayImageUrl(e.target.value)}
                                className="h-9 w-full min-w-0 text-xs bg-white rounded-xl border-slate-200"
                              />
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Save to Destination Library toggle */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-white border border-slate-200/90">
                      <label className="flex items-start sm:items-center gap-2.5 cursor-pointer text-xs text-slate-700 font-medium min-w-0">
                        <input
                          type="checkbox"
                          checked={saveToLibrary}
                          onChange={(e) => setSaveToLibrary(e.target.checked)}
                          className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-4 h-4 cursor-pointer shrink-0 mt-0.5 sm:mt-0"
                        />
                        <span>Save this day to Destination Library for future quotations</span>
                      </label>
                      {saveToLibrary && (
                        <div className="w-full sm:w-48 shrink-0">
                          <Input
                            value={targetDestNameForSave}
                            onChange={(e) => setTargetDestNameForSave(e.target.value)}
                            placeholder={newDayDestination || destination || "Destination name"}
                            className="h-8 sm:h-7 text-xs bg-slate-50 w-full"
                          />
                        </div>
                      )}
                    </div>

                    {/* Teal button matching Image 1 */}
                    <Button
                      type="button"
                      onClick={handleSaveDay}
                      className="w-full bg-[#0d766e] hover:bg-[#0f6b63] text-white font-bold h-11 rounded-xl shadow-sm transition-all"
                    >
                      {editingDayIndex !== null ? "Update Day Itinerary" : "+ Add Day to Itinerary"}
                    </Button>
                  </div>

                  {/* List of Added Days matching screenshot */}
                  <div className="space-y-3 pt-2 min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Added Days ({days.length})
                    </p>

                    {days.length === 0 ? (
                      <div className="text-center py-6 border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs">
                        No days added yet. Fill in the form above and click "+ Add Day to Itinerary".
                      </div>
                    ) : (
                      <div className="relative pl-6 sm:pl-7 space-y-3 before:absolute before:left-[9px] sm:before:left-[11px] before:top-3.5 before:bottom-3.5 before:w-[2px] before:bg-sky-200">
                        {days.map((day, idx) => (
                          <div key={idx} className="relative flex items-start gap-2 sm:gap-3 min-w-0">
                            {/* Blue Numbered Circle matching screenshot */}
                            <div className="absolute -left-6 sm:-left-7 top-3 w-5 h-5 rounded-full bg-[#0284c7] text-white flex items-center justify-center font-bold text-[10px] shadow-xs z-10 shrink-0 ring-2 ring-white">
                              {day.day}
                            </div>

                            {/* Timeline Day Card with Small Image in side */}
                            <div className="flex-1 min-w-0 bg-white rounded-xl border border-slate-200/90 p-3 sm:p-3.5 shadow-sm hover:border-sky-300 transition-all space-y-2">
                              <div className="flex items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 break-words leading-snug sm:truncate">
                                    Day {day.day}: {day.title.replace(/^Day\s*\d+\s*[:\-]\s*/i, "")}
                                  </h4>
                                  {day.destination && (
                                    <span className="text-[10px] sm:text-[11px] font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md shrink-0 border border-teal-200/60 max-w-full truncate">
                                      {day.destination}
                                    </span>
                                  )}
                                  {day.meals && (
                                    <span className="sm:hidden px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/90 text-[10px] font-semibold">
                                      Meals: {day.meals}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                                  {day.meals && (
                                    <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/90 text-[10px] font-semibold">
                                      Meals: {day.meals}
                                    </span>
                                  )}
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleEditDay(idx)}
                                    className="h-7 w-7 text-slate-500 hover:text-teal-700 hover:bg-teal-50 shrink-0"
                                    title="Edit Day"
                                    aria-label={`Edit Day ${day.day}`}
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleRemoveDay(idx)}
                                    className="h-7 w-7 text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0"
                                    title="Remove Day"
                                    aria-label={`Remove Day ${day.day}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              </div>

                              <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                                <div className="flex-1 min-w-0 space-y-1.5">
                                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 sm:line-clamp-2 break-words">
                                    {day.description}
                                  </p>
                                </div>

                                {day.images?.[0] && (
                                  <div className="w-20 h-14 sm:w-28 sm:h-20 shrink-0 rounded-lg overflow-hidden border border-slate-200 shadow-2xs">
                                    <img
                                      src={day.images[0]}
                                      alt={day.title}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Card>

            {/* --- CARD 4: HOTELS DETAILS --- */}
            <Card className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-sm">
              <div
                onClick={() => toggleSection("hotels")}
                className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
                    <Hotel className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">Hotels Details</h2>
                    <p className="text-xs text-slate-400">Accommodation, check-in, nights & meal</p>
                  </div>
                </div>
                <div className="text-slate-400">
                  {sectionsOpen.hotels ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {sectionsOpen.hotels && (
                <div className="p-4 sm:p-6 border-t border-slate-100 space-y-6">
                  {/* Add / Edit Hotel Form */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        {editingHotelIndex !== null ? "Edit Hotel" : "+ Add Hotel"}
                      </span>
                      {editingHotelIndex !== null && (
                        <button
                          type="button"
                          onClick={() => setEditingHotelIndex(null)}
                          className="text-xs text-rose-600 font-semibold hover:underline"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    {/* Select Hotel from Library Dropdown or Enter Manually */}
                    <div className="p-3 bg-gradient-to-r from-teal-50/90 to-blue-50/70 border border-teal-200/90 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <Label className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
                            <Hotel className="w-4 h-4 text-teal-700" />
                            Select Hotel
                          </Label>

                          {/* Quick Toggle: Library vs Manual */}
                          <div className="inline-flex rounded-lg p-0.5 bg-white border border-teal-200 shadow-2xs">
                            <button
                              type="button"
                              onClick={() => {
                                if (selectedSavedHotelId === "manual") {
                                  setSelectedSavedHotelId("");
                                }
                              }}
                              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all inline-flex items-center gap-1.5 ${
                                selectedSavedHotelId !== "manual"
                                  ? "bg-teal-700 text-white shadow-xs"
                                  : "text-slate-600 hover:text-teal-800"
                              }`}
                            >
                              <Hotel className="w-3 h-3" />
                              From Library
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSelectSavedHotel("manual")}
                              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all inline-flex items-center gap-1.5 ${
                                selectedSavedHotelId === "manual"
                                  ? "bg-teal-700 text-white shadow-xs"
                                  : "text-slate-600 hover:text-teal-800"
                              }`}
                            >
                              <Edit2 className="w-3 h-3" />
                              Enter Manually
                            </button>
                          </div>
                        </div>

                        {/* <HotelManager
                          trigger={
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2.5 text-[11px] font-bold text-teal-800 bg-white border-teal-300 hover:bg-teal-100/70 shadow-2xs gap-1"
                            >
                              <Plus className="w-3 h-3 text-teal-700" />
                              Manage Hotels
                            </Button>
                          }
                        /> */}
                      </div>

                      <select
                        value={selectedSavedHotelId}
                        onChange={(e) => handleSelectSavedHotel(e.target.value)}
                        className="w-full min-w-0 max-w-full h-10 rounded-lg border border-teal-300 bg-white px-3 text-xs font-medium text-slate-800 shadow-2xs focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                      >
                        <option value="">-- Choose Hotel from Library --</option>
                        <option value="manual">Enter Manually (Custom Hotel)</option>
                        {savedHotels.length > 0 && (
                          <optgroup label="Saved Hotel Library">
                            {savedHotels.map((h) => (
                              <option key={h.id} value={h.id}>
                                {h.name} — {h.city} ({h.starRating || "Hotel"}) · Rooms: {h.rooms.join(", ")}
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </select>

                      {selectedSavedHotelId === "manual" && (
                        <div className="flex items-center gap-2 text-[11px] font-medium text-teal-900 bg-teal-100/70 px-2.5 py-1.5 rounded-md border border-teal-200">
                          <Edit2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                          <span>Manual Entry Mode active: Fill in custom hotel name, city, room category, and photo below.</span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-[11px] font-bold text-slate-600">Hotel Name</Label>
                        <Input
                          placeholder="e.g. Grand Palace Hotel"
                          value={hotelForm.hotelName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHotelForm((prev) => ({ ...prev, hotelName: val }));
                            if (selectedSavedHotelId && selectedSavedHotelId !== "manual") {
                              const matched = savedHotels.find((h) => h.id === selectedSavedHotelId);
                              if (matched && matched.name !== val) {
                                setSelectedSavedHotelId("manual");
                              }
                            }
                          }}
                          className="h-10 bg-white text-xs font-semibold"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-bold text-slate-600">City / Location</Label>
                        <Input
                          placeholder="e.g. Srinagar, Katra, Pahalgam"
                          value={hotelForm.location}
                          onChange={(e) => setHotelForm({ ...hotelForm, location: e.target.value })}
                          className="h-10 bg-white text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <Label className="text-[11px] font-bold text-slate-600">Room Category</Label>
                          {matchedHotelRooms.length > 0 && (
                            <span className="text-[10px] text-teal-700 font-semibold">
                              {matchedHotelRooms.length} room types available
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          {matchedHotelRooms.length > 0 && (
                            <select
                              value={matchedHotelRooms.includes(hotelForm.roomCategory) ? hotelForm.roomCategory : ""}
                              onChange={(e) => {
                                if (e.target.value) {
                                  setHotelForm({ ...hotelForm, roomCategory: e.target.value });
                                }
                              }}
                              className="h-10 rounded-lg border border-slate-200 bg-teal-50/50 px-2.5 text-xs font-semibold text-teal-900 w-full sm:max-w-[170px] shrink-0 min-w-0"
                            >
                              <option value="">Select Room...</option>
                              {matchedHotelRooms.map((rm, idx) => (
                                <option key={idx} value={rm}>
                                  {rm}
                                </option>
                              ))}
                            </select>
                          )}
                          <Input
                            placeholder="Deluxe Room / Suite"
                            value={hotelForm.roomCategory}
                            onChange={(e) => setHotelForm({ ...hotelForm, roomCategory: e.target.value })}
                            className="h-10 bg-white text-xs flex-1 min-w-0"
                          />
                        </div>

                        {matchedHotelRooms.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-[10px] text-slate-400">Quick Pick:</span>
                            {matchedHotelRooms.map((rm, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setHotelForm({ ...hotelForm, roomCategory: rm })}
                                className={`text-[10px] font-medium px-2 py-0.5 rounded-md border transition-all ${
                                  hotelForm.roomCategory === rm
                                    ? "bg-teal-700 text-white border-teal-700 shadow-2xs"
                                    : "bg-white text-slate-700 border-slate-200 hover:border-teal-400 hover:bg-teal-50"
                                }`}
                              >
                                {rm}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <Label className="text-[11px] font-bold text-slate-600">Meal Plan</Label>
                          <span className="text-[10px] text-teal-700 font-semibold">
                            {HOTEL_MEAL_PLAN_OPTIONS.length} plans available
                          </span>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <select
                            value={
                              HOTEL_MEAL_PLAN_OPTIONS.find(
                                (opt) => opt.toLowerCase() === (hotelForm.mealPlan || "").trim().toLowerCase()
                              ) ||
                              HOTEL_MEAL_PLAN_OPTIONS.find((opt) => {
                                const optCode = opt.split(" ")[0].toUpperCase();
                                const formCode = (hotelForm.mealPlan || "").trim().split(" ")[0].toUpperCase();
                                return optCode && formCode && optCode === formCode;
                              }) ||
                              ""
                            }
                            onChange={(e) => {
                              if (e.target.value) {
                                setHotelForm({ ...hotelForm, mealPlan: e.target.value });
                              }
                            }}
                            className="h-10 rounded-lg border border-slate-200 bg-teal-50/50 px-2.5 text-xs font-semibold text-teal-900 w-full sm:max-w-[170px] shrink-0 min-w-0"
                          >
                            <option value="">Select Plan...</option>
                            {HOTEL_MEAL_PLAN_OPTIONS.map((mp, idx) => (
                              <option key={idx} value={mp}>
                                {mp}
                              </option>
                            ))}
                          </select>
                          <Input
                            placeholder="MAP / CP / EP / AP"
                            value={hotelForm.mealPlan}
                            onChange={(e) => setHotelForm({ ...hotelForm, mealPlan: e.target.value })}
                            className="h-10 bg-white text-xs flex-1 min-w-0"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[10px] text-slate-400">Quick Pick:</span>
                          {HOTEL_MEAL_PLAN_QUICK_PICKS.map((qp, idx) => {
                            const isSelected =
                              hotelForm.mealPlan === qp.full ||
                              (hotelForm.mealPlan || "").trim().toUpperCase().startsWith(qp.code);
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setHotelForm({ ...hotelForm, mealPlan: qp.full })}
                                className={`text-[10px] font-medium px-2 py-0.5 rounded-md border transition-all ${
                                  isSelected
                                    ? "bg-teal-700 text-white border-teal-700 shadow-2xs"
                                    : "bg-white text-slate-700 border-slate-200 hover:border-teal-400 hover:bg-teal-50"
                                }`}
                              >
                                {qp.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Date / Room info box with Auto Calculation */}
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold text-slate-500 uppercase">Check-in</Label>
                          <Input
                            type="date"
                            value={hotelForm.checkIn}
                            onChange={(e) => handleHotelDateChange('checkIn', e.target.value)}
                            className="h-9 text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold text-slate-500 uppercase">Check-out</Label>
                          <Input
                            type="date"
                            value={hotelForm.checkOut}
                            onChange={(e) => handleHotelDateChange('checkOut', e.target.value)}
                            className="h-9 text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold text-slate-500 uppercase">Nights / Days</Label>
                          <Input
                            type="number"
                            min="1"
                            value={hotelForm.nights || 1}
                            onChange={(e) => handleHotelNightsChange(parseInt(e.target.value) || 1)}
                            className="h-9 text-xs font-semibold"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <Label className="text-[10px] font-bold text-slate-500 uppercase">No. of Rooms</Label>
                            {parseInt(children) < 1 && (hotelForm.extraBed || 0) === 0 && (
                              <button
                                type="button"
                                onClick={() => handleHotelExtraBedChange(1)}
                                className="text-[10px] text-amber-700 hover:text-amber-800 font-semibold"
                              >
                                + Extra Bed
                              </button>
                            )}
                          </div>
                          <Input
                            type="number"
                            min="1"
                            value={hotelForm.rooms || 1}
                            onChange={(e) => handleHotelRoomsChange(parseInt(e.target.value) || 1)}
                            className="h-9 text-xs font-semibold"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold text-slate-500 uppercase">Rate / Room / Day (₹)</Label>
                          <Input
                            type="number"
                            min="0"
                            placeholder="e.g. 1500"
                            value={hotelForm.ratePerNight || ""}
                            onChange={(e) => handleHotelRateChange(parseFloat(e.target.value) || 0)}
                            className="h-9 text-xs font-semibold text-blue-700 bg-blue-50/40 border-blue-200"
                          />
                        </div>
                      </div>

                      {/* Extra Bed Row: shown automatically if children count >= 1 or extra bed > 0 */}
                      {(parseInt(children) >= 1 || (hotelForm.extraBed || 0) > 0) && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2.5 rounded-lg bg-amber-50/80 border border-amber-200">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 border border-amber-200">
                              <Bed className="w-4 h-4 text-amber-700" />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-amber-950">Child Extra Bed</span>
                                {parseInt(children) >= 1 && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-200/80 text-amber-900 border border-amber-300">
                                    {children} Child{parseInt(children) > 1 ? "ren" : ""}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10.5px] text-amber-800/90">
                                {hotelForm.extraBedRate && hotelForm.extraBedRate > 0
                                  ? `Extra bed charged at ₹${hotelForm.extraBedRate.toLocaleString("en-IN")}/night`
                                  : "Extra bed included with room (complimentary unless rate added)"}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:flex sm:items-center gap-3">
                            <div className="space-y-1 w-full sm:w-28">
                              <Label className="text-[10px] font-bold text-amber-900 uppercase">Extra Bed(s)</Label>
                              <Input
                                type="number"
                                min="0"
                                value={hotelForm.extraBed !== undefined ? hotelForm.extraBed : (parseInt(children) >= 1 ? 1 : 0)}
                                onChange={(e) => handleHotelExtraBedChange(parseInt(e.target.value) || 0)}
                                className="h-8 text-xs font-bold bg-white border-amber-300 text-amber-950 focus:border-amber-500"
                              />
                            </div>
                            <div className="space-y-1 w-full sm:w-36">
                              <Label className="text-[10px] font-bold text-amber-900 uppercase">Bed Rate / Day (₹)</Label>
                              <Input
                                type="number"
                                min="0"
                                placeholder="0 (Included)"
                                value={hotelForm.extraBedRate || ""}
                                onChange={(e) => handleHotelExtraBedRateChange(parseFloat(e.target.value) || 0)}
                                className="h-8 text-xs font-bold bg-white border-amber-300 text-amber-950 placeholder:text-amber-700/50 focus:border-amber-500"
                              />
                            </div>
                            {parseInt(children) < 1 && (
                              <button
                                type="button"
                                onClick={() => handleHotelExtraBedChange(0)}
                                className="p-1 text-slate-400 hover:text-rose-600 mt-4 justify-self-start"
                                title="Remove Extra Bed"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Auto Calculation Result Bar */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-slate-100 bg-slate-50/60 -mx-3.5 -mb-3.5 p-3 rounded-b-xl">
                        {(() => {
                          const effectiveEB = hotelForm.extraBed !== undefined ? hotelForm.extraBed : (parseInt(children) >= 1 ? 1 : 0);
                          const effectiveEBRate = hotelForm.extraBedRate || 0;
                          const autoTotal = calculateHotelAutoCost(
                            hotelForm.ratePerNight || 0,
                            hotelForm.nights || 1,
                            hotelForm.rooms || 1,
                            effectiveEB,
                            effectiveEBRate
                          );

                          return (
                            <div className="text-xs text-slate-600 flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-slate-500">Auto Calc:</span>
                              <span className="font-bold text-blue-700">₹{(hotelForm.ratePerNight || 0).toLocaleString("en-IN")}</span>
                              <span>×</span>
                              <span className="font-semibold text-slate-700">{hotelForm.nights || 1} Night(s)</span>
                              <span>×</span>
                              <span className="font-semibold text-slate-700">{hotelForm.rooms || 1} Room(s)</span>
                              {effectiveEB > 0 && (
                                <>
                                  <span>+</span>
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100/90 text-amber-900 font-bold text-[11px] border border-amber-200">
                                    <Bed className="w-3 h-3 text-amber-700" />
                                    {effectiveEBRate > 0 ? (
                                      `₹${effectiveEBRate.toLocaleString("en-IN")} × ${hotelForm.nights || 1}N × ${effectiveEB} Bed`
                                    ) : (
                                      `${effectiveEB} Extra Bed (Included)`
                                    )}
                                  </span>
                                </>
                              )}
                              <span>=</span>
                              <span className="font-black text-teal-800">
                                ₹{autoTotal.toLocaleString("en-IN")}
                              </span>
                            </div>
                          );
                        })()}

                        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 shrink-0">
                          <Label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                            Hotel Total Cost (₹):
                          </Label>
                          <div className="relative w-32 sm:w-36">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-teal-700">₹</span>
                            <Input
                              type="number"
                              min="0"
                              placeholder="0"
                              value={hotelForm.price || ""}
                              onChange={(e) => handleHotelTotalCostChange(parseFloat(e.target.value) || 0)}
                              className="h-9 pl-6 text-sm font-black text-teal-800 bg-white border-teal-300 shadow-xs"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-600">Amenities / Inclusions Notes</Label>
                      <Input
                        placeholder="Free Wi-Fi, Welcome Drink, Valley View, Breakfast included"
                        value={hotelForm.amenities || ""}
                        onChange={(e) => setHotelForm({ ...hotelForm, amenities: e.target.value })}
                        className="h-10 bg-white text-xs"
                      />
                    </div>

                    {/* Hotel Image Upload Box */}
                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-bold text-slate-600">Hotel Image / Photo (Optional)</Label>
                      <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 bg-white text-center flex flex-col items-center justify-center gap-2 hover:border-teal-400 transition-colors">
                        {hotelForm.imageUrl ? (
                          <div className="relative w-full max-w-xs h-32 rounded-lg overflow-hidden border border-slate-200 group">
                            <img src={hotelForm.imageUrl} alt="Hotel preview" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setHotelForm((prev) => ({ ...prev, imageUrl: "" }))}
                              className="absolute top-2 right-2 bg-slate-900/75 hover:bg-slate-900 text-white p-1 rounded-full text-xs opacity-90 transition-opacity"
                              title="Remove photo"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400">
                              <Upload className="w-5 h-5" />
                            </div>
                            <div className="text-xs text-slate-500">
                              <label className="font-semibold text-teal-700 hover:text-teal-800 cursor-pointer">
                                <span>Browse or drop hotel image</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={handleHotelFileUpload}
                                  disabled={isUploadingHotelImage}
                                />
                              </label>
                              <span className="block text-[10px] text-slate-400 mt-0.5">PNG, JPG, WebP up to 5MB</span>
                            </div>
                            <div className="w-full max-w-sm flex items-center gap-2 mt-1">
                              <Input
                                placeholder="Or paste image URL (https://...)"
                                value={hotelForm.imageUrl || ""}
                                onChange={(e) => setHotelForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                                className="h-8 text-xs bg-slate-50 border-slate-200"
                              />
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Teal button matching screenshot */}
                    <Button
                      type="button"
                      onClick={handleSaveHotel}
                      className="w-full bg-teal-700 hover:bg-teal-800 text-white font-bold h-11 rounded-xl shadow-sm transition-all"
                    >
                      {editingHotelIndex !== null ? "Update Hotel" : "+ Add Hotel"}
                    </Button>
                  </div>

                  {/* Added Hotels list */}
                  <div className="space-y-3 pt-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Added Hotels ({hotels.length})
                    </p>

                    {hotels.length === 0 ? (
                      <div className="text-center py-6 border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs">
                        No hotels added yet. Fill in the form above and click "+ Add Hotel".
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {hotels.map((h, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-white hover:border-teal-200 transition-all shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-start gap-3 flex-1 min-w-0">
                              {h.imageUrl ? (
                                <img
                                  src={h.imageUrl}
                                  alt={h.hotelName}
                                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover border border-slate-200 shrink-0"
                                />
                              ) : null}
                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-slate-900 truncate">{h.hotelName}</span>
                                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-100 shrink-0">
                                    {h.starRating || "Hotel"}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500">{h.location}</p>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 pt-1">
                                  <span className="px-2 py-0.5 rounded bg-slate-100 font-medium">
                                    {h.checkIn || "—"} to {h.checkOut || "—"} ({h.nights || 1} Nights)
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-slate-100 font-medium">{h.rooms || 1} Room(s)</span>
                                  {(h.extraBed !== undefined ? h.extraBed > 0 : parseInt(children) >= 1) && (
                                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold border border-amber-200 inline-flex items-center gap-1">
                                      <Bed className="w-3 h-3 text-amber-700" />
                                      +{h.extraBed ?? (parseInt(children) >= 1 ? 1 : 0)} Extra Bed
                                      {h.extraBedRate && h.extraBedRate > 0 ? ` (₹${h.extraBedRate}/d)` : ""}
                                    </span>
                                  )}
                                  {h.ratePerNight ? (
                                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold border border-blue-100">
                                      ₹{h.ratePerNight.toLocaleString("en-IN")}/day
                                    </span>
                                  ) : null}
                                  <span className="px-2 py-0.5 rounded bg-slate-100 font-medium">{h.roomCategory}</span>
                                  <span className="px-2 py-0.5 rounded bg-slate-100 font-medium">{h.mealPlan}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-0 border-slate-100">
                              <div className="text-right">
                                <p className="text-[10px] uppercase font-bold text-slate-400">Cost</p>
                                <p className="text-sm font-bold text-teal-800">₹{(h.price || 0).toLocaleString("en-IN")}</p>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleEditHotel(idx)}
                                  className="h-8 w-8 text-slate-500 hover:text-teal-700 hover:bg-teal-50"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleRemoveHotel(idx)}
                                  className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Card>

            {/* --- CARD 5: TRANSPORT DETAILS --- */}
            <Card className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-sm">
              <div
                onClick={() => toggleSection("transport")}
                className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
                    <Car className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">Transport Details</h2>
                    <p className="text-xs text-slate-400">Transfers, vehicles & cabs</p>
                  </div>
                </div>
                <div className="text-slate-400">
                  {sectionsOpen.transport ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {sectionsOpen.transport && (
                <div className="p-4 sm:p-6 border-t border-slate-100 space-y-6">
                  {/* Transport Form */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        {editingTransportIndex !== null ? "Edit Transport" : "+ Add Transport"}
                      </span>
                      {editingTransportIndex !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTransportIndex(null);
                            resetTransportForm();
                          }}
                          className="text-xs text-rose-600 font-semibold hover:underline"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1 sm:col-span-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="transport-vehicle-type" className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                            <Car className="w-3.5 h-3.5 text-teal-600" />
                            <span>Vehicle Type</span>
                          </Label>
                          <span className="text-[10px] text-slate-400 font-medium">
                            Select from dropdown or type custom
                          </span>
                        </div>

                        {/* Editable Dropdown Combo Container */}
                        <div ref={cabDropdownRef} className="relative">
                          <div className="relative flex items-center">
                            <Input
                              id="transport-vehicle-type"
                              list="cab-vehicle-types"
                              placeholder="e.g. Sedan / Innova Crysta / Tempo Traveller"
                              value={transportForm.vehicleType}
                              onChange={(e) => setTransportForm({ ...transportForm, vehicleType: e.target.value })}
                              className="h-10 bg-white pr-24 text-xs font-medium border-slate-200 focus-visible:ring-teal-500"
                              autoComplete="off"
                            />
                            <datalist id="cab-vehicle-types">
                              {POPULAR_CAB_NAMES.map((cab) => (
                                <option key={cab} value={cab} />
                              ))}
                            </datalist>

                            {/* Dropdown toggle button inside the input */}
                            <button
                              type="button"
                              onClick={() => setIsCabDropdownOpen((prev) => !prev)}
                              className="absolute right-1.5 h-7 px-2.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-[11px] font-bold flex items-center gap-1 border border-teal-200/80 transition-colors cursor-pointer shadow-2xs"
                              title="Choose from popular cab options"
                              aria-haspopup="listbox"
                              aria-expanded={isCabDropdownOpen}
                            >
                              <span>Cabs</span>
                              <ChevronDown className={cn("w-3.5 h-3.5 text-teal-600 transition-transform duration-200", isCabDropdownOpen && "rotate-180")} />
                            </button>
                          </div>

                          {/* Floating Dropdown Menu */}
                          {isCabDropdownOpen && (
                            <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden py-1 animate-in fade-in-50 zoom-in-95">
                              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                                <span>Popular Cabs & Vehicles</span>
                                <span className="text-[10px] text-teal-600 font-semibold lowercase">Click to choose & edit</span>
                              </div>
                              <div className="max-h-60 overflow-y-auto divide-y divide-slate-50">
                                {POPULAR_CAB_NAMES.map((cab) => {
                                  const isSelected = transportForm.vehicleType.trim().toLowerCase() === cab.toLowerCase();
                                  return (
                                    <button
                                      key={cab}
                                      type="button"
                                      onClick={() => {
                                        setTransportForm({ ...transportForm, vehicleType: cab });
                                        setIsCabDropdownOpen(false);
                                      }}
                                      className={cn(
                                        "w-full text-left px-3.5 py-2 text-xs flex items-center justify-between transition-colors cursor-pointer",
                                        isSelected
                                          ? "bg-teal-50/80 text-teal-900 font-bold"
                                          : "text-slate-700 hover:bg-slate-50 font-medium"
                                      )}
                                    >
                                      <div className="flex items-center gap-2">
                                        <Car className={cn("w-3.5 h-3.5", isSelected ? "text-teal-600" : "text-slate-400")} />
                                        <span>{cab}</span>
                                      </div>
                                      {isSelected && <Check className="w-4 h-4 text-teal-600" />}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Quick-Select Pills */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                            {POPULAR_CAB_NAMES.map((cab) => {
                              const isSelected = transportForm.vehicleType.trim().toLowerCase() === cab.toLowerCase();
                              return (
                                <button
                                  key={cab}
                                  type="button"
                                  onClick={() => setTransportForm({ ...transportForm, vehicleType: cab })}
                                  className={cn(
                                    "text-[10px] px-2 py-0.5 rounded-md border transition-all cursor-pointer font-medium",
                                    isSelected
                                      ? "bg-teal-600 text-white border-teal-600 shadow-2xs font-bold"
                                      : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200 hover:border-slate-300"
                                  )}
                                >
                                  {cab}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-bold text-slate-600">No. of Vehicles</Label>
                        <Input
                          type="number"
                          min="1"
                          value={transportForm.vehiclesCount || 1}
                          onChange={(e) => setTransportForm({ ...transportForm, vehiclesCount: parseInt(e.target.value) || 1 })}
                          className="h-10 bg-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-600">Route / Journey Coverage</Label>
                      <Input
                        placeholder="e.g. Airport -> Hotel -> Sightseeing"
                        value={transportForm.route}
                        onChange={(e) => setTransportForm({ ...transportForm, route: e.target.value })}
                        className="h-10 bg-white text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="transport-from-date" className="text-[11px] font-bold text-slate-600">
                          From Date
                        </Label>
                        <Input
                          id="transport-from-date"
                          type="date"
                          value={transportForm.date}
                          onChange={(e) => setTransportForm({ ...transportForm, date: e.target.value })}
                          className="h-10 bg-white text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="transport-to-date" className="text-[11px] font-bold text-slate-600">
                          To Date
                        </Label>
                        <Input
                          id="transport-to-date"
                          type="date"
                          min={transportForm.date || undefined}
                          value={transportForm.toDate || ""}
                          onChange={(e) => setTransportForm({ ...transportForm, toDate: e.target.value })}
                          className="h-10 bg-white text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="transport-pickup-time" className="text-[11px] font-bold text-slate-600">
                          Pickup Time
                        </Label>
                        <Input
                          id="transport-pickup-time"
                          placeholder="Time (10:00 AM)"
                          value={transportForm.pickupTime}
                          onChange={(e) => setTransportForm({ ...transportForm, pickupTime: e.target.value })}
                          className="h-10 bg-white text-xs"
                        />
                      </div>
                    </div>

                    {/* Included Services dropdown & manual add */}
                    <div
                      ref={transportInclusionsDropdownRef}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-[10px] font-bold uppercase text-slate-400">Included Services</Label>
                        <span className="text-[10px] font-semibold text-teal-700">
                          {(transportForm.inclusions || []).length} selected
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative sm:w-64">
                          <button
                            type="button"
                            aria-haspopup="listbox"
                            aria-expanded={transportInclusionsOpen}
                            aria-label="Included Services Dropdown"
                            onClick={() => setTransportInclusionsOpen((prev) => !prev)}
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100/80 text-xs font-medium text-slate-700 flex items-center justify-between gap-2 transition-colors"
                          >
                            <span className="truncate">Select Included Services</span>
                            <ChevronDown
                              className={cn(
                                "w-4 h-4 text-slate-400 transition-transform shrink-0",
                                transportInclusionsOpen && "rotate-180"
                              )}
                            />
                          </button>

                          {transportInclusionsOpen && (
                            <div
                              role="listbox"
                              aria-label="Included Services options"
                              className="absolute left-0 right-0 sm:w-72 mt-1.5 z-30 rounded-xl border border-slate-200 bg-white shadow-lg p-1.5 max-h-60 overflow-y-auto space-y-0.5"
                            >
                              {availableTransportInclusions.map((option) => {
                                const isSelected = (transportForm.inclusions || []).some(
                                  (item) => item.toLowerCase() === option.toLowerCase()
                                );
                                return (
                                  <button
                                    key={option}
                                    type="button"
                                    role="option"
                                    aria-selected={isSelected}
                                    onClick={() => handleToggleTransportInclusion(option)}
                                    className={cn(
                                      "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-left transition-colors",
                                      isSelected
                                        ? "bg-emerald-50 text-emerald-800 font-semibold"
                                        : "text-slate-700 hover:bg-slate-50"
                                    )}
                                  >
                                    <span className="truncate">{option}</span>
                                    <span
                                      className={cn(
                                        "w-4 h-4 rounded border flex items-center justify-center shrink-0",
                                        isSelected
                                          ? "bg-emerald-600 border-emerald-600 text-white"
                                          : "border-slate-300 bg-white"
                                      )}
                                    >
                                      {isSelected && <Check className="w-3 h-3" />}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-1 gap-2">
                          <Input
                            placeholder="Add custom service manually (e.g. Border Permit)"
                            aria-label="Manual Included Service"
                            value={newTransportInclusionInput}
                            onChange={(e) => setNewTransportInclusionInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddCustomTransportInclusion();
                              }
                            }}
                            className="h-9 bg-slate-50 border-slate-200 text-xs flex-1"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleAddCustomTransportInclusion}
                            className="h-9 px-3 text-xs font-semibold text-teal-700 border-teal-200 hover:bg-teal-50 shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5 mr-1" />
                            Add
                          </Button>
                        </div>
                      </div>

                      {(transportForm.inclusions || []).length === 0 ? (
                        <p className="text-[11px] text-slate-400 italic">
                          No included services selected. Pick from the dropdown or add one manually above.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {(transportForm.inclusions || []).map((item) => (
                            <span
                              key={item}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100"
                            >
                              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>{item}</span>
                              <button
                                type="button"
                                aria-label={`Remove ${item}`}
                                onClick={() => handleRemoveTransportInclusion(item)}
                                className="text-emerald-600/70 hover:text-rose-600 transition-colors ml-0.5"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-[11px] font-bold text-slate-600">Total Transport Cost (₹)</Label>
                        <Input
                          type="number"
                          min="0"
                          placeholder="Price in ₹"
                          value={transportForm.price || ""}
                          onChange={(e) => setTransportForm({ ...transportForm, price: parseFloat(e.target.value) || 0 })}
                          className="h-10 bg-white font-bold text-teal-800"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-bold text-slate-600">Notes / Remarks</Label>
                        <Input
                          placeholder="Chauffeur allowance, AC status, etc."
                          value={transportForm.notes}
                          onChange={(e) => setTransportForm({ ...transportForm, notes: e.target.value })}
                          className="h-10 bg-white text-xs"
                        />
                      </div>
                    </div>

                    {/* Full width Teal button matching screenshot */}
                    <Button
                      type="button"
                      onClick={handleSaveTransport}
                      className="w-full bg-teal-700 hover:bg-teal-800 text-white font-bold h-11 rounded-xl shadow-sm transition-all"
                    >
                      {editingTransportIndex !== null ? "Update Transport" : "+ Add Transport"}
                    </Button>
                  </div>

                  {/* Added Transports list */}
                  <div className="space-y-3 pt-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Added Transport ({transports.length})
                    </p>

                    {transports.length === 0 ? (
                      <div className="text-center py-6 border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs">
                        No transport added yet. Fill in the form above and click "+ Add Transport".
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {transports.map((t, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-white hover:border-teal-200 transition-all shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-slate-900">{t.vehicleType}</span>
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                                  {t.vehiclesCount || 1} Vehicle
                                </span>
                              </div>
                              <p className="text-xs text-slate-600">{t.route}</p>
                              <p className="text-[11px] text-slate-400">
                                From: {t.date || "—"}
                                {t.toDate ? ` to ${t.toDate}` : ""} · Pickup: {t.pickupTime || "—"}
                                {t.notes ? ` · ${t.notes}` : ""}
                              </p>
                              {t.inclusions && t.inclusions.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-1">
                                  {t.inclusions.map((inc, incIdx) => (
                                    <span
                                      key={incIdx}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-100"
                                    >
                                      <Check className="w-2.5 h-2.5" />
                                      {inc}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-0 border-slate-100">
                              <div className="text-right">
                                <p className="text-[10px] uppercase font-bold text-slate-400">Cost</p>
                                <p className="text-sm font-bold text-teal-800">₹{(t.price || 0).toLocaleString("en-IN")}</p>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleEditTransport(idx)}
                                  className="h-8 w-8 text-slate-500 hover:text-teal-700 hover:bg-teal-50"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleRemoveTransport(idx)}
                                  className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Card>

            {/* --- ACCORDION 1: SIGHTSEEING / ACTIVITIES --- */}
            <Card className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-sm">
              <div
                onClick={() => toggleSection("sightseeing")}
                className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">Sightseeing & Activities</h2>
                    <p className="text-xs text-slate-400">Day-wise attractions, entry tickets & tours</p>
                  </div>
                </div>
                <div className="text-slate-400">
                  {sectionsOpen.sightseeing ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {sectionsOpen.sightseeing && (
                <div className="p-4 sm:p-6 border-t border-slate-100 space-y-4">
                  {/* Add Sightseeing Form */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div className="space-y-1 sm:col-span-5">
                      <Label className="text-xs font-semibold text-slate-600">Activity / Ticket Name</Label>
                      <Input
                        placeholder="e.g. City Guided Tour / Museum Passes"
                        value={newSightseeing.title}
                        onChange={(e) => setNewSightseeing({ ...newSightseeing, title: e.target.value })}
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-3">
                      <Label className="text-xs font-semibold text-slate-600">Location / City</Label>
                      <Input
                        placeholder="City"
                        value={newSightseeing.city}
                        onChange={(e) => setNewSightseeing({ ...newSightseeing, city: e.target.value })}
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs font-semibold text-slate-600">Pax</Label>
                      <Input
                        type="number"
                        min={1}
                        placeholder="2"
                        value={newSightseeing.pax || ""}
                        onChange={(e) => setNewSightseeing({ ...newSightseeing, pax: parseInt(e.target.value) || 0 })}
                        className="h-9 bg-white text-xs font-semibold"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs font-semibold text-slate-600">Total Price (₹)</Label>
                      <Input
                        type="number"
                        placeholder="0"
                        value={newSightseeing.price || ""}
                        onChange={(e) => setNewSightseeing({ ...newSightseeing, price: parseFloat(e.target.value) || 0 })}
                        className="h-9 bg-white text-xs font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-12">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (!newSightseeing.title.trim()) return;
                          setSightseeings([...sightseeings, { ...newSightseeing, id: `s-${Date.now()}` }]);
                          setNewSightseeing({ title: "", city: destination || "", pax: parseInt(adults) || 2, price: 0, notes: "" });
                          toast.success("Activity added");
                        }}
                        className="bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-xs"
                      >
                        + Add Activity
                      </Button>
                    </div>
                  </div>

                  {/* Sightseeing List */}
                  <div className="space-y-2">
                    {sightseeings.length === 0 ? (
                      <p className="text-xs text-slate-400 italic py-1">No sightseeing or activities added yet.</p>
                    ) : (
                      sightseeings.map((s, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-2 p-3 rounded-lg border border-slate-100 bg-slate-50 text-xs">
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-800 break-words">{s.title}</p>
                            <p className="text-slate-400 break-words">
                              {[s.city, s.pax ? `${s.pax} Pax` : null, s.notes || "Included"].filter(Boolean).join(" · ")}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                            <span className="font-bold text-teal-800">₹{(s.price || 0).toLocaleString("en-IN")}</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setSightseeings(sightseeings.filter((_, i) => i !== idx))}
                              className="h-7 w-7 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </Card>

            {/* --- ACCORDION 2: FLIGHTS --- */}
            <Card className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-sm">
              <div
                onClick={() => toggleSection("flights")}
                className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
                    <Plane className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">Flights</h2>
                    <p className="text-xs text-slate-400">Flight schedules and PNR</p>
                  </div>
                </div>
                <div className="text-slate-400">
                  {sectionsOpen.flights ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {sectionsOpen.flights && (
                <div className="p-4 sm:p-6 border-t border-slate-100 space-y-4">
                  {/* Flight Form */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold text-slate-600">Airline & Flight No.</Label>
                      <Input
                        placeholder="e.g. Indigo 6E-204"
                        value={newFlight.flightNo}
                        onChange={(e) => setNewFlight({ ...newFlight, flightNo: e.target.value })}
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold text-slate-600">Departure</Label>
                      <Input
                        placeholder="Airport · Time"
                        value={newFlight.departure}
                        onChange={(e) => setNewFlight({ ...newFlight, departure: e.target.value })}
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold text-slate-600">Arrival</Label>
                      <Input
                        placeholder="Airport · Time"
                        value={newFlight.arrival}
                        onChange={(e) => setNewFlight({ ...newFlight, arrival: e.target.value })}
                        className="h-9 bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold text-slate-600">Fare in ₹</Label>
                      <Input
                        type="number"
                        placeholder="0"
                        value={newFlight.price || ""}
                        onChange={(e) => setNewFlight({ ...newFlight, price: parseFloat(e.target.value) || 0 })}
                        className="h-9 bg-white text-xs font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (!newFlight.flightNo.trim()) return;
                          setFlights([...flights, { ...newFlight, id: `f-${Date.now()}` }]);
                          setNewFlight({ airline: "", flightNo: "", date: "", departure: "", arrival: "", pnr: "", baggage: "15 kg", price: 0 });
                          toast.success("Flight added");
                        }}
                        className="bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-xs"
                      >
                        + Add Flight
                      </Button>
                    </div>
                  </div>

                  {/* Added Flights list */}
                  <div className="space-y-2">
                    {flights.length === 0 ? (
                      <p className="text-xs text-slate-400 italic py-1">No flights added yet.</p>
                    ) : (
                      flights.map((f, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-2 p-3 rounded-lg border border-slate-100 bg-slate-50 text-xs">
                          <div className="space-y-0.5 min-w-0 flex-1">
                            <p className="font-bold text-slate-800 break-words">{f.airline || "Flight"} · {f.flightNo}</p>
                            <p className="text-slate-500 flex flex-wrap items-center gap-1">
                              {f.departure} <ArrowRight className="w-3 h-3 text-slate-400 shrink-0 inline" /> {f.arrival} · {f.baggage}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                            <span className="font-bold text-teal-800">₹{(f.price || 0).toLocaleString("en-IN")}</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setFlights(flights.filter((_, i) => i !== idx))}
                              className="h-7 w-7 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </Card>

            {/* --- ACCORDION 3: CUSTOM BOOKINGS & SERVICES (BUS, TRAIN, CUSTOM ENTITIES) --- */}
            <Card className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-sm">
              <div
                onClick={() => toggleSection("services")}
                className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-slate-800">Custom Bookings & Services</h2>
                      {otherServices.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-teal-100 text-teal-800">
                          {otherServices.length} {otherServices.length === 1 ? "Item" : "Items"}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">Add custom entities like bus, train, ferry, visa, guide, activity & more</p>
                  </div>
                </div>
                <div className="text-slate-400">
                  {sectionsOpen.services ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {sectionsOpen.services && (
                <div className="p-4 sm:p-6 border-t border-slate-100 space-y-4">
                  {/* Entity form */}
                  <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    {/* Quick Preset Selector */}
                    <div>
                      <Label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
                        Quick Select or Type Custom Entity:
                      </Label>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: "Bus", icon: Bus },
                          { label: "Train", icon: Train },
                          { label: "Ferry / Boat", icon: Anchor },
                          { label: "Cruise", icon: Ship },
                          { label: "Visa Fee", icon: FileCheck },
                          { label: "Travel Insurance", icon: ShieldCheck },
                          { label: "Tour Guide", icon: UserCheck },
                          { label: "Entry Permit", icon: Ticket },
                          { label: "Custom Entity", icon: Sparkles },
                        ].map((preset) => {
                          const IconComp = preset.icon;
                          const isSelected = (customEntityForm.category || "").toLowerCase() === preset.label.toLowerCase();
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => setCustomEntityForm({ ...customEntityForm, category: preset.label })}
                              className={cn(
                                "px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5 border",
                                isSelected
                                  ? "bg-teal-700 text-white border-teal-700 font-semibold shadow-xs"
                                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                              )}
                            >
                              <IconComp className="w-3.5 h-3.5 shrink-0" />
                              <span>{preset.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold text-slate-600">Entity / Category Type</Label>
                        <Input
                          placeholder="e.g. Bus, Train, Visa, Ferry..."
                          value={customEntityForm.category || ""}
                          onChange={(e) => setCustomEntityForm({ ...customEntityForm, category: e.target.value })}
                          className="h-9 bg-white text-xs"
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <Label className="text-xs font-semibold text-slate-600">Service / Booking Name</Label>
                        <Input
                          placeholder="e.g. AC Sleeper Bus, Vande Bharat Express, Dubai Visa..."
                          value={customEntityForm.title}
                          onChange={(e) => setCustomEntityForm({ ...customEntityForm, title: e.target.value })}
                          className="h-9 bg-white text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="space-y-1 sm:col-span-2">
                        <Label className="text-xs font-semibold text-slate-600">Details / Route / PNR / Remarks</Label>
                        <Input
                          placeholder="e.g. Delhi to Manali · Seat 12,14 · Dep 08:30 PM"
                          value={customEntityForm.details || ""}
                          onChange={(e) => setCustomEntityForm({ ...customEntityForm, details: e.target.value })}
                          className="h-9 bg-white text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold text-slate-600">Date (Optional)</Label>
                        <Input
                          type="date"
                          value={customEntityForm.date || ""}
                          onChange={(e) => setCustomEntityForm({ ...customEntityForm, date: e.target.value })}
                          className="h-9 bg-white text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold text-slate-600">Qty / Pax</Label>
                        <Input
                          placeholder="e.g. 2 Tickets"
                          value={customEntityForm.quantity || ""}
                          onChange={(e) => setCustomEntityForm({ ...customEntityForm, quantity: e.target.value })}
                          className="h-9 bg-white text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                      <div className="space-y-1 sm:col-span-2">
                        <Label className="text-xs font-semibold text-slate-600">Rate / Total Cost in ₹</Label>
                        <Input
                          type="number"
                          placeholder="0"
                          value={customEntityForm.price || ""}
                          onChange={(e) =>
                            setCustomEntityForm({ ...customEntityForm, price: parseFloat(e.target.value) || 0 })
                          }
                          className="h-9 bg-white text-xs font-semibold"
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center gap-2">
                        {editingCustomIndex !== null ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                if (!customEntityForm.title.trim()) {
                                  toast.error("Please enter a service or entity name");
                                  return;
                                }
                                const updated = [...otherServices];
                                updated[editingCustomIndex] = { ...customEntityForm };
                                setOtherServices(updated);
                                setEditingCustomIndex(null);
                                setCustomEntityForm({
                                  category: "Bus",
                                  title: "",
                                  details: "",
                                  quantity: "1",
                                  date: "",
                                  price: 0,
                                  notes: "",
                                });
                                toast.success("Custom service updated");
                              }}
                              className="bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-xs"
                            >
                              Update Entity
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingCustomIndex(null);
                                setCustomEntityForm({
                                  category: "Bus",
                                  title: "",
                                  details: "",
                                  quantity: "1",
                                  date: "",
                                  price: 0,
                                  notes: "",
                                });
                              }}
                              className="text-xs"
                            >
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              if (!customEntityForm.title.trim()) {
                                toast.error("Please enter a service or entity name");
                                return;
                              }
                              setOtherServices([
                                ...otherServices,
                                { ...customEntityForm, id: `cs-${Date.now()}` },
                              ]);
                              setCustomEntityForm({
                                category: "Bus",
                                title: "",
                                details: "",
                                quantity: "1",
                                date: "",
                                price: 0,
                                notes: "",
                              });
                              toast.success("Custom entity added");
                            }}
                            className="bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-xs"
                          >
                            + Add Custom Entity
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Added Custom Services List */}
                  <div className="space-y-2">
                    {otherServices.length === 0 ? (
                      <p className="text-xs text-slate-400 italic py-1">
                        No custom bookings or entities added yet. Add buses, trains, ferries, visas, or any custom booking above.
                      </p>
                    ) : (
                      otherServices.map((cs, idx) => (
                        <div
                          key={cs.id || idx}
                          className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-white hover:border-teal-200 transition-colors text-xs"
                        >
                          <div className="space-y-1 min-w-0 flex-1 pr-1">
                            <div className="flex items-center gap-2">
                              {(() => {
                                const cat = (cs.category || "").toLowerCase();
                                const Icon = cat.includes("bus")
                                  ? Bus
                                  : cat.includes("train")
                                  ? Train
                                  : cat.includes("ferry") || cat.includes("boat")
                                  ? Anchor
                                  : cat.includes("cruise") || cat.includes("ship")
                                  ? Ship
                                  : cat.includes("visa")
                                  ? FileCheck
                                  : cat.includes("insurance")
                                  ? ShieldCheck
                                  : cat.includes("guide")
                                  ? UserCheck
                                  : cat.includes("permit") || cat.includes("ticket") || cat.includes("entry")
                                  ? Ticket
                                  : Sparkles;
                                return (
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200 uppercase tracking-wider inline-flex items-center gap-1">
                                    <Icon className="w-3 h-3 text-teal-600 shrink-0" />
                                    {cs.category || "Service"}
                                  </span>
                                );
                              })()}
                              <span className="font-bold text-slate-800 truncate">{cs.title}</span>
                            </div>
                            {(cs.details || cs.date || cs.quantity) && (
                              <p className="text-slate-500 text-[11px] truncate">
                                {cs.details}
                                {cs.date ? ` · Date: ${cs.date}` : ""}
                                {cs.quantity ? ` · Qty: ${cs.quantity}` : ""}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold text-teal-800 text-sm">
                              ₹{(Number(cs.price) || 0).toLocaleString("en-IN")}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingCustomIndex(idx);
                                setCustomEntityForm({ ...cs });
                              }}
                              className="h-7 w-7 text-slate-500 hover:text-teal-700 hover:bg-slate-100"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setOtherServices(otherServices.filter((_, i) => i !== idx));
                                if (editingCustomIndex === idx) {
                                  setEditingCustomIndex(null);
                                }
                              }}
                              className="h-7 w-7 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </Card>

            {/* --- ACCORDIONS: POLICIES --- */}
            <Card className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-sm">
              <div
                onClick={() => toggleSection("policies")}
                className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">Terms & Conditions / Policies</h2>
                    <p className="text-xs text-slate-400">Payment terms, cancellation policy & notes</p>
                  </div>
                </div>
                <div className="text-slate-400">
                  {sectionsOpen.policies ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {sectionsOpen.policies && (
                <div className="p-4 sm:p-6 border-t border-slate-100 space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-600">Client Guidelines & Instructions</Label>
                    <Textarea
                      rows={3}
                      value={clientNotes}
                      onChange={(e) => setClientNotes(e.target.value)}
                      placeholder="Enter policy terms, payment milestones, cancellation guidelines..."
                      className="text-xs rounded-xl bg-slate-50 border-slate-200 resize-none"
                    />
                  </div>
                </div>
              )}
            </Card>

            {/* --- CARD 11: QUOTATION POLICY & SETTINGS (WITHOUT AGENT PRICE) --- */}
            <Card className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-sm">
              <div
                onClick={() => toggleSection("settings")}
                className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
                    <Settings className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">Quotation Policy / Pricing</h2>
                    <p className="text-xs text-slate-400">Finalize quotation, select templates & review costs</p>
                  </div>
                </div>
                <div className="text-slate-400">
                  {sectionsOpen.settings ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {sectionsOpen.settings && (
                <div className="p-4 sm:p-6 border-t border-slate-100 space-y-6">
                  {/* Notice confirming Agent Price is NOT needed */}
                  <div className="px-3.5 py-2.5 rounded-xl bg-teal-50/60 border border-teal-100 flex items-center gap-2 text-xs text-teal-800">
                    <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>
                      Direct Transparent Pricing Mode: Calculated directly from entered hotels, transport, and tours without adding agent margin.
                    </span>
                  </div>

                  {/* Inclusions Chips */}
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Inclusions
                    </Label>
                    {inclusions.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No inclusions added yet. Add custom inclusions below.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {inclusions.map((inc, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80"
                          >
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            {inc}
                            <button
                              type="button"
                              onClick={() => setInclusions(inclusions.filter((_, idx) => idx !== i))}
                              className="hover:text-rose-600 ml-1"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    {/* Add Custom Inclusion */}
                    <div className="flex gap-2 pt-1 max-w-md">
                      <Input
                        placeholder="+ Add custom inclusion item..."
                        id="new-inclusion-input"
                        value={newInclusionInput}
                        onChange={(e) => setNewInclusionInput(e.target.value)}
                        className="h-8 text-xs bg-slate-50 border-slate-200"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddInclusion();
                          }
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleAddInclusion}
                        className="h-8 px-3 text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" />
                        Add
                      </Button>
                    </div>
                  </div>

                  {/* Exclusions Chips */}
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-rose-600" />
                      Exclusions
                    </Label>
                    {exclusions.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No exclusions added yet. Add custom exclusions below.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {exclusions.map((exc, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200/80"
                          >
                            <X className="w-3.5 h-3.5 text-rose-600" />
                            {exc}
                            <button
                              type="button"
                              onClick={() => setExclusions(exclusions.filter((_, idx) => idx !== i))}
                              className="hover:text-rose-900 ml-1"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    {/* Add Custom Exclusion */}
                    <div className="flex gap-2 pt-1 max-w-md">
                      <Input
                        placeholder="+ Add custom exclusion item..."
                        id="new-exclusion-input"
                        value={newExclusionInput}
                        onChange={(e) => setNewExclusionInput(e.target.value)}
                        className="h-8 text-xs bg-slate-50 border-slate-200"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddExclusion();
                          }
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleAddExclusion}
                        className="h-8 px-3 text-xs bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" />
                        Add
                      </Button>
                    </div>
                  </div>

                  {/* Quotation PDF Template & Color Palette matching screenshot */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Quotation PDF Theme & Accent
                      </Label>
                      <span className="text-[11px] text-slate-500">Select quotation branding color</span>
                    </div>

                    <div className="flex items-center gap-3">
                      {COLOR_THEMES.map((themeItem) => (
                        <button
                          key={themeItem.id}
                          type="button"
                          onClick={() => setSelectedTheme(themeItem.id)}
                          className={cn(
                            "w-7 h-7 rounded-full transition-all flex items-center justify-center text-white",
                            themeItem.bg,
                            selectedTheme === themeItem.id ? `ring-2 ring-offset-2 ${themeItem.ring} scale-110` : "opacity-80 hover:opacity-100"
                          )}
                          title={themeItem.name}
                        >
                          {selectedTheme === themeItem.id && <Check className="w-3.5 h-3.5" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* GST & TCS tax controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-600">GST Rate (%)</Label>
                      <select
                        value={gstRate}
                        onChange={(e) => setGstRate(parseFloat(e.target.value) || 0)}
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium"
                      >
                        <option value={5}>5% GST (Standard Tour Package)</option>
                        <option value={0}>0% (Tax Exempt / Not Applicable)</option>
                        <option value={18}>18% GST (Services)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-600">TCS Rate (%)</Label>
                      <select
                        value={tcsRate}
                        onChange={(e) => setTcsRate(parseFloat(e.target.value) || 0)}
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium"
                      >
                        <option value={0}>0% TCS (Domestic Tour)</option>
                        <option value={5}>5% TCS (Overseas Package)</option>
                        <option value={20}>20% TCS</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-600">Discount in ₹ (if any)</Label>
                      <Input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={discountAmount || ""}
                        onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                        className="h-9 text-xs bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}
            </Card>

            {/* --- FINAL PRICE BREAKDOWN SUMMARY CARD MATCHING SCREENSHOT --- */}
            <Card className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Price Breakdown</h3>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-100">
                    {rateDisplayMode === "subtotal" ? "Subtotal Only Mode" : "Full Itemized Mode"}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-100">
                    {amountMode === "manual" ? "Edit Amount Mode" : "Cal Amount Mode"}
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs sm:text-sm">
                {/* Dynamically toggle between Full Customized Breakdown vs Subtotal Only */}
                {rateDisplayMode === "full" ? (
                  <>
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Hotel Accommodation</span>
                      <span className="font-semibold text-slate-800">₹{hotelsTotal.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Transport & Transfers</span>
                      <span className="font-semibold text-slate-800">₹{transportsTotal.toLocaleString("en-IN")}</span>
                    </div>
                    {flightsTotal > 0 && (
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Flight & Airfare</span>
                        <span className="font-semibold text-slate-800">₹{flightsTotal.toLocaleString("en-IN")}</span>
                      </div>
                    )}
                    {sightseeingsTotal > 0 && (
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Sightseeing & Activities</span>
                        <span className="font-semibold text-slate-800">₹{sightseeingsTotal.toLocaleString("en-IN")}</span>
                      </div>
                    )}
                    {trainsTotal > 0 && (
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Trains & Rail Fare</span>
                        <span className="font-semibold text-slate-800">₹{trainsTotal.toLocaleString("en-IN")}</span>
                      </div>
                    )}
                    {otherServices.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-slate-100">
                        <div className="flex justify-between items-center text-slate-600 font-medium">
                          <span>Custom Services & Other ({otherServices.length})</span>
                          <span className="font-semibold text-slate-800">₹{otherTotal.toLocaleString("en-IN")}</span>
                        </div>
                        {otherServices.map((s, idx) => (
                          <div key={idx} className="flex justify-between items-center text-slate-500 pl-2 text-xs">
                            <span className="truncate max-w-[200px]">
                              {s.category ? `• [${s.category}] ` : "• "}{s.title}
                            </span>
                            <span className="font-medium text-slate-700">
                              ₹{(Number(s.price) || 0).toLocaleString("en-IN")}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-100 flex items-center justify-between text-slate-700">
                    <div>
                      <p className="text-xs font-bold text-teal-900">Consolidated Package Rate</p>
                      <p className="text-[10px] text-teal-600">All hotels, transport, flight & activities included</p>
                    </div>
                    <span className="text-sm font-black text-teal-900">₹{subTotal.toLocaleString("en-IN")}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-slate-700 font-semibold">
                  <span>Subtotal</span>
                  <span>₹{subTotal.toLocaleString("en-IN")}</span>
                </div>
                {gstAmount > 0 && (
                  <div className="flex justify-between items-center text-slate-600">
                    <span>GST ({gstRate}%)</span>
                    <span>₹{gstAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                {tcsAmount > 0 && (
                  <div className="flex justify-between items-center text-slate-600">
                    <span>TCS ({tcsRate}%)</span>
                    <span>₹{tcsAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                {discountAmount > 0 && (
                  <div className="flex justify-between items-center text-emerald-600 font-semibold">
                    <span>Discount</span>
                    <span>-₹{discountAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                {amountMode === "manual" && calculatedQuotationTotal > 0 && (
                  <div className="flex justify-between items-center text-slate-400 text-xs">
                    <span>Calculated Amount (Reference)</span>
                    <span>₹{calculatedQuotationTotal.toLocaleString("en-IN")}</span>
                  </div>
                )}
              </div>

              {/* Total Row */}
              <div className="pt-3 border-t-2 border-slate-100 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                <div>
                  <p className="text-xs uppercase font-bold text-slate-400">Total Quotation Price</p>
                  <p className="text-[11px] text-slate-400">
                    {amountMode === "manual" ? "Custom edited amount" : "Tax & services included"}
                  </p>
                </div>
                {amountMode === "manual" ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl sm:text-2xl font-black text-slate-500">₹</span>
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={manualAmount}
                      onChange={(e) => setManualAmount(e.target.value)}
                      placeholder="0"
                      aria-label="Edit Total Quotation Price"
                      className="w-36 sm:w-44 h-11 text-right text-xl sm:text-2xl font-black text-slate-900 border-teal-300 focus-visible:ring-teal-500 bg-teal-50/30 rounded-xl"
                    />
                  </div>
                ) : (
                  <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    ₹{finalQuotationTotal.toLocaleString("en-IN")}
                  </span>
                )}
              </div>

              {/* Mode Switches: Subtotal/Full Rate + Cal Amount/Edit Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
                {/* Switch between Only Show Subtotal and Full Customized Rate */}
                <div className="h-12 rounded-xl bg-slate-50 border border-slate-200 px-3.5 flex items-center justify-between gap-2 shadow-sm">
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-bold text-slate-800 truncate">
                      {rateDisplayMode === "subtotal" ? "Only Show Subtotal" : "Full Customized Rate"}
                    </span>
                    <span className="text-[10px] text-slate-400 truncate">
                      {rateDisplayMode === "subtotal"
                        ? "Only show package subtotal"
                        : "Show hotel, transport, flight, airfare"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={cn(
                        "text-[10px] font-bold uppercase tracking-wider hidden sm:inline",
                        rateDisplayMode === "subtotal" ? "text-teal-700 font-black" : "text-slate-400"
                      )}
                    >
                      Subtotal
                    </span>
                    <Switch
                      checked={rateDisplayMode === "full"}
                      onCheckedChange={(checked) => setRateDisplayMode(checked ? "full" : "subtotal")}
                      aria-label="Toggle subtotal or full customized rate"
                    />
                    <span
                      className={cn(
                        "text-[10px] font-bold uppercase tracking-wider hidden sm:inline",
                        rateDisplayMode === "full" ? "text-teal-700 font-black" : "text-slate-400"
                      )}
                    >
                      Full Rate
                    </span>
                  </div>
                </div>

                {/* Switch between Calculated Amount and Edited Amount */}
                <div className="h-12 rounded-xl bg-slate-50 border border-slate-200 px-3.5 flex items-center justify-between gap-2 shadow-sm">
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-bold text-slate-800 truncate">
                      {amountMode === "manual" ? "Edit Amount" : "Cal Amount"}
                    </span>
                    <span className="text-[10px] text-slate-400 truncate">
                      {amountMode === "manual"
                        ? "Enter custom quotation total"
                        : "Auto-calculated from services"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={cn(
                        "text-[10px] font-bold uppercase tracking-wider hidden sm:inline",
                        amountMode === "calculated" ? "text-teal-700 font-black" : "text-slate-400"
                      )}
                    >
                      Cal Amount
                    </span>
                    <Switch
                      checked={amountMode === "manual"}
                      onCheckedChange={handleToggleAmountMode}
                      aria-label="Toggle Cal Amount or Edit Amount"
                    />
                    <span
                      className={cn(
                        "text-[10px] font-bold uppercase tracking-wider hidden sm:inline",
                        amountMode === "manual" ? "text-teal-700 font-black" : "text-slate-400"
                      )}
                    >
                      Edit Amount
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons: Send to Customer + Quick Save Button */}
              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={() => setShowShareModal(true)}
                  className="flex-1 bg-teal-800 hover:bg-teal-900 text-white font-bold h-12 rounded-xl gap-2 shadow-sm"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Send to Customer</span>
                </Button>
                <Button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  title="Save Quotation"
                  variant="outline"
                  className="h-12 w-12 rounded-xl border-slate-200 text-slate-700 hover:bg-teal-50 hover:text-teal-800 hover:border-teal-300 shrink-0 p-0 flex items-center justify-center transition-all"
                >
                  <Save className="w-4 h-4" />
                </Button>
              </div>

              <div className="flex items-center justify-center pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={generatePDF}
                  disabled={isGenerating}
                  className="text-xs text-teal-700 hover:text-teal-800 font-semibold gap-1.5"
                >
                  {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span>{isGenerating ? (generatingProgress || "Generating PDF…") : "Download Quotation PDF Directly"}</span>
                </Button>
              </div>
            </Card>
          </div>
        </div>

        {/* --- HIDDEN PDF RENDER ELEMENT (Mounted at 0,0 with fixed 794px / 210mm dimensions to guarantee desktop A4 calculation on mobile) --- */}
        <div
          className="fixed pointer-events-none"
          style={{
            left: "-12000px",
            top: 0,
            width: "794px",
            minWidth: "794px",
            maxWidth: "794px",
            height: "auto",
            boxSizing: "border-box",
            opacity: 1,
            visibility: "visible",
            zIndex: -1,
          }}
          aria-hidden
        >
          <div ref={pdfRef} style={{ width: "794px", minWidth: "794px", maxWidth: "794px", boxSizing: "border-box" }}>
            <ItineraryPdfDocument data={pdfData} user={user} />
          </div>
        </div>
      </div>

      {/* --- MODAL 1: PREVIEW QUOTATION MODAL (PORTALED FULL SCREEN) --- */}
      {showPreview && (
        <div className="fixed inset-0 z-[10005] bg-slate-950/95 flex flex-col w-screen h-screen overflow-hidden force-light">
          {/* Preview Toolbar */}
          <div className="shrink-0 h-14 px-4 sm:px-6 flex items-center justify-between border-b border-white/10 bg-slate-900/90 backdrop-blur-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
                <Eye className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-white text-sm font-semibold truncate flex items-center gap-2">
                  <span>Preview: {tripTitle || "Quotation"}</span>
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {clientName ? `Client: ${clientName}` : "Custom Quotation"} • {duration}
                </p>
              </div>
            </div>

            {/* Center: Zoom Controls */}
            <div className="flex items-center gap-1.5 bg-slate-800/90 rounded-xl p-1 border border-white/10 text-white">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setPreviewZoom((z) => Math.max(40, z - 10))}
                className="h-7 w-7 p-0 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg"
                title="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </Button>
              <button
                onClick={() => setPreviewZoom(85)}
                className="text-xs font-mono px-2 py-0.5 text-slate-300 hover:text-white rounded hover:bg-white/10 transition-colors"
                title="Click to reset zoom"
              >
                {previewZoom}%
              </button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setPreviewZoom((z) => Math.min(150, z + 10))}
                className="h-7 w-7 p-0 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </Button>
              <div className="h-4 w-px bg-white/15 mx-0.5" />
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  const containerW = typeof window !== "undefined" ? window.innerWidth : 1024;
                  if (containerW < 640) setPreviewZoom(Math.max(35, Math.floor(((containerW - 32) / 794) * 100)));
                  else if (containerW < 1024) setPreviewZoom(75);
                  else setPreviewZoom(95);
                }}
                className="h-7 px-2 text-[11px] text-slate-300 hover:text-white hover:bg-white/10 rounded-lg gap-1"
                title="Fit to screen"
              >
                <Maximize2 className="w-3 h-3" />
                <span className="hidden sm:inline">Fit</span>
              </Button>
            </div>

            {/* Center-Right: Live Luxury Theme Switcher */}
            <div className="hidden lg:flex items-center gap-1.5 bg-slate-800/90 rounded-xl px-2.5 py-1 border border-white/10 text-white">
              <span className="text-[10px] uppercase font-bold text-slate-400 mr-0.5">Palette</span>
              {COLOR_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTheme(t.id)}
                  title={`${t.name} Palette`}
                  className={`w-5 h-5 rounded-full transition-all cursor-pointer ${t.bg} ${
                    selectedTheme === t.id ? "ring-2 ring-white scale-110 shadow-md" : "opacity-60 hover:opacity-100"
                  }`}
                />
              ))}
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={generatePDF}
                disabled={isGenerating}
                className="bg-teal-600 hover:bg-teal-700 text-white gap-1.5 h-9 rounded-xl text-xs font-semibold px-3.5 shadow-sm shadow-teal-900/30"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span className="hidden sm:inline">{generatingProgress || "Generating…"}</span>
                    <span className="sm:hidden">Saving…</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </>
                )}
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={handleWhatsAppShare}
                disabled={isGenerating}
                className="hidden md:flex border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300 h-9 rounded-xl text-xs gap-1.5 font-medium"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowPreview(false)}
                className="border-white/15 text-white hover:bg-white/10 h-9 w-9 p-0 rounded-xl"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Full Screen Scroll Area */}
          <div className="flex-1 w-full overflow-auto bg-slate-950 p-4 sm:p-8 flex justify-center custom-scrollbar">
            <div 
              className="transition-transform duration-150 origin-top flex flex-col items-center"
              style={{
                transform: `scale(${previewZoom / 100})`,
                transformOrigin: "top center",
                marginBottom: `${(previewZoom / 100) * 80}px`,
              }}
            >
              <ItineraryPdfDocument data={pdfData} user={user} />
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 2: SEND TO CUSTOMER MODAL --- */}
      {showShareModal && (
        <div className="fixed inset-0 z-[10006] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 force-light">
          <Card className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <Share2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Send Quotation</h3>
                  <p className="text-xs text-slate-400">{clientName ? `Share with ${clientName}` : "Share quotation"}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowShareModal(false)}
                className="h-8 w-8 text-slate-400"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between font-bold text-slate-800">
                <span>{tripTitle || "Custom Itinerary"}</span>
                <span className="text-teal-700">₹{finalQuotationTotal.toLocaleString("en-IN")}</span>
              </div>
              <p className="text-slate-500">Recipient: {clientName || "Client"} ({clientPhone || clientEmail || "No contact specified"})</p>
              <div className="pt-1 text-[11px] text-teal-700 font-semibold flex flex-wrap gap-x-2 gap-y-0.5">
                <span>Rate Mode: {rateDisplayMode === "subtotal" ? "Subtotal Only (Lump sum)" : "Full Itemized Breakdown"}</span>
                <span>·</span>
                <span>Amount Mode: {amountMode === "manual" ? "Edited Amount (Custom)" : "Calculated Amount"}</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <Button
                type="button"
                onClick={() => {
                  handleWhatsAppShare();
                  setShowShareModal(false);
                }}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-11 rounded-xl gap-2 shadow-sm"
              >
                <MessageCircle className="w-4 h-4 fill-white" />
                <span>Send via WhatsApp (with PDF)</span>
              </Button>

              <Button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(getShareText());
                  toast.success("Quotation text copied to clipboard!");
                  setShowShareModal(false);
                }}
                variant="ghost"
                className="w-full text-xs text-slate-600 hover:bg-slate-100 h-10 rounded-xl"
              >
                Copy Quotation Message
              </Button>
            </div>
          </Card>
        </div>
      )}
        </>,
        document.body
      )}
    </>
  );
}
