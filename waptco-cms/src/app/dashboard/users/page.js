"use client";

import React, { useState } from "react";
import Link from "next/link";
import ProtoIcon from "@/components/common/ProtoIcon";
import { canRemoveAdmin, getAdminEditUrl, useUsers, useDeleteUser } from "@/hooks/useUsers";
import { useAuth } from "@/providers/AuthProvider";
import { useI18n } from "@/hooks/useI18n";
import { formatLastSignIn } from "@/utils/formatters";
import { confirmAction } from "@/utils/confirm";
import LastUpdated from "@/components/shared/LastUpdated";

export default function AdminUsersListPage() {
  const { locale } = useI18n();
  const { user: currentUser } = useAuth();
  const { data: admins = [], isLoading, refetch } = useUsers();
  const deleteUser = useDeleteUser();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredAdmins = admins.filter((a) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const name = (a.fullName || a.name || "").toLowerCase();
    const email = (a.email || "").toLowerCase();
    return name.includes(term) || email.includes(term);
  });

  const handleDelete = (admin) => {
    if (!canRemoveAdmin(admin, currentUser)) return;
    confirmAction({
      title: locale === "ar" ? "حذف المشرف" : "Delete Administrator",
      message:
        locale === "ar"
          ? `هل أنت متأكد من رغبتك في حذف حساب "${admin.fullName || admin.email}"؟`
          : `Are you sure you want to delete administrator account "${admin.fullName || admin.email}"?`,
      confirmLabel: locale === "ar" ? "حذف" : "Delete",
      isDestructive: true,
      onConfirm: async () => {
        await deleteUser.mutateAsync(admin.id);
      },
    });
  };

  return (
    <div className="users-page">
      {/* Page Header */}
      <div className="ph">
        <div>
          <h1>{locale === "ar" ? "إدارة المشرفين (Admin)" : "System Administrators"}</h1>
          <p>
            {locale === "ar"
              ? "إدارة حسابات المشرفين وصلاحيات الدخول لكافة أقسام لوحة التحكم"
              : "Manage administrator accounts, authentication credentials, and system access"}
          </p>
        </div>

        <div className="sp" />

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn sm"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <ProtoIcon name="restore" size={14} />
            <span>{locale === "ar" ? "تحديث" : "Refresh"}</span>
          </button>

          <Link href="/dashboard/users/new" className="btn sm pri text-decoration-none">
            <ProtoIcon name="plus" size={14} />
            <span>{locale === "ar" ? "+ إضافة مشرف جديد" : "+ Add administrator"}</span>
          </Link>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="card">
        {/* Toolbar */}
        <div className="toolbar">
          <div className="search">
            <ProtoIcon name="search" size={16} />
            <input
              type="text"
              className="inp"
              placeholder={locale === "ar" ? "بحث بالاسم أو البريد..." : "Search by name or email..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="sp" />

          <span className="badge">
            {filteredAdmins.length} {locale === "ar" ? "مشرفين" : "admins"}
          </span>
        </div>

        {/* Table */}
        <div className="tbl-wrap">
          {isLoading ? (
            <div className="empty">{locale === "ar" ? "جارٍ التحميل..." : "Loading administrators..."}</div>
          ) : filteredAdmins.length === 0 ? (
            <div className="empty">{locale === "ar" ? "لا يوجد مشرفين مطابقين" : "No administrators found"}</div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: "50px" }}></th>
                  <th>{locale === "ar" ? "الاسم" : "Administrator Name"}</th>
                  <th>{locale === "ar" ? "البريد الإلكتروني" : "Email Address"}</th>
                  <th>{locale === "ar" ? "الحالة" : "Status"}</th>
                  <th>{locale === "ar" ? "آخر تسجيل دخول" : "Last Sign-In"}</th>
                  <th>{locale === "ar" ? "آخر تعديل" : "Last Updated"}</th>
                  <th className="act">{locale === "ar" ? "الإجراءات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {filteredAdmins.map((admin) => {
                  const name = admin.fullName || admin.name || "Admin";
                  const initials = name
                    .split(" ")
                    .map((w) => w[0])
                    .filter(Boolean)
                    .slice(0, 2)
                    .join("")
                    .toUpperCase() || "AD";

                  return (
                    <tr key={admin.id} className="click">
                      <td>
                        <div className="av" style={{ width: "32px", height: "32px", fontSize: "11px" }}>
                          {initials}
                        </div>
                      </td>
                      <td>
                        <Link href={getAdminEditUrl(admin.id)} className="fw-semibold text-dark text-decoration-none">
                          {name}
                        </Link>
                      </td>
                      <td>
                        <code>{admin.email}</code>
                      </td>
                      <td>
                        {admin.active ? (
                          <span className="badge ok">{locale === "ar" ? "نشط" : "Active"}</span>
                        ) : (
                          <span className="badge err">{locale === "ar" ? "معطل" : "Inactive"}</span>
                        )}
                      </td>
                      <td className="small text-muted">
                        {formatLastSignIn(admin.lastSignInAt ?? admin.lastSignIn, locale)}
                      </td>
                      <td><LastUpdated value={admin.updatedAt} compact /></td>
                      <td className="act">
                        <div className="d-inline-flex align-items-center justify-content-end gap-1">
                          <Link
                            href={getAdminEditUrl(admin.id)}
                            className="btn sm ghost"
                            title={locale === "ar" ? "تعديل" : "Edit"}
                          >
                            <ProtoIcon name="edit" size={14} />
                          </Link>
                          {canRemoveAdmin(admin, currentUser) && (
                            <button
                              type="button"
                              className="btn sm dan ghost"
                              onClick={() => handleDelete(admin)}
                              title={locale === "ar" ? "حذف" : "Delete"}
                            >
                              <ProtoIcon name="trash" size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
