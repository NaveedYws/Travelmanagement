import React, { useState, useEffect, useMemo } from "react";
import {
  SavedQuotation,
  QuotationLeadStatus,
} from "@/lib/types";
import {
  getLeadBoardQuotations,
  fetchQuotationsFromDb,
  updateQuotationStatus,
  deleteQuotation,
  QUOTATIONS_UPDATED_EVENT,
} from "@/lib/quotationStorage";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Kanban,
  Table as TableIcon,
  Search,
  Filter,
  FileText,
  Calendar,
  IndianRupee,
  MessageCircle,
  Phone,
  Mail,
  MapPin,
  Trash2,
  ExternalLink,
  ChevronRight,
  Sparkles,
  TrendingUp,
  Clock,
  CheckCircle2,
  CheckCheck,
  AlertCircle,
  PauseCircle,
  XCircle,
  Users,
  Plus,
  ArrowUpDown,
  Building,
  Plane,
  CreditCard,
  Info,
  MoreHorizontal,
  Eye,
  X,
} from "lucide-react";
import { format, startOfDay, endOfDay, subDays } from "date-fns";
import { DateRange } from "react-day-picker";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ItineraryMaker } from "./ItineraryMaker";

export const LEAD_STATUS_OPTIONS: QuotationLeadStatus[] = [
  "In Progress",
  "Hold",
  "Converted",
  "Active",
  "Completed",
  "Canceled",
];

export const LEAD_STATUS_CONFIG: Record<
  string,
  {
    label: string;
    bg: string;
    text: string;
    border: string;
    dot: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  Qualified: {
    label: "Qualified",
    bg: "bg-blue-50 dark:bg-blue-950/60",
    text: "text-blue-700 dark:text-blue-300",
    border: "border-blue-200 dark:border-blue-800",
    dot: "bg-blue-500",
    icon: Sparkles,
  },
  "In Progress": {
    label: "In Progress",
    bg: "bg-blue-50 dark:bg-blue-950/60",
    text: "text-blue-700 dark:text-blue-300",
    border: "border-blue-200 dark:border-blue-800",
    dot: "bg-blue-500",
    icon: Clock,
  },
  Hold: {
    label: "Hold",
    bg: "bg-amber-50 dark:bg-amber-950/60",
    text: "text-amber-700 dark:text-amber-300",
    border: "border-amber-200 dark:border-amber-800",
    dot: "bg-amber-500",
    icon: PauseCircle,
  },
  Converted: {
    label: "Converted",
    bg: "bg-emerald-50 dark:bg-emerald-950/60",
    text: "text-emerald-700 dark:text-emerald-300",
    border: "border-emerald-200 dark:border-emerald-800",
    dot: "bg-emerald-500",
    icon: CheckCircle2,
  },
  Active: {
    label: "Active",
    bg: "bg-sky-50 dark:bg-sky-950/60",
    text: "text-sky-700 dark:text-sky-300",
    border: "border-sky-200 dark:border-sky-800",
    dot: "bg-sky-500",
    icon: Sparkles,
  },
  Completed: {
    label: "Completed",
    bg: "bg-indigo-50 dark:bg-indigo-950/60",
    text: "text-indigo-700 dark:text-indigo-300",
    border: "border-indigo-200 dark:border-indigo-800",
    dot: "bg-indigo-500",
    icon: CheckCheck,
  },
  Canceled: {
    label: "Canceled",
    bg: "bg-rose-50 dark:bg-rose-950/60",
    text: "text-rose-700 dark:text-rose-300",
    border: "border-rose-200 dark:border-rose-800",
    dot: "bg-rose-500",
    icon: XCircle,
  },
  Cancel: {
    label: "Canceled",
    bg: "bg-rose-50 dark:bg-rose-950/60",
    text: "text-rose-700 dark:text-rose-300",
    border: "border-rose-200 dark:border-rose-800",
    dot: "bg-rose-500",
    icon: XCircle,
  },
};

const CUSTOM_STAGES_STORAGE_KEY = "lead_board_custom_stages";

export interface BoardStageDef {
  id: string;
  title: string;
  info: string;
  emptyTitle: string;
  emptyDescription: string;
  checkedIllustration?: boolean;
  isCustom?: boolean;
}

export const DEFAULT_BOARD_STAGES: BoardStageDef[] = [
  {
    id: "Qualified",
    title: "Qualified",
    info: "Move leads to this stage if they have a strong interest in your package or quotation.",
    emptyTitle: "No Qualified leads",
    emptyDescription: "Move leads to this stage if they have a strong interest in your package.",
    checkedIllustration: false,
  },
  {
    id: "Converted",
    title: "Converted",
    info: "Move leads to this stage if they have made an agreement or confirmed their booking.",
    emptyTitle: "No Converted leads",
    emptyDescription: "Move leads to this stage if they have made an agreement or booking.",
    checkedIllustration: true,
  },
  {
    id: "Active",
    title: "Active",
    info: "Move leads to this stage when trip bookings and itinerary preparations are active.",
    emptyTitle: "No Active leads",
    emptyDescription: "Move leads to this stage when travel preparations or bookings are active.",
    checkedIllustration: true,
  },
  {
    id: "Completed",
    title: "Completed",
    info: "Move leads to this stage once the traveler has completed their trip.",
    emptyTitle: "No Completed leads",
    emptyDescription: "Move leads to this stage once the traveler has completed their trip.",
    checkedIllustration: true,
  },
];

function getStatusConfigSafe(status: string) {
  return (
    LEAD_STATUS_CONFIG[status] || {
      label: status,
      bg: "bg-violet-50 dark:bg-violet-950/60",
      text: "text-violet-700 dark:text-violet-300",
      border: "border-violet-200 dark:border-violet-800",
      dot: "bg-violet-500",
      icon: Sparkles,
    }
  );
}

