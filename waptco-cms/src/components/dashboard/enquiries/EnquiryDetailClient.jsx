"use client";

import React, { useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import ProtoIcon from "@/components/common/ProtoIcon";
import {
  useEnquiry,
  useOpenEnquiry,
  useUpdateEnquiryStatus,
  useDeleteEnquiry,
  ENQUIRY_STATUSES,
} from "@/hooks/useEnquiries";
import { useI18n } from "@/hooks/useI18n";
import { formatDate, formatDateTime } from "@/utils/formatters";
import { confirmAction } from "@/utils/confirm";

export default function EnquiryDetailClient() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { locale } = useI18n();
  const queryId = searchParams?.get("id") || null;
  const reference = params?.id === "view" ? queryId : params?.id;

  const { data: enquiry, isLoading, isError, refetch } = useEnquiry(reference);
  const openEnquiry = useOpenEnquiry();
  const updateStatus = useUpdateEnquiryStatus();
  const deleteEnquiry = useDeleteEnquiry();

  // Mark as opened/reviewed on initial load if new
  useEffect(() => {
    if (reference && enquiry && (enquiry.status === "New" || enquiry.status === "NEW") && !enquiry.openedAt) {
      openEnquiry.mutate(reference);
    }
  }, [reference, enquiry, openEnquiry]);

  const handleStatusChange = async (nextStatus) => {
    await updateStatus.mutateAsync({ reference, status: nextStatus });
    await refetch();
  };

  const handleDelete = () => {
    confirmAction({
      title: locale === "ar" ? "حذف الاستفسار" : "Delete Enquiry",
      message:
        locale === "ar"
          ? `هل أنت متأكد من رغبتك في حذف هذا الاستفسار (${reference})؟`
          : `Are you sure you want to delete enquiry ${reference}?`,
      confirmLabel: locale === "ar" ? "حذف" : "Delete",
      isDestructive: true,
      onConfirm: async () => {
        await deleteEnquiry.mutateAsync(reference);
        router.push("/dashboard/enquiries");
      },
    });
  };

  if (!reference || (!isLoading && (isError || !enquiry))) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="alert" size={32} />
        <div className="mt-3">
          {locale === "ar" ? "تعذّر العثور على الاستفسار المطلوب." : "Enquiry could not be found."}
        </div>
        <Link href="/dashboard/enquiries" className="btn sm pri mt-3 text-decoration-none">
          {locale === "ar" ? "العودة للاستفسارات" : "Back to enquiries"}
        </Link>
      </div>
    );
  }

  if (isLoading || !enquiry) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="inbox" size={32} />
        <div className="mt-3">{locale === "ar" ? "جارٍ تحميل تفاصيل الاستفسار..." : "Loading enquiry details..."}</div>
      </div>
    );
  }

  const isNew = enquiry.status === "New" || enquiry.status === "NEW";
  const isReviewed = enquiry.status === "Reviewed" || enquiry.status === "IN_REVIEW";
  const statusBadge = isNew
    ? "badge ok"
    : isReviewed
    ? "badge warn"
    : "badge";

  return (
    <div className="enquiry-detail-page">
      {/* Page Header */}
      <div className="ph">
        <div>
          <div className="mb-2">
            <Link
              href="/dashboard/enquiries"
              className="btn sm ghost px-0 text-muted d-inline-flex align-items-center gap-1"
            >
              <ProtoIcon name={locale === "ar" ? "chevronRight" : "chevronLeft"} size={15} />
              <span>{locale === "ar" ? "العودة للاستفسارات" : "Back to enquiries"}</span>
            </Link>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <h1>{enquiry.referenceNumber || enquiry.reference || `#${enquiry.id}`}</h1>
            <span className={statusBadge}>{enquiry.status}</span>
            <span className="badge blue">{enquiry.type}</span>
          </div>
          <p className="mt-1">
            {locale === "ar" ? "تاريخ الإرسال:" : "Submitted on:"} {formatDate(enquiry.createdAt)}
          </p>
        </div>

        <div className="sp" />

        <div className="d-flex align-items-center gap-2">
          {/* Status Changer */}
          <div className="d-flex align-items-center gap-2">
            <label className="small text-muted fw-semibold">{locale === "ar" ? "الحالة:" : "Status:"}</label>
            <select
              className="inp"
              style={{ width: "150px", height: "36px" }}
              value={enquiry.status}
              onChange={(e) => handleStatusChange(e.target.value)}
            >
              {ENQUIRY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn sm dan ghost"
            onClick={handleDelete}
            title="Delete enquiry"
          >
            <ProtoIcon name="trash" size={14} />
            <span>{locale === "ar" ? "حذف" : "Delete"}</span>
          </button>
        </div>
      </div>

      {/* Grid: Details & Message */}
      <div className="row g-4">
        {/* Left Column: Contact & Info */}
        <div className="col-lg-5">
          <div className="card mb-4">
            <div className="card-h">
              <h2>{locale === "ar" ? "بيانات مقدم الطلب" : "Contact Information"}</h2>
            </div>
            <div className="card-b">
              <div className="dl">
                <div>{locale === "ar" ? "الاسم بالكامل" : "Full Name"}</div>
                <div className="fw-semibold">{enquiry.fullName}</div>

                <div>{locale === "ar" ? "البريد الإلكتروني" : "Email Address"}</div>
                <div>
                  <a href={`mailto:${enquiry.email}`} className="text-decoration-none">
                    {enquiry.email}
                  </a>
                </div>

                <div>{locale === "ar" ? "رقم الهاتف" : "Phone Number"}</div>
                <div>
                  {enquiry.phone ? (
                    <a href={`tel:${enquiry.phone}`} className="text-decoration-none">
                      {enquiry.phone}
                    </a>
                  ) : (
                    "—"
                  )}
                </div>

                <div>{locale === "ar" ? "الشركة / المنظمة" : "Company / Entity"}</div>
                <div>{enquiry.company || "—"}</div>

                <div>{locale === "ar" ? "المسمى الوظيفي" : "Job Title"}</div>
                <div>{enquiry.jobTitle || "—"}</div>

                <div>{locale === "ar" ? "الدولة / الموقع" : "Country / Location"}</div>
                <div>{enquiry.country || "—"}</div>

                <div>{locale === "ar" ? "طريقة التواصل المفضلة" : "Preferred Contact"}</div>
                <div>{enquiry.preferredContact || "Email"}</div>
              </div>
            </div>
          </div>

          {/* Audit Card */}
          <div className="card">
            <div className="card-h">
              <h2>{locale === "ar" ? "سجل المتابعة والتدقيق" : "Audit & History"}</h2>
            </div>
            <div className="card-b">
              <div className="dl">
                <div>{locale === "ar" ? "تاريخ الاستلام" : "Created At"}</div>
                <div>{formatDate(enquiry.createdAt)}</div>

                <div>{locale === "ar" ? "آخر تعديل" : "Last Updated"}</div>
                <div>{formatDateTime(enquiry.updatedAt, locale)}</div>

                {enquiry.openedAt && (
                  <>
                    <div>{locale === "ar" ? "تمت المراجعة في" : "Reviewed At"}</div>
                    <div>{formatDate(enquiry.openedAt)}</div>
                  </>
                )}

                {enquiry.reviewedBy && (
                  <>
                    <div>{locale === "ar" ? "بواسطة المشرف" : "Reviewed By"}</div>
                    <div>{enquiry.reviewedBy.name || enquiry.reviewedBy.email}</div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Message & Technical Requirements */}
        <div className="col-lg-7">
          <div className="card mb-4">
            <div className="card-h">
              <h2>{locale === "ar" ? "نص الرسالة والاستفسار" : "Message Content"}</h2>
            </div>
            <div className="card-b">
              {enquiry.subject && (
                <div className="mb-3">
                  <div className="small text-muted mb-1">{locale === "ar" ? "موضوع الرسالة" : "Subject"}</div>
                  <h4 className="fw-semibold">{enquiry.subject}</h4>
                </div>
              )}
              <div className="msg">
                {enquiry.message || (locale === "ar" ? "لا يوجد نص مرفق." : "No message text provided.")}
              </div>
            </div>
          </div>

          {/* Technical Requirements / Project Details */}
          {(enquiry.waterSource || enquiry.flowRate || enquiry.application || enquiry.technicalDetails) && (
            <div className="card">
              <div className="card-h">
                <h2>{locale === "ar" ? "المواصفات الفنية والمتطلبات" : "Technical & Project Details"}</h2>
              </div>
              <div className="card-b">
                <div className="dl">
                  {enquiry.waterSource && (
                    <>
                      <div>{locale === "ar" ? "مصدر المياه" : "Water Source"}</div>
                      <div>{enquiry.waterSource}</div>
                    </>
                  )}
                  {enquiry.flowRate && (
                    <>
                      <div>{locale === "ar" ? "معدل التدفق المطلوب" : "Required Flow Rate"}</div>
                      <div>{enquiry.flowRate}</div>
                    </>
                  )}
                  {enquiry.application && (
                    <>
                      <div>{locale === "ar" ? "التطبيق / المجال" : "Application"}</div>
                      <div>{enquiry.application}</div>
                    </>
                  )}
                  {enquiry.technicalDetails && (
                    <>
                      <div>{locale === "ar" ? "ملاحظات تقنية" : "Technical Notes"}</div>
                      <div>{enquiry.technicalDetails}</div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
