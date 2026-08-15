"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Info,
  Loader2,
  RotateCcw,
  Upload,
  X,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { importProductsCsv, type ImportSummary } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { Badge, Card, Divider } from "@/components/ui/primitives";
import { CSV_TEMPLATE } from "@/lib/csv";
import { cn, formatNumber, formatPrice } from "@/lib/utils";

const MAX_BYTES = 5 * 1024 * 1024;

type Stage = "choose" | "previewing" | "preview" | "committing" | "done";

export function CsvImport() {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);

  const [stage, setStage] = React.useState<Stage>("choose");
  const [file, setFile] = React.useState<File | null>(null);
  const [csvText, setCsvText] = React.useState("");
  const [summary, setSummary] = React.useState<ImportSummary | null>(null);
  const [matchBy, setMatchBy] = React.useState<"sku" | "slug">("sku");
  const [dragging, setDragging] = React.useState(false);

  async function handleFile(selected: File) {
    if (!/\.(csv|txt|tsv)$/i.test(selected.name)) {
      toast.error("That doesn't look like a CSV", {
        description: "Expected a .csv file exported from your spreadsheet or store.",
      });
      return;
    }
    if (selected.size > MAX_BYTES) {
      toast.error("File is too large", { description: "Keep it under 5 MB for this demo." });
      return;
    }

    const text = await selected.text();
    setFile(selected);
    setCsvText(text);
    setStage("previewing");

    try {
      // Dry run first — always. Nothing is written until the user confirms.
      const result = await importProductsCsv(text, { dryRun: true, matchBy });
      setSummary(result);
      setStage("preview");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read that file");
      setStage("choose");
    }
  }

  async function reprocess(nextMatchBy: "sku" | "slug") {
    setMatchBy(nextMatchBy);
    if (!csvText) return;
    setStage("previewing");
    const result = await importProductsCsv(csvText, { dryRun: true, matchBy: nextMatchBy });
    setSummary(result);
    setStage("preview");
  }

  async function commit() {
    if (!csvText) return;
    setStage("committing");
    try {
      const result = await importProductsCsv(csvText, { dryRun: false, matchBy });
      setSummary(result);
      setStage("done");
      toast.success(
        `Imported ${formatNumber(result.created)} new and updated ${formatNumber(result.updated)} products`,
      );
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Import failed");
      setStage("preview");
    }
  }

  function reset() {
    setStage("choose");
    setFile(null);
    setCsvText("");
    setSummary(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function downloadTemplate() {
    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aurora-product-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const errorCount = summary?.issues.filter((i) => i.severity === "error").length ?? 0;
  const warningCount = summary?.issues.filter((i) => i.severity === "warning").length ?? 0;

  return (
    <div className="space-y-5">
      {stage === "choose" && (
        <>
          <Card
            className={cn(
              "border-2 border-dashed p-10 text-center transition-colors",
              dragging ? "border-accent bg-accent-soft" : "border-line",
            )}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) void handleFile(dropped);
            }}
          >
            <div className="bg-surface-2 text-ink-2 mx-auto flex size-14 items-center justify-center rounded-full">
              <Upload className="size-6" />
            </div>
            <h2 className="mt-4 text-base font-semibold">Drop your CSV here</h2>
            <p className="text-ink-2 mx-auto mt-1.5 max-w-md text-sm leading-relaxed">
              We'll show you exactly what will change before anything is written. Up to 5 MB.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <Button variant="primary" onClick={() => inputRef.current?.click()}>
                <FileSpreadsheet className="size-4" /> Choose a file
              </Button>
              <Button variant="outline" onClick={downloadTemplate}>
                <Download className="size-4" /> Download template
              </Button>
            </div>

            <input
              ref={inputRef}
              type="file"
              accept=".csv,.tsv,.txt,text/csv"
              className="hidden"
              onChange={(e) => {
                const selected = e.target.files?.[0];
                if (selected) void handleFile(selected);
              }}
            />
          </Card>

          <SupportedColumns />
        </>
      )}

      {(stage === "previewing" || stage === "committing") && (
        <Card className="flex flex-col items-center justify-center gap-3 p-16">
          <Loader2 className="text-accent size-7 animate-spin" />
          <p className="text-sm font-medium">
            {stage === "previewing" ? "Validating your file…" : "Writing products…"}
          </p>
          <p className="text-ink-3 text-xs">{file?.name}</p>
        </Card>
      )}

      {(stage === "preview" || stage === "done") && summary && (
        <>
          <Card className="flex flex-wrap items-center gap-3 p-4">
            <FileSpreadsheet className="text-accent size-5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file?.name}</p>
              <p className="text-ink-3 text-xs">
                {formatNumber(summary.totalRows)} data rows ·{" "}
                {Object.keys(summary.headerMapping).length} columns recognised
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={reset}>
              <X className="size-3.5" /> Start over
            </Button>
          </Card>

          {stage === "done" ? (
            <Card className="border-success/40 bg-success-soft p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="text-success mt-0.5 size-5 shrink-0" />
                <div>
                  <p className="text-success font-semibold">Import complete</p>
                  <p className="text-success mt-1 text-sm">
                    {formatNumber(summary.created)} created ·{" "}
                    {formatNumber(summary.updated)} updated ·{" "}
                    {formatNumber(summary.skipped)} skipped
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Button variant="primary" size="sm" onClick={() => router.push("/admin/products")}>
                      View products <ArrowRight className="size-3.5" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={reset}>
                      <RotateCcw className="size-3.5" /> Import another
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-4">
                <Tile label="Will create" value={summary.created} tone="success" />
                <Tile label="Will update" value={summary.updated} tone="accent" />
                <Tile label="Will skip" value={summary.skipped} tone={summary.skipped ? "warn" : "neutral"} />
                <Tile label="Issues" value={errorCount + warningCount} tone={errorCount ? "sale" : "neutral"} />
              </div>

              <Card className="p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Match existing products by"
                    htmlFor="matchBy"
                    hint="Rows that match an existing product update it instead of creating a duplicate."
                  >
                    <Select
                      id="matchBy"
                      value={matchBy}
                      onChange={(e) => void reprocess(e.target.value as "sku" | "slug")}
                    >
                      <option value="sku">SKU column</option>
                      <option value="slug">URL slug</option>
                    </Select>
                  </Field>

                  <div className="flex items-end">
                    <Button
                      variant="accent"
                      size="lg"
                      className="w-full"
                      onClick={commit}
                      disabled={summary.created + summary.updated === 0}
                    >
                      Import {formatNumber(summary.created + summary.updated)} products
                    </Button>
                  </div>
                </div>

                {summary.created + summary.updated === 0 && (
                  <p className="text-sale mt-3 text-xs">
                    Nothing importable in this file — check the issues below.
                  </p>
                )}
              </Card>

              <HeaderMapping summary={summary} />
              {summary.issues.length > 0 && <IssueList summary={summary} />}
              {summary.preview.length > 0 && <PreviewTable summary={summary} />}
            </>
          )}
        </>
      )}
    </div>
  );
}

