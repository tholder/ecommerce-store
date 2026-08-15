import { NextResponse } from "next/server";

import { isAuthorised } from "@/lib/auth";
import { productsToCsv } from "@/lib/csv";
import { allProducts } from "@/lib/store";

/**
 * Exports the whole catalogue as CSV. The output is round-trip compatible with
 * the importer, so export → edit in a spreadsheet → re-import updates in place.
 */
export async function GET() {
  // Route handlers are not covered by the admin layout's guard.
  if (!(await isAuthorised())) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const products = await allProducts();
  const csv = productsToCsv(products);
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="aurora-products-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
