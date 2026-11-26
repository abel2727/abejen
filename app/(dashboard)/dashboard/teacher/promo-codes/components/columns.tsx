"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ArrowUpDown, MoreHorizontal } from "lucide-react";
import toast from "react-hot-toast";
import { DiscountType } from "@prisma/client";
import { deletePromoCode, setPromoCodeActive } from "../_actions";
import { PromoCodeDialog } from "./PromoCodeDialog";
import { UsedByDialog } from "./UsedByDialog";
import { GLOBAL_COURSE_VALUE } from "./constants";

export type PromoCodeRow = {
  id: string;
  code: string;
  ownerId: string;
  ownerName: string;
  courseId: string | null;
  courseTitle: string;
  discountType: DiscountType;
  discountValue: number;
  isActive: boolean;
  usageCount: number;
  usedBy: { name: string; email: string }[];
  createdAt: string;
};

async function handleDelete(id: string) {
  const res = await deletePromoCode(id);
  if (res.status === 200) {
    toast.success(res.message);
  } else {
    toast.error(res.message);
  }
}

async function handleToggleActive(id: string, isActive: boolean) {
  const res = await setPromoCodeActive(id, isActive);
  if (res.status === 200) {
    toast.success(res.message);
  } else {
    toast.error(res.message);
  }
}

export function buildColumns(
  owners: { label: string; value: string }[],
  courses: { label: string; value: string }[]
): ColumnDef<PromoCodeRow>[] {
  return [
    {
      accessorKey: "ownerName",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Owner
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
    },
    {
      accessorKey: "code",
      header: "Code",
      cell: ({ row }) => <span className="font-mono">{row.original.code}</span>,
    },
    {
      accessorKey: "courseTitle",
      header: "Course",
    },
    {
      id: "discount",
      header: "Discount",
      cell: ({ row }) =>
        row.original.discountType === "PERCENTAGE"
          ? `${row.original.discountValue}% off`
          : `ETB ${row.original.discountValue} off`,
    },
    {
      accessorKey: "usageCount",
      header: "Usage",
      cell: ({ row }) => (
        <UsedByDialog
          usageCount={row.original.usageCount}
          usedBy={row.original.usedBy}
        />
      ),
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.isActive ? "default" : "destructive"}>
          {row.original.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Created",
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const locked = row.original.usageCount > 0;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() =>
                  handleToggleActive(row.original.id, !row.original.isActive)
                }
              >
                {row.original.isActive ? "Deactivate" : "Activate"}
              </DropdownMenuItem>
              {locked ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <DropdownMenuItem disabled>Edit</DropdownMenuItem>
                      <DropdownMenuItem disabled>Delete</DropdownMenuItem>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    Used in {row.original.usageCount} registration
                    {row.original.usageCount === 1 ? "" : "s"} — locked
                  </TooltipContent>
                </Tooltip>
              ) : (
                <>
                  <PromoCodeDialog
                    mode="edit"
                    owners={owners}
                    courses={courses}
                    promoCodeId={row.original.id}
                    defaultValues={{
                      ownerId: row.original.ownerId,
                      code: row.original.code,
                      courseId: row.original.courseId ?? GLOBAL_COURSE_VALUE,
                      discountType: row.original.discountType,
                      discountValue: row.original.discountValue,
                    }}
                    triggerLabel="Edit"
                  />
                  <DropdownMenuItem
                    className="text-red-700"
                    onSelect={() => handleDelete(row.original.id)}
                  >
                    Delete
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];
}
