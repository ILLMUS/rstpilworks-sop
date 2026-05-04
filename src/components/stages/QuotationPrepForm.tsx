import StageField from "./StageField";
import FileUploadField from "./FileUploadField";
import type { StageFormProps } from "./types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { ExternalLink, Check, Rocket, Plus, Trash2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface LineItem {
  id: string;
  type: "material" | "labour" | "other";
  description: string;
  qty: number;
  unit_price: number;
  markup_pct: number;
}

function newLineItem(): LineItem {
  return { id: crypto.randomUUID(), type: "material", description: "", qty: 1, unit_price: 0, markup_pct: 0 };
}

export default function QuotationPrepForm({ formData, onChange, readOnly, jobId }: StageFormProps) {
  const update = (key: string, val: any) => onChange({ ...formData, [key]: val });
  const synced = formData.api_synced_at;

  const lineItems: LineItem[] = formData.line_items || [];

  const setLineItems = (items: LineItem[]) => {
    const subtotal = items.reduce((s, i) => {
      const base = i.qty * i.unit_price;
      return s + base + base * (i.markup_pct || 0) / 100;
    }, 0);
    onChange({
      ...formData,
      line_items: items,
      quote_amount: subtotal.toFixed(2),
    });
  };

  const addItem = () => setLineItems([...lineItems, newLineItem()]);

  const removeItem = (id: string) => setLineItems(lineItems.filter((i) => i.id !== id));

  const updateItem = (id: string, field: keyof LineItem, value: any) => {
    setLineItems(lineItems.map((i) => (i.id === id ? { ...i, [field]: value } : i)));
  };

  const subtotal = lineItems.reduce((s, i) => {
    const base = i.qty * i.unit_price;
    return s + base + base * (i.markup_pct || 0) / 100;
  }, 0);
  const vatAmount = parseFloat(formData.vat_amount || "0");

  const { data: quoteBuilderUrl } = useQuery({
    queryKey: ["app-settings", "quote_builder_base_url"],
    queryFn: async () => {
      const { data } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "quote_builder_base_url")
        .maybeSingle();
      return data?.value || null;
    },
  });

  const handleLaunch = () => {
    if (!quoteBuilderUrl) {
      toast.error("Quote builder URL is not configured. Please contact an administrator.");
      return;
    }
    if (!jobId) {
      toast.error("Cannot launch quote builder — job ID is missing.");
      return;
    }
    const missing: string[] = [];
    if (!formData.quote_ref || !String(formData.quote_ref).trim()) {
      missing.push("Quote Reference Number");
    }
    if (!lineItems || lineItems.length === 0) {
      missing.push("at least one Line Item");
    }
    if (missing.length > 0) {
      toast.error(`Please fill in: ${missing.join(", ")} before launching.`, {
        duration: 6000,
      });
      return;
    }
    const sep = quoteBuilderUrl.includes("?") ? "&" : "?";
    window.open(
      `${quoteBuilderUrl}${sep}job_id=${encodeURIComponent(jobId)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const typeLabel = (t: string) =>
    t === "material" ? "Material" : t === "labour" ? "Labour" : "Other";

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Prepare the formal quotation document for the client.</p>

      {/* Launch Quote Builder */}
      {quoteBuilderUrl && jobId && (
        <Card className="border-primary/30 bg-primary/5 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold text-primary flex items-center gap-2">
                <Rocket className="h-4 w-4" />
                External Quote Builder
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                Open the quote builder pre-filled with this job's data.
              </p>
            </div>
            <Button size="sm" onClick={handleLaunch} className="gap-1.5">
              <ExternalLink className="h-3.5 w-3.5" />
              Launch
            </Button>
          </div>
        </Card>
      )}

      {/* API Sync Status */}
      {synced && (
        <Card className="border-accent/30 bg-accent/5 p-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-accent flex items-center gap-2">
              <ExternalLink className="h-4 w-4" />
              Quote Builder API
            </h4>
            <Badge variant="outline" className="border-success text-success text-xs">
              <Check className="h-3 w-3 mr-1" />
              Synced {new Date(synced).toLocaleString()}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Data was synced from an external quote builder. API keys are managed in <strong>Settings</strong> (Super Admin only).
          </p>
        </Card>
      )}

      <StageField type="text" label="Quote Reference Number" required readOnly={readOnly}
        value={formData.quote_ref || ""} onChange={(v) => update("quote_ref", v)}
        placeholder="e.g., QT-2026-001"
      />

      {/* Line Items */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold">Line Items</h4>
          {!readOnly && (
            <Button type="button" variant="outline" size="sm" onClick={addItem} className="gap-1.5">
              <Plus className="h-3.5 w-3.5" /> Add Item
            </Button>
          )}
        </div>

        {lineItems.length > 0 ? (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-[70px] text-right">Qty</TableHead>
                  <TableHead className="w-[110px] text-right">Unit Price</TableHead>
                  <TableHead className="w-[80px] text-right">Markup %</TableHead>
                  <TableHead className="w-[110px] text-right">Total</TableHead>
                  {!readOnly && <TableHead className="w-[50px]" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {lineItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="p-2">
                      {readOnly ? (
                        <span className="text-sm">{typeLabel(item.type)}</span>
                      ) : (
                        <Select value={item.type} onValueChange={(v) => updateItem(item.id, "type", v)}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="material">Material</SelectItem>
                            <SelectItem value="labour">Labour</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </TableCell>
                    <TableCell className="p-2">
                      <Input
                        value={item.description}
                        onChange={(e) => updateItem(item.id, "description", e.target.value)}
                        readOnly={readOnly}
                        placeholder="Item description"
                        className={`h-8 text-xs ${readOnly ? "bg-muted" : ""}`}
                      />
                    </TableCell>
                    <TableCell className="p-2">
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        value={item.qty}
                        onChange={(e) => updateItem(item.id, "qty", parseFloat(e.target.value) || 0)}
                        readOnly={readOnly}
                        className={`h-8 text-xs text-right ${readOnly ? "bg-muted" : ""}`}
                      />
                    </TableCell>
                    <TableCell className="p-2">
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">R</span>
                        <Input
                          type="number"
                          min={0}
                          step={0.01}
                          value={item.unit_price}
                          onChange={(e) => updateItem(item.id, "unit_price", parseFloat(e.target.value) || 0)}
                          readOnly={readOnly}
                          className={`h-8 text-xs text-right pl-6 ${readOnly ? "bg-muted" : ""}`}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="p-2">
                      <div className="relative">
                        <Input
                          type="number"
                          min={0}
                          step={1}
                          value={item.markup_pct || 0}
                          onChange={(e) => updateItem(item.id, "markup_pct", parseFloat(e.target.value) || 0)}
                          readOnly={readOnly}
                          className={`h-8 text-xs text-right pr-6 ${readOnly ? "bg-muted" : ""}`}
                        />
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                      </div>
                    </TableCell>
                    <TableCell className="p-2 text-right text-sm font-medium">
                      R {(item.qty * item.unit_price * (1 + (item.markup_pct || 0) / 100)).toFixed(2)}
                    </TableCell>
                    {!readOnly && (
                      <TableCell className="p-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={5} className="text-right font-semibold text-sm">
                    Subtotal
                  </TableCell>
                  <TableCell className="text-right font-semibold text-sm">
                    R {subtotal.toFixed(2)}
                  </TableCell>
                  {!readOnly && <TableCell />}
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground italic">No line items added yet. Click "Add Item" to begin.</p>
        )}
      </div>

      {/* Summary */}
      <StageField type="currency" label="Quoted Amount (excl. VAT)" required readOnly
        value={subtotal.toFixed(2)} onChange={() => {}} placeholder="0.00"
      />
      <StageField type="currency" label="VAT Amount" readOnly={readOnly}
        value={formData.vat_amount || ""} onChange={(v) => update("vat_amount", v)} placeholder="0.00"
      />
      <div className="rounded border border-accent/30 bg-accent/5 p-3">
        <p className="text-sm font-medium text-muted-foreground">Total (incl. VAT)</p>
        <p className="font-heading text-xl font-bold text-accent">
          R {(subtotal + vatAmount).toFixed(2)}
        </p>
      </div>
      <StageField type="text" label="Validity Period" readOnly={readOnly}
        value={formData.validity || ""} onChange={(v) => update("validity", v)}
        placeholder="e.g., 30 days"
      />
      <StageField type="textarea" label="Terms & Conditions" readOnly={readOnly}
        value={formData.terms || ""} onChange={(v) => update("terms", v)}
        placeholder="Payment terms, warranty, exclusions..."
        rows={4}
      />
      <FileUploadField label="Quote Document (PDF)" readOnly={readOnly} jobId={jobId} folder="quotation"
        value={formData.quote_documents || []} onChange={(v) => update("quote_documents", v)}
        accept=".pdf,.docx"
      />
    </div>
  );
}
