import { CsvImport } from "@/components/admin/csv-import";

export const metadata = { title: "Import CSV" };

export default function ImportPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Import products</h1>
        <p className="text-ink-2 mt-1 max-w-2xl text-sm leading-relaxed">
          Upload a CSV exported from a spreadsheet, Shopify, WooCommerce or anywhere else. Every
          import runs as a dry run first — you'll see created, updated and skipped counts, plus
          per-row issues, before anything is written.
        </p>
      </div>

      <CsvImport />
    </div>
  );
}