function Tile({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "success" | "accent" | "warn" | "sale" | "neutral";
}) {
  const toneClass = {
    success: "text-success",
    accent: "text-accent",
    warn: "text-warn",
    sale: "text-sale",
    neutral: "text-ink-2",
  }[tone];

  return (
    <Card className="p-4">
      <p className="text-ink-3 text-[0.6875rem] font-medium tracking-wide uppercase">{label}</p>
      <p className={cn("tabular mt-1.5 text-2xl font-semibold", toneClass)}>
        {formatNumber(value)}
      </p>
    </Card>
  );
}

function HeaderMapping({ summary }: { summary: ImportSummary }) {
  const entries = Object.entries(summary.headerMapping);

  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold">Column mapping</h2>
      <p className="text-ink-3 mt-1 text-xs">
        We matched your headers against the fields we understand — capitalisation, spaces and
        underscores are ignored.
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {entries.map(([field, header]) => (
          <span
            key={field}
            className="border-line bg-surface-2 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs"
          >
            <code className="text-ink-3 font-mono">{header}</code>
            <ArrowRight className="text-ink-3 size-3" />
            <span className="font-medium">{field}</span>
          </span>
        ))}
      </div>

      {summary.unmappedHeaders.length > 0 && (
        <>
          <Divider className="my-4" />
          <p className="text-ink-3 text-xs">
            <span className="font-medium">Ignored columns:</span>{" "}
            {summary.unmappedHeaders.map((h) => (
              <code key={h} className="mr-1.5 font-mono">
                {h}
              </code>
            ))}
          </p>
        </>
      )}
    </Card>
  );
}

function IssueList({ summary }: { summary: ImportSummary }) {
  const [showAll, setShowAll] = React.useState(false);
  const issues = showAll ? summary.issues : summary.issues.slice(0, 8);

  return (
    <Card className="overflow-hidden">
      <div className="border-line flex items-center gap-2 border-b px-5 py-3.5">
        <AlertTriangle className="text-warn size-4" />
        <h2 className="text-sm font-semibold">
          {formatNumber(summary.issues.length)} issue
          {summary.issues.length === 1 ? "" : "s"} found
        </h2>
      </div>
      <ul className="divide-line divide-y">
        {issues.map((issue, i) => (
          <li key={i} className="flex items-start gap-3 px-5 py-2.5 text-xs">
            <Badge tone={issue.severity === "error" ? "sale" : "warn"} className="shrink-0">
              {issue.severity}
            </Badge>
            <span className="text-ink-3 tabular w-14 shrink-0">
              {issue.row > 0 ? `Row ${issue.row}` : "File"}
            </span>
            <code className="text-ink-2 w-24 shrink-0 truncate font-mono">{issue.field}</code>
            <span className="text-ink-2 flex-1">{issue.message}</span>
          </li>
        ))}
      </ul>
      {summary.issues.length > 8 && (
        <button
          onClick={() => setShowAll((v) => !v)}
          className="border-line text-accent w-full border-t px-5 py-2.5 text-xs font-medium"
        >
          {showAll ? "Show fewer" : `Show all ${summary.issues.length}`}
        </button>
      )}
    </Card>
  );
}

