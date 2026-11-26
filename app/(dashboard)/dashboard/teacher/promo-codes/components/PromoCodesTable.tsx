"use client";

import { DataTable } from "./data-table";
import { buildColumns, PromoCodeRow } from "./columns";

type Option = { label: string; value: string };

type PromoCodesTableProps = {
  data: PromoCodeRow[];
  owners: Option[];
  courses: Option[];
};

export function PromoCodesTable({ data, owners, courses }: PromoCodesTableProps) {
  return <DataTable columns={buildColumns(owners, courses)} data={data} />;
}