function StageEmptyIllustration({ checked = false }: { checked?: boolean }) {
  return (
    <svg
      viewBox="0 0 180 120"
      className="w-36 h-24 mx-auto mb-3 select-none"
      fill="none"
      aria-hidden="true"
    >
      {/* Top small gray card */}
      <rect x="44" y="10" width="92" height="22" rx="6" fill="#E2E8F0" />
      <circle cx="56" cy="21" r="6" fill="#FFFFFF" />
      <rect x="68" y="16" width="38" height="4" rx="2" fill="#CBD5E1" />
      <rect x="68" y="23" width="22" height="3" rx="1.5" fill="#CBD5E1" />

      {/* Middle highlighted blue card */}
      <rect
        x="22"
        y="38"
        width="136"
        height="38"
        rx="10"
        fill="url(#stageCardGrad)"
        stroke="#93C5FD"
        strokeWidth="1"
      />
      <circle cx="42" cy="57" r="10" fill="#FFFFFF" />
      <rect x="60" y="49" width="54" height="6" rx="3" fill="#CBD5E1" />
      <rect x="60" y="60" width="26" height="5" rx="2.5" fill="#1D4ED8" />

      {/* Optional check badge on top-right of blue card */}
      {checked && (
        <g>
          <circle cx="146" cy="40" r="11" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.5" />
          <path
            d="M141 40.5L144.5 44L151.5 36.5"
            stroke="#1D4ED8"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Bottom small gray card */}
      <rect x="44" y="84" width="92" height="22" rx="6" fill="#E2E8F0" />
      <circle cx="56" cy="95" r="6" fill="#FFFFFF" />
      <rect x="68" y="90" width="38" height="4" rx="2" fill="#CBD5E1" />
      <rect x="68" y="97" width="22" height="3" rx="1.5" fill="#CBD5E1" />

      <defs>
        <linearGradient id="stageCardGrad" x1="22" y1="38" x2="158" y2="76" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EFF6FF" />
          <stop offset="1" stopColor="#BFDBFE" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function CustomStageIllustration() {
  return (
    <svg
      viewBox="0 0 180 124"
      className="w-36 h-24 mx-auto mb-3 select-none"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="38"
        y="12"
        width="104"
        height="88"
        rx="4"
        fill="#FFFFFF"
        stroke="#60A5FA"
        strokeWidth="1.4"
      />
      {/* Top card inside */}
      <rect x="48" y="20" width="84" height="22" rx="6" fill="#DBEAFE" />
      <circle cx="60" cy="31" r="6" fill="#FFFFFF" />
      <rect x="72" y="26" width="34" height="4" rx="2" fill="#93C5FD" />
      <rect x="72" y="33" width="16" height="3.5" rx="1.75" fill="#1D4ED8" />

      {/* Middle card inside */}
      <rect x="48" y="46" width="84" height="22" rx="6" fill="#DBEAFE" />
      <circle cx="60" cy="57" r="6" fill="#FFFFFF" />
      <rect x="72" y="52" width="34" height="4" rx="2" fill="#93C5FD" />
      <rect x="72" y="59" width="16" height="3.5" rx="1.75" fill="#1D4ED8" />

      {/* Bottom slightly offset card */}
      <rect x="42" y="74" width="90" height="22" rx="6" fill="#BFDBFE" stroke="#93C5FD" strokeWidth="1" />
      <circle cx="55" cy="85" r="6" fill="#FFFFFF" />
      <rect x="67" y="80" width="36" height="4" rx="2" fill="#93C5FD" />
      <rect x="67" y="87" width="18" height="3.5" rx="1.75" fill="#1D4ED8" />

      {/* Cursor arrow */}
      <path
        d="M132 82L139 109L145 100L156 98L132 82Z"
        fill="#475569"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface LeadBoardProps {
  onOpenQuotation?: (quotation: SavedQuotation) => void;
  onGoToPayments?: () => void;
}

export const LEAD_BOARD_PIPELINE_STATUSES: QuotationLeadStatus[] = [
  "Qualified",
  "Converted",
  "Active",
  "Completed",
  "Canceled",
];

export type LeadDateFilter = "all" | "today" | "yesterday" | "last7days" | "custom";

function getLeadDate(lead: SavedQuotation): Date | null {
  const raw = lead.createdAt || lead.updatedAt || lead.quotationDate;
  if (!raw) return null;
  const parsed = new Date(raw);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export function LeadBoard({ onOpenQuotation, onGoToPayments }: LeadBoardProps) {
  const [quotations, setQuotations] = useState<SavedQuotation[]>(() => getLeadBoardQuotations());
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<LeadDateFilter>("all");
  const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "board">("board");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "amount_desc" | "amount_asc" | "name">("newest");
  const [selectedLead, setSelectedLead] = useState<SavedQuotation | null>(null);
  const [leadPendingDelete, setLeadPendingDelete] = useState<SavedQuotation | null>(null);
  const [customStages, setCustomStages] = useState<BoardStageDef[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_STAGES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [addStageOpen, setAddStageOpen] = useState(false);
  const [newStageName, setNewStageName] = useState("");
  const [newStageDesc, setNewStageDesc] = useState("");
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);

  const boardStages = useMemo(
    () => [...DEFAULT_BOARD_STAGES, ...customStages],
    [customStages]
  );

  const allStatusOptions = useMemo(() => {
    const combined: string[] = [
      ...LEAD_BOARD_PIPELINE_STATUSES,
      ...customStages.map((s) => s.title),
    ];
    return Array.from(new Set(combined));
  }, [customStages]);

  const handleCreateCustomStage = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStageName.trim();
    if (!trimmed) {
      toast.error("Please enter a stage name");
      return;
    }
    const exists = boardStages.some(
      (s) => s.title.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      toast.error(`Stage "${trimmed}" already exists`);
      return;
    }

    const newStage: BoardStageDef = {
      id: trimmed,
      title: trimmed,
      info: newStageDesc.trim() || `Custom pipeline stage: ${trimmed}.`,
      emptyTitle: `No ${trimmed} leads`,
      emptyDescription:
        newStageDesc.trim() ||
        `Move leads to ${trimmed} to track them at this stage.`,
      checkedIllustration: false,
      isCustom: true,
    };

    const updated = [...customStages, newStage];
    setCustomStages(updated);
    try {
      localStorage.setItem(CUSTOM_STAGES_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    setNewStageName("");
    setNewStageDesc("");
    setAddStageOpen(false);
    toast.success(`Custom stage "${trimmed}" added`);
  };

  const handleDeleteCustomStage = (stageId: string) => {
    const updated = customStages.filter((s) => s.id !== stageId);
    setCustomStages(updated);
    try {
      localStorage.setItem(CUSTOM_STAGES_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    // Move any leads on deleted custom stage back to Qualified
    quotations.forEach((q) => {
      if (q.status === stageId) {
        updateQuotationStatus(q.id, "Qualified");
      }
    });
    setQuotations(getLeadBoardQuotations());
    toast.success(`Stage "${stageId}" removed`);
  };

  // Sync with Database & localStorage & custom quotation events
  useEffect(() => {
    fetchQuotationsFromDb().catch(() => {});
  }, []);

  useEffect(() => {
    const handleUpdate = () => {
      setQuotations(getLeadBoardQuotations());
    };
    handleUpdate();
    window.addEventListener(QUOTATIONS_UPDATED_EVENT, handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener(QUOTATIONS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  // Update Status handler with dropdown
  const handleStatusChange = (id: string, newStatus: QuotationLeadStatus) => {
    const lead = quotations.find((q) => q.id === id);
    const updated = updateQuotationStatus(id, newStatus);
    if (updated) {
      setQuotations(getLeadBoardQuotations());
      if (selectedLead?.id === id) {
        setSelectedLead((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      toast.success(
        `Status for "${lead?.clientName || "Lead"}" updated to ${newStatus}`
      );
    }
  };

  // Delete lead handler (opens AlertDialog confirmation modal)
  const handleDeleteLead = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const lead = quotations.find((q) => q.id === id);
    if (lead) {
      setLeadPendingDelete(lead);
    }
  };

  const confirmDeleteLead = () => {
    if (!leadPendingDelete) return;
    const id = leadPendingDelete.id;
    deleteQuotation(id);
    setQuotations((prev) => prev.filter((q) => q.id !== id));
    if (selectedLead?.id === id) setSelectedLead(null);
    setLeadPendingDelete(null);
    toast.success("Lead quotation removed");
  };

  // Date-filtered quotations (used by KPI cards, status pill counts, and board/table)
  const dateFilteredQuotations = useMemo(() => {
    if (dateFilter === "all") return quotations;

    const now = new Date();
    let rangeStart: Date | null = null;
    let rangeEnd: Date | null = null;

    if (dateFilter === "today") {
      rangeStart = startOfDay(now);
      rangeEnd = endOfDay(now);
    } else if (dateFilter === "yesterday") {
      const yest = subDays(now, 1);
      rangeStart = startOfDay(yest);
      rangeEnd = endOfDay(yest);
    } else if (dateFilter === "last7days") {
      rangeStart = startOfDay(subDays(now, 6));
      rangeEnd = endOfDay(now);
    } else if (dateFilter === "custom" && customDateRange?.from) {
      rangeStart = startOfDay(customDateRange.from);
      rangeEnd = endOfDay(customDateRange.to || customDateRange.from);
    }

    if (!rangeStart || !rangeEnd) return quotations;

    return quotations.filter((q) => {
      const d = getLeadDate(q);
      if (!d) return false;
      return d >= rangeStart! && d <= rangeEnd!;
    });
  }, [quotations, dateFilter, customDateRange]);

  // KPI Metrics Calculation
  const metrics = useMemo(() => {
    const total = dateFilteredQuotations.length;
    const totalValue = dateFilteredQuotations.reduce((acc, q) => acc + (Number(q.finalQuotationTotal) || 0), 0);
    const qualifiedCount = dateFilteredQuotations.filter((q) => q.status === "Qualified").length;
    const convertedCount = dateFilteredQuotations.filter((q) => q.status === "Converted").length;
    const activeCount = dateFilteredQuotations.filter((q) => q.status === "Active").length;
    const completedCount = dateFilteredQuotations.filter((q) => q.status === "Completed").length;
    const cancelCount = dateFilteredQuotations.filter((q) => q.status === "Canceled" || q.status === "Cancel").length;

    const conversionRate = total > 0 ? Math.round((convertedCount / total) * 100) : 0;
    const convertedValue = dateFilteredQuotations
      .filter((q) => q.status === "Converted" || q.status === "Completed")
      .reduce((acc, q) => acc + (Number(q.finalQuotationTotal) || 0), 0);

    return {
      total,
      totalValue,
      qualifiedCount,
      convertedCount,
      activeCount,
      completedCount,
      cancelCount,
      conversionRate,
      convertedValue,
    };
  }, [dateFilteredQuotations]);

  // Filter & Search
  const filteredQuotations = useMemo(() => {
    return dateFilteredQuotations
      .filter((q) => {
        // Status filter
        const currentStatus = (q.status as QuotationLeadStatus) || "In Progress";
        if (statusFilter !== "all") {
          if (statusFilter === "Canceled") {
            if (currentStatus !== "Canceled" && currentStatus !== "Cancel") return false;
          } else if (currentStatus !== statusFilter) {
            return false;
          }
        }

        // Search query
        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase();
          const matchName = (q.clientName || "").toLowerCase().includes(query);
          const matchTitle = (q.tripTitle || "").toLowerCase().includes(query);
          const matchDest = (q.destination || "").toLowerCase().includes(query);
          const matchRef = (q.quotationRef || "").toLowerCase().includes(query);
          const matchPhone = (q.clientPhone || "").toLowerCase().includes(query);
          const matchEmail = (q.clientEmail || "").toLowerCase().includes(query);
          if (!matchName && !matchTitle && !matchDest && !matchRef && !matchPhone && !matchEmail) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "newest") {
          const tA = new Date(a.updatedAt || a.createdAt || 0).getTime();
          const tB = new Date(b.updatedAt || b.createdAt || 0).getTime();
          return tB - tA;
        }
        if (sortBy === "oldest") {
          const tA = new Date(a.createdAt || 0).getTime();
          const tB = new Date(b.createdAt || 0).getTime();
          return tA - tB;
        }
        if (sortBy === "amount_desc") {
          return (Number(b.finalQuotationTotal) || 0) - (Number(a.finalQuotationTotal) || 0);
        }
        if (sortBy === "amount_asc") {
          return (Number(a.finalQuotationTotal) || 0) - (Number(b.finalQuotationTotal) || 0);
        }
        if (sortBy === "name") {
          return (a.clientName || "").localeCompare(b.clientName || "");
        }
        return 0;
      });
  }, [dateFilteredQuotations, searchQuery, statusFilter, sortBy]);

  // Format date helper
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "N/A";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  // WhatsApp link helper
  const getWhatsAppLink = (lead: SavedQuotation) => {
    const phone = (lead.clientPhone || "").replace(/[^0-9]/g, "");
    const name = lead.clientName || "Valued Client";
    const title = lead.tripTitle || lead.destination || "Tour Package";
    const amount = Number(lead.finalQuotationTotal) || 0;
    const text = encodeURIComponent(
      `Hello ${name}, thank you for your interest in our ${title} quotation${amount > 0 ? ` (Quoted: ₹${amount.toLocaleString("en-IN")})` : ""}. Please let us know if you have any questions or would like to proceed with the booking!`
    );
    return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
  };

  return (
    <div className="space-y-6 sm:space-y-7 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/60 flex items-center justify-center shadow-xs">
              <Kanban className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                Lead Board
                <Badge variant="secondary" className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  {quotations.length} {quotations.length === 1 ? "Quotation" : "Quotations"}
                </Badge>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Manage clients from generated quotations, quoted amounts, and real-time lead pipeline statuses
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700">
            <button
              onClick={() => setViewMode("table")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                viewMode === "table"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
              )}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              onClick={() => setViewMode("board")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                viewMode === "board"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
              )}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Board</span>
            </button>
          </div>

          {/* View Payments Button */}
          {onGoToPayments && (
            <Button
              variant="outline"
              size="sm"
              onClick={onGoToPayments}
              className="h-9 px-3.5 rounded-xl text-xs font-semibold gap-1.5 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shadow-xs"
            >
              <CreditCard className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Payment Details ({metrics.convertedCount})</span>
            </Button>
          )}

          {/* Create Quotation Button */}
          <ItineraryMaker
            trigger={
              <button className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold gap-2 shadow-md shadow-blue-500/20 transition-all flex items-center cursor-pointer">
                <Plus className="w-4 h-4" />
                <span>Create Quotation</span>
              </button>
            }
          />
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Pipeline Value */}
        <div
          onClick={() => setStatusFilter("all")}
          className={cn(
            "bg-white dark:bg-[#0e131f] p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.03)] cursor-pointer hover:border-blue-300 dark:hover:border-blue-700 transition-all col-span-2 sm:col-span-1",
            statusFilter === "all" && "ring-2 ring-blue-500"
          )}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Value</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <IndianRupee className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight tabular-nums">
            ₹{metrics.totalValue.toLocaleString("en-IN")}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {metrics.total} leads
          </p>
        </div>

        {/* 1. Qualified */}
        <div
          onClick={() => setStatusFilter("Qualified")}
          className={cn(
            "bg-white dark:bg-[#0e131f] p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.03)] cursor-pointer hover:border-blue-300 dark:hover:border-blue-700 transition-all",
            statusFilter === "Qualified" && "ring-2 ring-blue-500"
          )}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">1. Qualified</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight tabular-nums">
            {metrics.qualifiedCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Ready for conversion</p>
        </div>

        {/* 2. Converted */}
        <div
          onClick={() => setStatusFilter("Converted")}
          className={cn(
            "bg-white dark:bg-[#0e131f] p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.03)] cursor-pointer hover:border-blue-300 dark:hover:border-blue-700 transition-all",
            statusFilter === "Converted" && "ring-2 ring-blue-500"
          )}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">2. Converted</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight tabular-nums">
            {metrics.convertedCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {metrics.conversionRate}% conversion
          </p>
        </div>

        {/* 3. Active */}
        <div
          onClick={() => setStatusFilter("Active")}
          className={cn(
            "bg-white dark:bg-[#0e131f] p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.03)] cursor-pointer hover:border-blue-300 dark:hover:border-blue-700 transition-all",
            statusFilter === "Active" && "ring-2 ring-blue-500"
          )}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">3. Active</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight tabular-nums">
            {metrics.activeCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Actively engaged</p>
        </div>

        {/* 4. Completed */}
        <div
          onClick={() => setStatusFilter("Completed")}
          className={cn(
            "bg-white dark:bg-[#0e131f] p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.03)] cursor-pointer hover:border-blue-300 dark:hover:border-blue-700 transition-all",
            statusFilter === "Completed" && "ring-2 ring-blue-500"
          )}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">4. Completed</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <CheckCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight tabular-nums">
            {metrics.completedCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Trip concluded</p>
        </div>

        {/* 5. Canceled */}
        <div
          onClick={() => setStatusFilter("Canceled")}
          className={cn(
            "bg-white dark:bg-[#0e131f] p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.03)] cursor-pointer hover:border-blue-300 dark:hover:border-blue-700 transition-all",
            statusFilter === "Canceled" && "ring-2 ring-blue-500"
          )}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">5. Canceled</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <XCircle className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight tabular-nums">
            {metrics.cancelCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Canceled / dropped</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#0e131f] p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search leads by client name, trip title, destination, phone, quotation ref..."
              className="pl-9 h-9 text-xs rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <button
              onClick={() => setStatusFilter("all")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-all cursor-pointer",
                statusFilter === "all"
                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
              )}
            >
              All ({dateFilteredQuotations.length})
            </button>
            {allStatusOptions.map((st) => {
              const count = dateFilteredQuotations.filter((q) => {
                const s = (q.status as QuotationLeadStatus) || "Qualified";
                if (st === "Canceled") return s === "Canceled" || s === "Cancel";
                return s === st;
              }).length;
              const cfg = getStatusConfigSafe(st);
              const isSelected = statusFilter === st;
              return (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-all cursor-pointer flex items-center gap-1.5",
                    isSelected
                      ? cn(cfg.bg, cfg.text, cfg.border, "border shadow-xs")
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                  )}
                >
                  <span className={cn("w-1.5 h-1.5 rounded-full", cfg.dot)} />
                  <span>{st}</span>
                  <span className="text-[10px] opacity-75 font-mono">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Sort Selector */}
          <div className="shrink-0 flex items-center gap-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <Select value={sortBy} onValueChange={(val: any) => setSortBy(val)}>
              <SelectTrigger className="h-9 text-xs w-[170px] rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
                <SelectItem value="amount_desc">Amount: High to Low</SelectItem>
                <SelectItem value="amount_asc">Amount: Low to High</SelectItem>
                <SelectItem value="name">Client Name (A-Z)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Date Filter Bar: All Dates, Today, Yesterday, Last 7 Days & Calendar Picker */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Lead date filters">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1 mr-1">
              <Calendar className="w-3.5 h-3.5 text-blue-500" />
              <span>Date:</span>
            </span>

            {(
              [
                { id: "all", label: "All Dates" },
                { id: "today", label: "Today" },
                { id: "yesterday", label: "Yesterday" },
                { id: "last7days", label: "Last 7 Days" },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setDateFilter(preset.id);
                  setCustomDateRange(undefined);
                }}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  dateFilter === preset.id
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                )}
              >
                {preset.label}
              </button>
            ))}

            {/* Calendar Custom Date / Range Picker */}
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 border",
                    dateFilter === "custom" && customDateRange?.from
                      ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800 shadow-xs"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  )}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>
                    {dateFilter === "custom" && customDateRange?.from
                      ? customDateRange.to &&
                        customDateRange.to.toDateString() !== customDateRange.from.toDateString()
                        ? `${format(customDateRange.from, "dd MMM")} – ${format(customDateRange.to, "dd MMM yyyy")}`
                        : format(customDateRange.from, "dd MMM yyyy")
                      : "Calendar"}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarPicker
                  mode="range"
                  selected={customDateRange}
                  onSelect={(range) => {
                    setCustomDateRange(range);
                    if (range?.from) {
                      setDateFilter("custom");
                    } else {
                      setDateFilter("all");
                    }
                  }}
                  numberOfMonths={1}
                  initialFocus
                />
                <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">
                    {customDateRange?.from
                      ? customDateRange.to &&
                        customDateRange.to.toDateString() !== customDateRange.from.toDateString()
                        ? `${format(customDateRange.from, "dd MMM")} – ${format(customDateRange.to, "dd MMM yyyy")}`
                        : format(customDateRange.from, "dd MMM yyyy")
                      : "Pick a date or range"}
                  </span>
                  {customDateRange?.from && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomDateRange(undefined);
                        setDateFilter("all");
                        setCalendarOpen(false);
                      }}
                      className="text-blue-600 hover:underline font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {dateFilter !== "all" && (
            <button
              type="button"
              onClick={() => {
                setDateFilter("all");
                setCustomDateRange(undefined);
              }}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Clear date ({dateFilteredQuotations.length} shown)</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area: Board vs Table */}
      {viewMode === "board" ? (
        /* ================= KANBAN BOARD VIEW (Qualified, Converted, Active, Completed + Custom Stages) ================= */
        <div className="bg-sky-50/50 dark:bg-slate-950/40 p-3 sm:p-4 rounded-2xl border border-slate-200/70 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-stretch">
            {boardStages.map((stage) => {
              const columnLeads = filteredQuotations.filter((q) => {
                const s = (q.status as QuotationLeadStatus) || "Qualified";
                return s === stage.id;
              });
              const isDragOver = dragOverStageId === stage.id;

              return (
                <div
                  key={stage.id}
                  data-board-stage={stage.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverStageId !== stage.id) setDragOverStageId(stage.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverStageId === stage.id) setDragOverStageId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverStageId(null);
                    const leadId = e.dataTransfer.getData("text/plain") || draggedLeadId;
                    if (leadId) {
                      handleStatusChange(leadId, stage.id as QuotationLeadStatus);
                    }
                    setDraggedLeadId(null);
                  }}
                  className={cn(
                    "bg-white dark:bg-[#0e131f] rounded-xl p-4 border shadow-[0_1px_3px_rgba(0,0,0,0.04)] min-h-[420px] flex flex-col transition-all",
                    isDragOver
                      ? "border-blue-500 ring-2 ring-blue-400/50 bg-blue-50/30 dark:bg-blue-950/20"
                      : "border-slate-200/90 dark:border-slate-800"
                  )}
                >
                  {/* Column Header matching reference UI */}
                  <div className="flex items-center justify-between gap-2 pb-3 shrink-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h3 className="text-[15px] font-bold text-slate-900 dark:text-slate-100 truncate">
                        {stage.title}
                      </h3>
                      <span
                        title={stage.info}
                        aria-label={`${stage.title} stage info`}
                        className="text-slate-700 dark:text-slate-300 inline-flex items-center cursor-help shrink-0"
                      >
                        <Info className="w-3.5 h-3.5 fill-slate-700 text-white dark:fill-slate-300 dark:text-slate-900" />
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 tabular-nums">
                        {columnLeads.length}
                      </span>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={`${stage.title} stage options`}
                            className="p-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400 transition-colors cursor-pointer"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="text-xs">
                          <DropdownMenuItem
                            onClick={() => {
                              setStatusFilter(stage.id);
                              setViewMode("table");
                            }}
                          >
                            View {stage.title} in Table
                          </DropdownMenuItem>
                          {stage.isCustom && (
                            <DropdownMenuItem
                              className="text-rose-600 focus:text-rose-600"
                              onClick={() => handleDeleteCustomStage(stage.id)}
                            >
                              Delete stage
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  {/* Column Body: Empty Illustration vs Lead Cards */}
                  {columnLeads.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center px-2 py-6">
                      <StageEmptyIllustration checked={stage.checkedIllustration} />
                      <p className="text-[15px] font-bold text-slate-900 dark:text-slate-100">
                        {stage.emptyTitle}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed max-w-[215px]">
                        {stage.emptyDescription}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[620px] pr-0.5">
                      {columnLeads.map((lead) => {
                        const totalAmount = Number(lead.finalQuotationTotal) || 0;
                        const currentLeadStatus = (
                          lead.status === "Cancel"
                            ? "Canceled"
                            : (lead.status as string) || "In Progress"
                        );
                        return (
                          <Card
                            key={lead.id}
                            draggable
                            onDragStart={(e) => {
                              setDraggedLeadId(lead.id);
                              e.dataTransfer.setData("text/plain", lead.id);
                            }}
                            onDragEnd={() => {
                              setDraggedLeadId(null);
                              setDragOverStageId(null);
                            }}
                            onClick={() => setSelectedLead(lead)}
                            className="bg-slate-50/70 dark:bg-slate-900/60 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all duration-150 cursor-pointer group"
                          >
                            <CardContent className="p-3 space-y-2.5">
                              {/* Card Top: Client Name & Quotation Date */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-blue-600 transition-colors">
                                    {lead.clientName || "Untitled Client"}
                                  </h4>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                    {lead.tripTitle || lead.destination || "Custom Quotation"}
                                  </p>
                                </div>
                                <span className="text-[10px] font-mono text-slate-400 shrink-0">
                                  {lead.quotationDate || formatDate(lead.createdAt)}
                                </span>
                              </div>

                              {/* Destination & Pax tags */}
                              {(lead.destination || lead.adults) && (
                                <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-500">
                                  {lead.destination && (
                                    <span className="inline-flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200/70 dark:border-slate-700 text-[10px] font-medium text-slate-700 dark:text-slate-300">
                                      <MapPin className="w-2.5 h-2.5" />
                                      {lead.destination}
                                    </span>
                                  )}
                                  {lead.adults && (
                                    <span className="bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200/70 dark:border-slate-700 text-[10px] font-medium text-slate-700 dark:text-slate-300">
                                      {lead.adults} Pax
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Quoted Price + Quick Actions */}
                              <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                                <div>
                                  <span className="text-[10px] text-slate-400 block font-medium">Quoted Amount</span>
                                  <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                                    ₹{totalAmount.toLocaleString("en-IN")}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedLead(lead)}
                                    className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                                    title="View lead details"
                                    aria-label="View lead details"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (onOpenQuotation) {
                                        onOpenQuotation(lead);
                                      } else {
                                        setSelectedLead(lead);
                                      }
                                    }}
                                    className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-100 transition-colors"
                                    title="Open Quotation"
                                    aria-label="Open Quotation"
                                  >
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleDeleteLead(lead.id, e)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors"
                                    title="Delete quotation lead"
                                    aria-label="Delete quotation lead"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {/* Status changer dropdown on Card */}
                              <div className="pt-0.5" onClick={(e) => e.stopPropagation()}>
                                <Select
                                  value={currentLeadStatus}
                                  onValueChange={(newStatus: QuotationLeadStatus) =>
                                    handleStatusChange(lead.id, newStatus)
                                  }
                                >
                                  <SelectTrigger className="h-7 text-[11px] font-semibold rounded-lg bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 w-full">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {allStatusOptions.map((opt) => (
                                      <SelectItem key={opt} value={opt} className="text-xs">
                                        {opt}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Add a custom stage Card matching reference UI */}
            <div className="bg-white dark:bg-[#0e131f] rounded-xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.04)] min-h-[420px] flex flex-col items-center justify-center text-center">
              <CustomStageIllustration />
              <h3 className="text-[15px] font-bold text-slate-900 dark:text-slate-100">
                Add a custom stage
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed max-w-[220px]">
                You can create a custom stage to keep track of key outcomes ahead of conversion.
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => setAddStageOpen(true)}
                className="mt-4 bg-[#0a66c2] hover:bg-[#004182] text-white text-xs font-semibold px-4 h-9 rounded-lg shadow-xs cursor-pointer"
              >
                Add custom stage
              </Button>
            </div>
          </div>
        </div>
      ) : filteredQuotations.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-[#0e131f] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
            <Kanban className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-slate-900 dark:text-slate-100 font-bold text-base">
              {searchQuery.trim() || statusFilter !== "all" || dateFilter !== "all"
                ? "No matching quotation leads found"
                : "No leads on the board yet"}
            </h3>
            <p className="text-slate-400 text-xs mt-1 max-w-md mx-auto">
              {searchQuery.trim() || statusFilter !== "all" || dateFilter !== "all"
                ? "Try clearing the search query or changing your status or date filter."
                : "When you create and download a quotation from Create Quotation, it will automatically appear here with client name, quotation date, quoted amount, and real-time status tracking."}
            </p>
          </div>
          {searchQuery.trim() || statusFilter !== "all" || dateFilter !== "all" ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
                setDateFilter("all");
                setCustomDateRange(undefined);
              }}
              className="text-xs rounded-xl"
            >
              Reset Filters
            </Button>
          ) : (
            <ItineraryMaker
              trigger={
                <Button className="text-xs rounded-xl bg-blue-600 hover:bg-blue-700 text-white gap-2">
                  <Plus className="w-4 h-4" />
                  Create Your First Quotation
                </Button>
              }
            />
          )}
        </div>
      ) : (
        /* ================= TABLE VIEW ================= */
        <div className="bg-white dark:bg-[#0e131f] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70 dark:bg-slate-900/60 hover:bg-transparent border-b border-slate-200/80 dark:border-slate-800">
                  <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 py-3.5">
                    Client / Lead Name
                  </TableHead>
                  <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 py-3.5">
                    Quotation Date
                  </TableHead>
                  <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 py-3.5">
                    Package & Destination
                  </TableHead>
                  <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 py-3.5">
                    Quoted Amount
                  </TableHead>
                  <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 py-3.5 min-w-[170px]">
                    Status (Live Dropdown)
                  </TableHead>
                  <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 py-3.5 text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredQuotations.map((lead) => {
                  const rawStatus = (lead.status as QuotationLeadStatus) || "In Progress";
                  const currentStatus = (rawStatus === "Cancel" ? "Canceled" : rawStatus) as QuotationLeadStatus;
                  const cfg = getStatusConfigSafe(currentStatus);
                  const initial = (lead.clientName?.[0] || lead.tripTitle?.[0] || "L").toUpperCase();
                  const totalAmount = Number(lead.finalQuotationTotal) || 0;

                  return (
                    <TableRow
                      key={lead.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors border-b border-slate-100 dark:border-slate-800/80 cursor-pointer"
                      onClick={() => {
                        if (onOpenQuotation) {
                          onOpenQuotation(lead);
                        } else {
                          setSelectedLead(lead);
                        }
                      }}
                    >
                      {/* 1. Client / Lead Name */}
                      <TableCell className="py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 flex items-center justify-center font-bold text-xs shrink-0 border border-blue-200 dark:border-blue-800">
                            {initial}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate hover:text-blue-600 transition-colors">
                              {lead.clientName || "Untitled Client"}
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400 truncate mt-0.5">
                              {lead.quotationRef && (
                                <span className="font-mono text-slate-500 dark:text-slate-400">
                                  {lead.quotationRef}
                                </span>
                              )}
                              {lead.clientPhone && (
                                <>
                                  <span>·</span>
                                  <span className="flex items-center gap-1">
                                    <Phone className="w-3 h-3" />
                                    {lead.clientPhone}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      {/* 2. Quotation Date */}
                      <TableCell className="py-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{lead.quotationDate || formatDate(lead.createdAt)}</span>
                        </div>
                      </TableCell>

                      {/* 3. Package & Destination */}
                      <TableCell className="py-3.5">
                        <div className="max-w-[220px]">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {lead.tripTitle || lead.destination || "Custom Itinerary"}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            {lead.destination || "Destination TBD"}
                            {lead.adults && ` · ${lead.adults} Adults`}
                          </p>
                        </div>
                      </TableCell>

                      {/* 4. Quoted Amount */}
                      <TableCell className="py-3.5">
                        <div className="space-y-0.5">
                          <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums flex items-center gap-0.5">
                            <span>₹{totalAmount.toLocaleString("en-IN")}</span>
                          </div>
                          {lead.amountMode === "manual" ? (
                            <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.2 rounded border border-amber-200 dark:border-amber-800">
                              Manual Rate
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              Calculated
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* 5. Status Interactive Dropdown */}
                      <TableCell className="py-3.5" onClick={(e) => e.stopPropagation()}>
                        <Select
                          value={currentStatus}
                          onValueChange={(newStatus: QuotationLeadStatus) =>
                            handleStatusChange(lead.id, newStatus)
                          }
                        >
                          <SelectTrigger
                            className={cn(
                              "h-8 text-xs font-semibold rounded-lg border transition-all w-[150px]",
                              cfg.bg,
                              cfg.text,
                              cfg.border
                            )}
                          >
                            <div className="flex items-center gap-1.5 truncate">
                              <span className={cn("w-2 h-2 rounded-full shrink-0", cfg.dot)} />
                              <SelectValue placeholder="Status" />
                            </div>
                          </SelectTrigger>
                          <SelectContent>
                            {allStatusOptions.map((opt) => {
                              const itemCfg = getStatusConfigSafe(opt);
                              return (
                                <SelectItem key={opt} value={opt} className="text-xs font-medium cursor-pointer">
                                  <div className="flex items-center gap-2">
                                    <span className={cn("w-2 h-2 rounded-full", itemCfg.dot)} />
                                    <span>{opt}</span>
                                  </div>
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </TableCell>

                      {/* 6. Quick Action Buttons */}
                      <TableCell className="py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {/* WhatsApp Chat Button */}
                          <a
                            href={getWhatsAppLink(lead)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors"
                            title="Message on WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>

                          {/* Reopen in Quotation Studio */}
                          <button
                            type="button"
                            onClick={() => {
                              if (onOpenQuotation) {
                                onOpenQuotation(lead);
                              } else {
                                setSelectedLead(lead);
                              }
                            }}
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 transition-colors"
                            title="Open & Edit Quotation"
                          >
                            <FileText className="w-4 h-4" />
                          </button>

                          {/* Delete Lead */}
                          <button
                            type="button"
                            onClick={(e) => handleDeleteLead(lead.id, e)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors"
                            title="Delete quotation lead"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Selected Lead Modal (Quick View with Arrival, Departure, Name, Amount & Actions) */}
      {selectedLead && (
        <Dialog open={Boolean(selectedLead)} onOpenChange={(open) => !open && setSelectedLead(null)}>
          <DialogContent className="max-w-md rounded-2xl p-6 bg-white dark:bg-[#0e131f] border-slate-200 dark:border-slate-800">
            <DialogHeader>
              <div className="flex items-center justify-between pr-6">
                <Badge variant="outline" className="font-mono text-[10px]">
                  {selectedLead.quotationRef || "QUOTATION"}
                </Badge>
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full",
                      getStatusConfigSafe((selectedLead.status as string) || "Qualified").dot
                    )}
                  />
                  <span className="text-xs font-semibold">
                    {selectedLead.status || "Qualified"}
                  </span>
                </div>
              </div>
              <DialogTitle className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-2">
                {selectedLead.clientName || "Valued Client"}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                {selectedLead.tripTitle || selectedLead.destination || "Travel Quotation Lead"}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-3 text-xs">
              {/* Quoted Amount Highlight */}
              <div className="bg-slate-50 dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-slate-400 block text-[11px] font-medium">Quoted Amount</span>
                  <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                    ₹{(Number(selectedLead.finalQuotationTotal) || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block text-[11px] font-medium">Quotation Date</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {selectedLead.quotationDate || formatDate(selectedLead.createdAt)}
                  </span>
                </div>
              </div>

              {/* Arrival & Departure Dates + Travelers */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-blue-50/40 dark:bg-blue-950/20">
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-blue-500" />
                    Arrival Date
                  </span>
                  <p className="font-bold text-slate-900 dark:text-slate-100 mt-1">
                    {selectedLead.startDate ? formatDate(selectedLead.startDate) : "Not set"}
                  </p>
                </div>
                <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-blue-50/40 dark:bg-blue-950/20">
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-blue-500" />
                    Departure Date
                  </span>
                  <p className="font-bold text-slate-900 dark:text-slate-100 mt-1">
                    {selectedLead.endDate ? formatDate(selectedLead.endDate) : "Not set"}
                  </p>
                </div>
              </div>

              {/* Pax / Rooms / Meal Plan */}
              {(selectedLead.adults || selectedLead.roomsCount || selectedLead.mealPlan) && (
                <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Travelers</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {selectedLead.adults || "2"} Adults
                      {Number(selectedLead.children) > 0 ? `, ${selectedLead.children} Children` : ""}
                      {Number(selectedLead.infants) > 0 ? `, ${selectedLead.infants} Infants` : ""}
                    </span>
                  </div>
                  {(selectedLead.roomsCount || selectedLead.mealPlan) && (
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Stay &amp; Meals</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                        {[selectedLead.roomsCount ? `${selectedLead.roomsCount} Room(s)` : "", selectedLead.mealPlan]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Contact details */}
              <div className="space-y-2">
                {selectedLead.clientPhone && (
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{selectedLead.clientPhone}</span>
                  </div>
                )}
                {selectedLead.clientEmail && (
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{selectedLead.clientEmail}</span>
                  </div>
                )}
                {selectedLead.destination && (
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{selectedLead.destination}</span>
                  </div>
                )}
              </div>

              {/* Status Selector in Modal */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  Update Lead Status
                </label>
                <Select
                  value={
                    selectedLead.status === "Cancel"
                      ? "Canceled"
                      : (selectedLead.status as QuotationLeadStatus) || "Qualified"
                  }
                  onValueChange={(val: QuotationLeadStatus) => handleStatusChange(selectedLead.id, val)}
                >
                  <SelectTrigger className="h-9 text-xs rounded-xl border-slate-200 dark:border-slate-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {allStatusOptions.map((opt) => (
                      <SelectItem key={opt} value={opt} className="text-xs">
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedLead(null)}
                  className="flex-1 text-xs"
                >
                  Close
                </Button>
                {onOpenQuotation && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const lead = selectedLead;
                      setSelectedLead(null);
                      onOpenQuotation(lead);
                    }}
                    className="flex-1 text-xs gap-1.5 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Edit Quotation
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Lead Confirmation Alert Modal */}
      <AlertDialog
        open={!!leadPendingDelete}
        onOpenChange={(open) => {
          if (!open) setLeadPendingDelete(null);
        }}
      >
        <AlertDialogContent className="bg-white dark:bg-[#0e131f] border-slate-200 dark:border-slate-800">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
              Delete this lead?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-500 dark:text-slate-400">
              Are you sure you want to delete lead{" "}
              <strong className="text-slate-800 dark:text-slate-200">
                "{leadPendingDelete?.clientName || "Lead"}"
              </strong>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteLead}
              className="bg-red-600 hover:bg-red-700 text-white text-xs"
            >
              Delete Lead
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add Custom Stage Modal */}
      <Dialog
        open={addStageOpen}
        onOpenChange={(open) => {
          setAddStageOpen(open);
          if (!open) {
            setNewStageName("");
            setNewStageDesc("");
          }
        }}
      >
        <DialogContent className="max-w-md rounded-2xl bg-white dark:bg-[#0e131f] border-slate-200 dark:border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
              Add a custom stage
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
              Create a custom pipeline stage to keep track of key outcomes ahead of conversion.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateCustomStage} className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="custom-stage-name" className="text-xs font-semibold">
                Stage Name *
              </Label>
              <Input
                id="custom-stage-name"
                value={newStageName}
                onChange={(e) => setNewStageName(e.target.value)}
                placeholder="e.g. Negotiation, Follow Up, Visa Pending"
                maxLength={40}
                required
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="custom-stage-desc" className="text-xs font-semibold">
                Description (Optional)
              </Label>
              <Input
                id="custom-stage-desc"
                value={newStageDesc}
                onChange={(e) => setNewStageDesc(e.target.value)}
                placeholder="e.g. Move leads here while finalizing itinerary pricing."
                maxLength={120}
                className="h-9 text-xs"
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddStageOpen(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                className="text-xs bg-[#0a66c2] hover:bg-[#004182] text-white"
              >
                Create Stage
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
