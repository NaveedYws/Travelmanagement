import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useProducts } from "@/hooks/useProducts";
import { toast } from "sonner";
import {
  Calendar,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  Plus,
  User,
  Users,
} from "lucide-react";

export interface NewQueryPayload {
  product_id: string | number | null;
  customer_name: string;
  contact_no: string;
  email?: string | null;
  destination?: string | null;
  arrival_date?: string | null;
  pax?: string | null;
  address?: string | null;
  message?: string | null;
  source?: string | null;
  status?: string;
}

interface NewQueryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddQuery: (payload: NewQueryPayload) => Promise<unknown>;
  onSuccess?: () => void;
}

export function NewQueryModal({
  open,
  onOpenChange,
  onAddQuery,
  onSuccess,
}: NewQueryModalProps) {
  const { user } = useAuth();
  const { products } = useProducts(user?.id);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [destination, setDestination] = useState("");
  const [arrivalDate, setArrivalDate] = useState("");
  const [pax, setPax] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [source, setSource] = useState("manual");
  const [status, setStatus] = useState("new");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (products.length > 0 && !selectedProductId) {
      setSelectedProductId(String(products[0].id));
    }
  }, [products, selectedProductId]);

  const resetFields = () => {
    setCustomerName("");
    setPhone("");
    setEmail("");
    setDestination("");
    setArrivalDate("");
    setPax("");
    setSelectedProductId(products.length > 0 ? String(products[0].id) : "");
    setSource("manual");
    setStatus("new");
    setMessage("");
    setIsSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName.trim()) {
      toast.error("Please enter customer name");
      return;
    }

    if (!phone.trim() && !email.trim()) {
      toast.error("Please enter a phone number or email address");
      return;
    }

    const productIdToUse =
      selectedProductId || (products.length > 0 ? String(products[0].id) : null);

    setIsSubmitting(true);
    try {
      await onAddQuery({
        product_id: productIdToUse,
        customer_name: customerName.trim(),
        contact_no: phone.trim() || "N/A",
        email: email.trim() || null,
        destination: destination.trim() || null,
        arrival_date: arrivalDate || null,
        pax: pax.trim() || null,
        address: destination.trim() || null,
        message: message.trim() || null,
        source,
        status,
      });

      toast.success("New query added successfully!");
      resetFields();
      onOpenChange(false);
      onSuccess?.();
    } catch (err: any) {
      toast.error(err?.message || "Failed to add query");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val) resetFields();
        onOpenChange(val);
      }}
    >
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            Add New Query
          </DialogTitle>
          <DialogDescription className="text-xs">
            Enter customer inquiry details manually to track it in your Inquiries CRM and convert it to a quotation.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="new-query-name" className="text-xs font-semibold flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-500" />
                <span>Customer Name *</span>
              </Label>
              <Input
                id="new-query-name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                maxLength={100}
                required
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-query-phone" className="text-xs font-semibold flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-blue-500" />
                <span>Phone / WhatsApp</span>
              </Label>
              <Input
                id="new-query-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                maxLength={25}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-query-email" className="text-xs font-semibold flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-500" />
                <span>Email Address</span>
              </Label>
              <Input
                id="new-query-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. rahul@example.com"
                maxLength={120}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-query-destination" className="text-xs font-semibold flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-500" />
                <span>Destination</span>
              </Label>
              <Input
                id="new-query-destination"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Kashmir, Goa, Dubai"
                maxLength={120}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-query-arrival" className="text-xs font-semibold flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-500" />
                <span>Arrival Date</span>
              </Label>
              <Input
                id="new-query-arrival"
                type="date"
                value={arrivalDate}
                onChange={(e) => setArrivalDate(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-query-pax" className="text-xs font-semibold flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-blue-500" />
                <span>Travelers (Pax)</span>
              </Label>
              <Input
                id="new-query-pax"
                value={pax}
                onChange={(e) => setPax(e.target.value)}
                placeholder="e.g. 2 Adults, 1 Child"
                maxLength={50}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-blue-500" />
                <span>Interested Package</span>
              </Label>
              {products.length > 0 ? (
                <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Select package..." />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)} className="text-xs">
                        {p.name} {p.category ? `(${p.category})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  value="General Inquiry"
                  disabled
                  className="h-9 text-xs bg-muted/50"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Lead Source</Label>
              <Select value={source} onValueChange={setSource}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual" className="text-xs">Direct / Manual</SelectItem>
                  <SelectItem value="whatsapp" className="text-xs">WhatsApp</SelectItem>
                  <SelectItem value="phone_call" className="text-xs">Phone Call</SelectItem>
                  <SelectItem value="website" className="text-xs">Website Form</SelectItem>
                  <SelectItem value="meta_ads" className="text-xs">Meta Ads</SelectItem>
                  <SelectItem value="google_ads" className="text-xs">Google Ads</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new" className="text-xs">New</SelectItem>
                  <SelectItem value="contacted" className="text-xs">Contacted</SelectItem>
                  <SelectItem value="converted" className="text-xs">Converted</SelectItem>
                  <SelectItem value="closed" className="text-xs">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-query-message" className="text-xs font-semibold flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-blue-500" />
              <span>Requirements / Notes</span>
            </Label>
            <Textarea
              id="new-query-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Hotel preferences, flight requirements, budget, or special notes..."
              rows={3}
              maxLength={500}
              className="text-xs resize-none"
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                resetFields();
                onOpenChange(false);
              }}
              disabled={isSubmitting}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="text-xs gap-1.5 bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Save Query</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
