"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProtoIcon from "@/components/common/ProtoIcon";
import {
  getEnquiryDetailUrl,
  useEnquiries,
  useEnquiryTypeOptions,
  useDeleteEnquiry,
  exportEnquiriesCsv,
  ENQUIRY_STATUSES,
} from "@/hooks/useEnquiries";
import { useI18n } from "@/hooks/useI18n";
import { formatDate } from "@/utils/formatters";
import { confirmAction } from "@/utils/confirm";
import LastUpdated from "@/components/shared/LastUpdated";

export default function EnquiriesListPage() {
  const router = useRouter();
  const { locale } = useI18n();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const queryParams = { page };
  if (searchTerm.trim()) queryParams.q = searchTerm.trim();
  if (statusFilter) queryParams.status = statusFilter;
  if (typeFilter) queryParams.type = typeFilter;
  if (fromDate) queryParams.from = fromDate;
  if (toDate) queryParams.to = toDate;

  const { data: enquiriesData, isLoading } = useEnquiries(queryParams);
  const { data: typeOptions = [] } = useEnquiryTypeOptions();
  const deleteEnquiry = useDeleteEnquiry();

  const enquiries = enquiriesData?.data || [];
  const meta = enquiriesData?.meta || {};

  const handleDelete = (enq) => {
    confirmAction({
      title: locale === "ar" ? "حذف الاستفسار" : "Delete Enquiry",
      message:
        locale === "ar"
          ? `هل أنت متأكد من حذف الاستفسار رقم ${enq.referenceNumber || enq.reference || enq.id}؟`
          : `Are you sure you want to delete enquiry ${enq.referenceNumber || enq.reference || enq.id}?`,
      confirmLabel: locale === "ar" ? "حذف" : "Delete",
      isDestructive: true,
      onConfirm: async () => {
        await deleteEnquiry.mutateAsync(enq.referenceNumber || enq.reference || enq.id);
      },
    });
  };

  const handleExport = async () => {
    const p = {};
    if (statusFilter) p.status = statusFilter;
    if (typeFilter) p.type = typeFilter;
    if (fromDate) p.from = fromDate;
    if (toDate) p.to = toDate;
    await exportEnquiriesCsv(p);
  };

  return (
    <div className="enquiries-page">
      {/* Page Header */}
      <div className="ph">
        <div>
          <h1>{locale === "ar" ? "الاستفسارات" : "Enquiries"}</h1>
          <p>
            {locale === "ar"
              ? "الرسائل المرسلة من نموذج الاتصال بالموقع الإلكتروني."
              : "Messages sent from the website contact form. Sample data."}
          </p>
        </div>

        <div className="sp" />

        <button
          type="button"
          className="btn"
          onClick={handleExport}
        >
          <ProtoIcon name="upload" size={16} />
          <span>{locale === "ar" ? "تصدير CSV" : "Export CSV"}</span>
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
              placeholder={locale === "ar" ? "بحث بالاسم أو البريد أو المؤسسة" : "Search name, email or organisation"}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="inp"
            style={{ maxWidth: "200px" }}
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{locale === "ar" ? "جميع الأنواع" : "All types"}</option>
            {typeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label?.[locale] || opt.label?.en || opt.label || opt.value}
              </option>
            ))}
          </select>

          <select
            className="inp"
            style={{ maxWidth: "160px" }}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{locale === "ar" ? "جميع الحالات" : "All statuses"}</option>
            {ENQUIRY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="d-flex align-items-center gap-1">
            <span className="small muted">From</span>
            <input
              type="date"
              className="inp"
              style={{ maxWidth: "150px" }}
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
            />
            <span className="small muted">To</span>
            <input
              type="date"
              className="inp"
              style={{ maxWidth: "150px" }}
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="sp" />

          <span className="small muted">
            {meta.total ?? enquiries.length} of {meta.total ?? enquiries.length}
          </span>
        </div>

        {/* Table */}
        <div className="tbl-wrap">
          {isLoading ? (
            <div className="empty">{locale === "ar" ? "جارٍ التحميل..." : "Loading enquiries..."}</div>
          ) : enquiries.length === 0 ? (
            <div className="empty">{locale === "ar" ? "لا توجد استفسارات مطابقة" : "No enquiries found"}</div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>{locale === "ar" ? "التاريخ" : "Date"}</th>
                  <th>{locale === "ar" ? "آخر تعديل" : "Last Updated"}</th>
                  <th>{locale === "ar" ? "الاسم" : "Name"}</th>
                  <th>{locale === "ar" ? "المؤسسة" : "Organisation"}</th>
                  <th>{locale === "ar" ? "النوع" : "Type"}</th>
                  <th>{locale === "ar" ? "اللغة" : "Lang"}</th>
                  <th>{locale === "ar" ? "الحالة" : "Status"}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {enquiries.map((enq) => {
                  const ref = enq.referenceNumber || enq.reference || enq.id;
                  const isNew = enq.status === "New" || enq.status === "NEW";
                  const isReviewed = enq.status === "Reviewed" || enq.status === "IN_REVIEW";
                  const statusBadgeClass = isNew
                    ? "badge blue"
                    : isReviewed
                    ? "badge cy"
                    : "badge";

                  const langBadge = (enq.language || "en").toUpperCase();

                  return (
                    <tr
                      key={enq.id}
                      className="click"
                      onClick={() => router.push(getEnquiryDetailUrl(ref))}
                    >
                      <td className="muted">{formatDate(enq.receivedAt || enq.createdAt)}</td>
                      <td><LastUpdated value={enq.updatedAt} compact /></td>
                      <td>
                        <Link
                          href={getEnquiryDetailUrl(ref)}
                          className="text-decoration-none"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <b>{enq.fullName}</b>
                        </Link>
                        <div className="small muted">{enq.email}</div>
                      </td>
                      <td>{enq.organisation || enq.company || "—"}</td>
                      <td>{enq.typeName?.en || enq.type}</td>
                      <td>
                        <span className="badge">{langBadge}</span>
                      </td>
                      <td>
                        <span className={statusBadgeClass}>{enq.status}</span>
                      </td>
                      <td className="act" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="ib text-danger"
                          onClick={() => handleDelete(enq)}
                          aria-label="Delete"
                        >
                          <ProtoIcon name="trash" size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {meta.pages > 1 && (
          <div className="toolbar" style={{ borderTop: "1px solid var(--line2)", borderBottom: 0, justifyContent: "space-between" }}>
            <span className="small muted">
              Showing {(page - 1) * 25 + 1}–{Math.min(page * 25, meta.total)} of {meta.total}
            </span>
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <button
                type="button"
                className="btn sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              {Array.from({ length: meta.pages }, (_, i) => (
                <button
                  key={i + 1}
                  type="button"
                  className={`btn sm ${i + 1 === page ? "pri" : ""}`}
                  onClick={() => setPage(i + 1)}
                >
                  {i + 1}
                </button>
              ))}
              <button
                type="button"
                className="btn sm"
                disabled={page >= meta.pages}
                onClick={() => setPage((p) => Math.min(meta.pages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