function PreviewTable({ summary }: { summary: ImportSummary }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-line flex items-center gap-2 border-b px-5 py-3.5">
        <Info className="text-accent size-4" />
        <h2 className="text-sm font-semibold">Preview</h2>
        <span className="text-ink-3 text-xs">
          First {summary.preview.length} rows, exactly as they'll be saved
        </span>
      </div>
      <div className="scroll-slim overflow-x-auto">
        <table className="w-full min-w-3xl text-sm">
          <thead>
            <tr className="border-line bg-surface-2 border-b text-left">
              <th className="text-ink-2 px-4 py-2 text-xs font-medium">Product</th>
              <th className="text-ink-2 px-3 py-2 text-xs font-medium">Category</th>
              <th className="text-ink-2 px-3 py-2 text-right text-xs font-medium">Price</th>
              <th className="text-ink-2 px-3 py-2 text-right text-xs font-medium">Stock</th>
              <th className="text-ink-2 px-3 py-2 text-xs font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {summary.preview.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2.5">
                    <div className="bg-surface-2 border-line relative size-8 shrink-0 overflow-hidden rounded border">
                      <Image
                        src={p.images[0]}
                        alt=""
                        fill
                        sizes="32px"
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="max-w-48 truncate text-xs font-medium">{p.name}</p>
                      <p className="text-ink-3 truncate text-[0.6875rem]">
                        {p.brand} · {p.sku}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="text-ink-2 px-3 py-2 text-xs capitalize">{p.category}</td>
                <td className="tabular px-3 py-2 text-right text-xs">{formatPrice(p.price)}</td>
                <td className="tabular px-3 py-2 text-right text-xs">{formatNumber(p.stock)}</td>
                <td className="px-3 py-2">
                  <Badge
                    tone={p.status === "active" ? "success" : "warn"}
                    className="capitalize"
                  >
                    {p.status}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function SupportedColumns() {
  const COLUMNS: [string, string, string][] = [
    ["name", "required", "title, product_name, product"],
    ["price", "required", "selling_price, variant_price, amount"],
    ["sku", "optional", "sku_code, item_number, code"],
    ["description", "optional", "body, body_html, details"],
    ["compare_at_price", "optional", "rrp, was_price, msrp, list_price"],
    ["category", "optional", "product_type, department, collection"],
    ["subcategory", "optional", "sub_type, group"],
    ["brand", "optional", "vendor, manufacturer, supplier"],
    ["stock", "optional", "quantity, qty, inventory, on_hand"],
    ["images", "optional", "image_url, image_src, photo"],
    ["tags", "optional", "labels, keywords"],
    ["colors", "optional", "colours, option1_value"],
    ["sizes", "optional", "size, option2_value"],
    ["status", "optional", "published, active, visibility"],
    ["featured", "optional", "is_featured, highlight, promoted"],
  ];

  return (
    <Card className="overflow-hidden">
      <div className="border-line border-b px-5 py-3.5">
        <h2 className="text-sm font-semibold">Columns we understand</h2>
        <p className="text-ink-3 mt-1 text-xs">
          Only <code className="font-mono">name</code> and <code className="font-mono">price</code>{" "}
          are required. Lists can be separated by <code className="font-mono">|</code>,{" "}
          <code className="font-mono">;</code> or <code className="font-mono">,</code>. Prices may
          include currency symbols.
        </p>
      </div>
      <div className="scroll-slim overflow-x-auto">
        <table className="w-full min-w-2xl text-sm">
          <thead>
            <tr className="border-line bg-surface-2 border-b text-left">
              <th className="text-ink-2 px-5 py-2 text-xs font-medium">Field</th>
              <th className="text-ink-2 px-3 py-2 text-xs font-medium">Required</th>
              <th className="text-ink-2 px-3 py-2 text-xs font-medium">Also accepted as</th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {COLUMNS.map(([field, required, aliases]) => (
              <tr key={field}>
                <td className="px-5 py-1.5">
                  <code className="font-mono text-xs font-medium">{field}</code>
                </td>
                <td className="px-3 py-1.5">
                  <Badge tone={required === "required" ? "accent" : "neutral"}>{required}</Badge>
                </td>
                <td className="text-ink-3 px-3 py-1.5 font-mono text-[0.6875rem]">{aliases}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
