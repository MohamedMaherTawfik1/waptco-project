"use client";

import React, { useState } from "react";
import ProtoIcon from "@/components/common/ProtoIcon";
import {
  hasActiveTrashFilters,
  resetTrashFilters,
  useTrash,
  useRestoreTrashItem,
  usePermanentlyDeleteTrashItem,
} from "@/hooks/useTrash";
import { useI18n } from "@/hooks/useI18n";
import { formatDateTime } from "@/utils/formatters";
import LastUpdated from "@/components/shared/LastUpdated";
import { confirmAction } from "@/utils/confirm";

export default function TrashPage() {
  const { locale, t } = useI18n();
  const [searchTerm, setSearchTerm] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");

  const hasFilters = hasActiveTrashFilters({ searchTerm, moduleFilter });
  const handleClearFilters = () => {
    const clean = resetTrashFilters();
    setSearchTerm(clean.searchTerm);
    setModuleFilter(clean.moduleFilter);
  };

  const params = {};
  if (searchTerm.trim()) params.q = searchTerm.trim();
  if (moduleFilter) params.module = moduleFilter;

  const { data, isLoading, refetch } = useTrash(params);
  const restoreItem = useRestoreTrashItem();
  const permanentDelete = usePermanentlyDeleteTrashItem();

  const items = data?.data || [];
  const meta = data?.meta || {};
  const modules = meta?.modules || [];

  const handleRestore = (item) => {
    confirmAction({
      title: locale === "ar" ? "استعادة العنصر المحذوف" : "Restore Trash Item",
      message:
        locale === "ar"
          ? `هل أنت متأكد من رغبتك في استعادة "${item.name}" إلى وحدته الأصلية؟`
          : `Restore "${item.name}" back to active status?`,
      confirmLabel: locale === "ar" ? "استعادة" : "Restore",
      onConfirm: async () => {
        await restoreItem.mutateAsync({ type: item.type, id: item.id });
      },
    });
  };

  const handlePermanentDelete = (item) => {
    confirmAction({
      title: locale === "ar" ? "الحذف النهائي للعنصر" : "Permanently Delete Item",
      message:
        locale === "ar"
          ? `تحذير: هذا الإجراء نهائي ولا يمكن التراجع عنه. هل أنت متأكد من حذف "${item.name}" وجميع ملفاته المرتبطة نهائياً من قاعدة البيانات والتخزين؟`
          : `WARNING: This action cannot be undone. Are you sure you want to permanently purge "${item.name}" and any associated files from storage?`,
      confirmLabel: locale === "ar" ? "حذف نهائي" : "Delete permanently",
      isDestructive: true,
      onConfirm: async () => {
        await permanentDelete.mutateAsync({ type: item.type, id: item.id });
      },
    });
  };

  return (
    <div className="trash-page">
      {/* Page Header */}
      <div className="ph">
        <div>
          <h1>{locale === "ar" ? "سلة المحذوفات" : "Trash & Recovery"}</h1>
          <p>
            {locale === "ar"
              ? "استعادة العناصر المحذوفة مؤقتاً خلال فترة الاستبقاء (30 يوماً) أو حذفها نهائياً"
              : "Recover soft-deleted items within the 30-day retention window or permanently remove them"}
          </p>
        </div>

        <div className="sp" />

        <button
          type="button"
          className="btn sm"
          onClick={() => refetch()}
          disabled={isLoading}
        >
          <ProtoIcon name="restore" size={14} />
          <span>{locale === "ar" ? "تحديث" : "Refresh"}</span>
        </button>
      </div>

      {/* Main Card */}
      <div className="card">
        {/* Toolbar */}
        <div className="toolbar">
          <div className="search">
            <ProtoIcon name="search" size={16} />
            <input
              type="text"
              className="inp"
              placeholder={locale === "ar" ? "بحث في المحذوفات..." : "Search deleted items by name..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="inp"
            style={{ width: "200px" }}
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
          >
            <option value="">{locale === "ar" ? "جميع الوحدات" : "All modules"}</option>
            {modules.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn sm ghost"
            onClick={handleClearFilters}
            disabled={!hasFilters}
            title={t("trash.clearFilters") || (locale === "ar" ? "مسح الفلاتر" : "Clear Filters")}
          >
            <ProtoIcon name="x" size={14} />
            <span>{t("trash.clearFilters") || (locale === "ar" ? "مسح الفلاتر" : "Clear Filters")}</span>
          </button>

          <div className="sp" />

          <span className="badge">
            {items.length} {locale === "ar" ? "عناصر في السلة" : "in trash"}
          </span>
        </div>

        {/* Table */}
        <div className="tbl-wrap">
          {isLoading ? (
            <div className="empty">{locale === "ar" ? "جارٍ التحميل..." : "Loading trash items..."}</div>
          ) : items.length === 0 ? (
            <div className="empty">
              {hasFilters
                ? locale === "ar"
                  ? "لا توجد عناصر محذوفة تطابق معايير البحث"
                  : "No deleted items match your filters"
                : locale === "ar"
                  ? "سلة المحذوفات فارغة"
                  : "Trash is currently empty"}
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>{locale === "ar" ? "اسم العنصر المحذوف" : "Item Name"}</th>
                  <th>{locale === "ar" ? "الوحدة" : "Module / Type"}</th>
                  <th>{locale === "ar" ? "تاريخ الحذف" : "Deleted At"}</th>
                  <th>{locale === "ar" ? "آخر تعديل" : "Last Updated"}</th>
                  <th>{locale === "ar" ? "تاريخ انتهاء الاستبقاء" : "Auto-Purge Date"}</th>
                  <th className="act">{locale === "ar" ? "الإجراءات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={`${item.type}-${item.id}`}>
                    <td>
                      <div className="fw-semibold text-dark">{item.name}</div>
                      <div className="small text-muted">ID: {item.id}</div>
                    </td>
                    <td>
                      <span className="badge cy">{item.type}</span>
                    </td>
                    <td className="small text-muted">
                      {formatDateTime(item.deletedAt, locale)}
                    </td>
                    <td><LastUpdated value={item.updatedAt} compact /></td>
                    <td className="small text-muted">
                      {item.expiresAt ? (
                        <span className="badge warn">
                          {formatDateTime(item.expiresAt, locale)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="act">
                      <div className="d-inline-flex align-items-center gap-2">
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => handleRestore(item)}
                          title="Restore item"
                        >
                          <ProtoIcon name="restore" size={14} />
                          <span>{locale === "ar" ? "استعادة" : "Restore"}</span>
                        </button>
                        <button
                          type="button"
                          className="btn sm dan ghost"
                          onClick={() => handlePermanentDelete(item)}
                          title="Permanent delete"
                        >
                          <ProtoIcon name="trash" size={14} />
                          <span>{locale === "ar" ? "حذف نهائي" : "Purge"}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
