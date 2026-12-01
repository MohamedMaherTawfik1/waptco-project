"use client";

import { useMemo, useState } from "react";
import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    getPaginationRowModel,
} from "@tanstack/react-table";
import { useAuth } from "@/providers/AuthProvider";
import UsersFilter from "./UsersFilter";
import SortableTh from "../../shared/table/SortableTh";
import SortableRow from "../../shared/table/SortableRow";
import { useI18n } from "@/hooks/useI18n";
import LastUpdated from "@/components/shared/LastUpdated";

export default function UsersTable({
    data = [],
    onEdit,
    onDelete,
}) {
    const { t } = useI18n();
    const { user: currentAdmin } = useAuth();
    const [sorting, setSorting] = useState([]);
    const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 20 });
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const normalizedData = useMemo(() => {
        return (data || []).map((item) => ({
            ...item,
            name: item.fullName || item.name || "",
            status: item.active !== false && item.status !== "disabled" ? "Active" : "Inactive",
            last_sign_in: item.lastSignIn
                ? new Date(item.lastSignIn).toLocaleString("en-GB", { timeZone: "Asia/Riyadh" })
                : item.lastSignInAt
                ? new Date(item.lastSignInAt).toLocaleString("en-GB", { timeZone: "Asia/Riyadh" })
                : "—",
            isCurrent: Boolean(item.isCurrentAdmin || (currentAdmin?.id && item.id === currentAdmin.id)),
        }));
    }, [data, currentAdmin]);

    const filteredData = useMemo(() => {
        const q = search.trim().toLowerCase();
        return normalizedData.filter((item) => {
            const matchesSearch =
                !q ||
                String(item.name || "").toLowerCase().includes(q) ||
                String(item.email || "").toLowerCase().includes(q);
            const matchesStatus = !statusFilter || item.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [normalizedData, search, statusFilter]);

    const columns = useMemo(() => [
        { id: "name", accessorKey: "name", header: t("common.name") || "Name", enableSorting: true },
        { id: "email", accessorKey: "email", header: t("common.email") || "Email", enableSorting: true },
        { id: "last_sign_in", accessorKey: "last_sign_in", header: t("admins.lastSignIn") || "Last Sign In", enableSorting: true },
        { id: "updated_at", accessorKey: "updatedAt", header: t("common.lastUpdated", "Last Updated"), enableSorting: true },
        { id: "status", accessorKey: "status", header: t("common.status") || "Status", enableSorting: true },
        { id: "columnActions", header: t("common.actions") || "Actions", enableSorting: false },
    ], [t]);

    const columnOrder = useMemo(() => columns.map((c) => c.id), [columns]);

    const table = useReactTable({
        data: filteredData,
        columns,
        state: { sorting, pagination },
        onSortingChange: setSorting,
        onPaginationChange: setPagination,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    });

    const resetAllFilters = () => {
        setSearch("");
        setStatusFilter("");
        setSorting([]);
    };

    const filteredCount = filteredData.length;
    const pageIndex = table.getState().pagination.pageIndex;
    const pageSize = table.getState().pagination.pageSize;

    const statusBadge = (status) => {
        if (status === "Active") return <span className="badge bg-success-subtle text-success border fsz-11">{t("common.active") || "Active"}</span>;
        return <span className="badge bg-secondary-subtle text-secondary border fsz-11">{t("common.inactive") || "Disabled"}</span>;
    };

    return (
        <>
            <UsersFilter
                search={search}
                onSearchChange={setSearch}
                statusFilter={statusFilter}
                onStatusChange={setStatusFilter}
                onReset={resetAllFilters}
            />

            <div className="table-content">
                <div className="table-responsive position-relative">
                    <table className="table align-middle">
                        <thead>
                            <SortableRow items={columnOrder}>
                                {columnOrder.map((id) => {
                                    if (id === "columnActions") {
                                        return (
                                            <SortableTh id={id} key={id} disabled>
                                                {t("common.actions") || "Actions"}
                                            </SortableTh>
                                        );
                                    }
                                    const col = table.getColumn(id);
                                    return (
                                        <SortableTh
                                            key={id}
                                            id={id}
                                            onClick={col?.getToggleSortingHandler?.()}
                                            sorted={col?.getIsSorted?.()}
                                        >
                                            {columns.find((c) => c.id === id)?.header}
                                        </SortableTh>
                                    );
                                })}
                            </SortableRow>
                        </thead>

                        <tbody>
                            {table.getRowModel().rows.length === 0 ? (
                                <tr>
                                    <td colSpan={columnOrder.length} className="text-center py-5 text-muted fsz-14">
                                        <i className="fal fa-users fa-2x mb-2 d-block opacity-50"></i>
                                        {t("common.noResults")?.replace("{item}", t("nav.admins")) || "No admins found"}
                                    </td>
                                </tr>
                            ) : (
                                table.getRowModel().rows.map((row) => {
                                    const item = row.original;
                                    return (
                                        <SortableRow key={item.id} items={columnOrder}>
                                            {columnOrder.map((colId) => {
                                                if (colId === "name") {
                                                    return (
                                                        <td key={colId} id={colId}>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <span className="fw-semibold text-dark">{item.name}</span>
                                                                {item.isCurrent && (
                                                                    <span className="badge bg-primary-subtle text-primary border fsz-10">
                                                                        {t("admins.you") || "You"}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                    );
                                                }

                                                if (colId === "email") {
                                                    return (
                                                        <td key={colId} id={colId}>
                                                            <span className="fsz-13 text-muted">{item.email}</span>
                                                        </td>
                                                    );
                                                }

                                                if (colId === "last_sign_in") {
                                                    return (
                                                        <td key={colId} id={colId}>
                                                            <span className="fsz-12 text-muted" dir="ltr">
                                                                {item.last_sign_in}
                                                            </span>
                                                        </td>
                                                    );
                                                }

                                                if (colId === "updated_at") {
                                                    return (
                                                        <td key={colId} id={colId}>
                                                            <LastUpdated value={item.updatedAt} compact />
                                                        </td>
                                                    );
                                                }

                                                if (colId === "status") {
                                                    return (
                                                        <td key={colId} id={colId}>
                                                            {statusBadge(item.status)}
                                                        </td>
                                                    );
                                                }

                                                if (colId === "columnActions") {
                                                    return (
                                                        <td key={colId} id={colId} className="text-end">
                                                            <div className="dropdown">
                                                                <button className="btn bg-transparent border-0 p-1" data-bs-toggle="dropdown">
                                                                    <i className="fas fa-ellipsis fsz-14 text-muted"></i>
                                                                </button>
                                                                <ul className="dropdown-menu dropdown-menu-end shadow-sm border-0 rounded-3">
                                                                    <li>
                                                                        <button className="dropdown-item fsz-12 py-2" onClick={() => onEdit?.(item)}>
                                                                            <i className="fal fa-pen me-2 text-muted"></i> {t("common.edit") || "Edit"}
                                                                        </button>
                                                                    </li>
                                                                    {!item.isCurrent && (
                                                                        <li>
                                                                            <button className="dropdown-item text-danger fsz-12 py-2" onClick={() => onDelete?.(item.id)}>
                                                                                <i className="fal fa-trash me-2"></i> {t("common.delete") || "Delete"}
                                                                            </button>
                                                                        </li>
                                                                    )}
                                                                </ul>
                                                            </div>
                                                        </td>
                                                    );
                                                }

                                                return <td key={colId} id={colId}>—</td>;
                                            })}
                                        </SortableRow>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {filteredCount > 0 && (
                    <div className="table-footer d-flex align-items-center justify-content-between p-3 border-top flex-wrap gap-2">
                        <div className="text-muted fsz-12">
                            {t("common.showing")
                                ?.replace("{from}", pageIndex * pageSize + 1)
                                .replace("{to}", Math.min((pageIndex + 1) * pageSize, filteredCount))
                                .replace("{total}", filteredCount) ||
                                `Showing ${pageIndex * pageSize + 1} to ${Math.min((pageIndex + 1) * pageSize, filteredCount)} of ${filteredCount}`}
                        </div>

                        {table.getPageCount() > 1 && (
                            <div className="d-flex align-items-center gap-1">
                                <button
                                    className="btn btn-sm btn-outline-secondary"
                                    onClick={() => table.previousPage()}
                                    disabled={!table.getCanPreviousPage()}
                                >
                                    &lt;
                                </button>
                                <span className="fsz-12 px-2">
                                    {pageIndex + 1} / {table.getPageCount()}
                                </span>
                                <button
                                    className="btn btn-sm btn-outline-secondary"
                                    onClick={() => table.nextPage()}
                                    disabled={!table.getCanNextPage()}
                                >
                                    &gt;
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
