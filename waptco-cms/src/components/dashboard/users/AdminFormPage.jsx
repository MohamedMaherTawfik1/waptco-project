"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import ProtoIcon from "@/components/common/ProtoIcon";
import EditorLayout from "@/components/editor/EditorLayout";
import SectionCard from "@/components/editor/SectionCard";
import { useAddUser, useUpdateUser } from "@/hooks/useUsers";
import { useI18n } from "@/hooks/useI18n";
import { toast } from "react-hot-toast";

export default function AdminFormPage({ initialData = null, isNew = false }) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const addUser = useAddUser();
  const updateUser = useUpdateUser();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    active: true,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm({
        fullName: initialData.fullName || initialData.name || "",
        email: initialData.email || "",
        password: "",
        confirmPassword: "",
        active: initialData.active !== undefined ? Boolean(initialData.active) : true,
      });
      setShowPassword(false);
      setShowConfirmPassword(false);
      setIsDirty(false);
    }
  }, [initialData]);

  const updateField = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
    setIsDirty(true);
  };

  const handleDiscard = () => {
    if (initialData) {
      setForm({
        fullName: initialData.fullName || initialData.name || "",
        email: initialData.email || "",
        password: "",
        confirmPassword: "",
        active: initialData.active !== undefined ? Boolean(initialData.active) : true,
      });
      setIsDirty(false);
      toast.success(locale === "ar" ? "تم التراجع عن التعديلات" : "Changes discarded");
    } else {
      router.push("/dashboard/users");
    }
  };

  const handleSave = async () => {
    if (!form.fullName.trim()) {
      toast.error(locale === "ar" ? "يرجى إدخال اسم المشرف" : "Full name is required");
      return;
    }
    if (!form.email.trim()) {
      toast.error(locale === "ar" ? "يرجى إدخال البريد الإلكتروني" : "Email is required");
      return;
    }

    if (isNew) {
      if (!form.password) {
        toast.error(locale === "ar" ? "يرجى تعيين كلمة المرور" : "Password is required");
        return;
      }
      if (form.password.length < 8) {
        toast.error(locale === "ar" ? "كلمة المرور يجب ألا تقل عن 8 خانات" : "Password must be at least 8 characters");
        return;
      }
      if (form.password !== form.confirmPassword) {
        toast.error(locale === "ar" ? "كلمتا المرور غير متطابقتين" : "Passwords do not match");
        return;
      }
    } else {
      if (form.password) {
        if (form.password.length < 8) {
          toast.error(locale === "ar" ? "كلمة المرور يجب ألا تقل عن 8 خانات" : "New password must be at least 8 characters");
          return;
        }
        if (form.password !== form.confirmPassword) {
          toast.error(locale === "ar" ? "كلمتا المرور غير متطابقتين" : "Passwords do not match");
          return;
        }
      }
    }

    setIsSaving(true);
    try {
      if (isNew) {
        await addUser.mutateAsync({
          fullName: form.fullName,
          email: form.email,
          password: form.password,
          confirmPassword: form.confirmPassword,
          active: form.active,
        });
      } else {
        const payload = {
          id: initialData.id,
          fullName: form.fullName,
          email: form.email,
          active: form.active,
        };
        if (form.password) {
          payload.newPassword = form.password;
          payload.confirmPassword = form.confirmPassword;
        }
        await updateUser.mutateAsync(payload);
      }

      setIsDirty(false);
      router.push("/dashboard/users");
    } catch (e) {
      // Handled in onError
    } finally {
      setIsSaving(false);
    }
  };

  const sectionsList = useMemo(() => [
    { id: "sec-profile", title: locale === "ar" ? "الملف التعريفي والبريد" : "Profile & Email", missingAr: 0 },
    { id: "sec-security", title: locale === "ar" ? "كلمة المرور والأمان" : "Security & Password", missingAr: 0 },
    { id: "sec-status", title: locale === "ar" ? "حالة الحساب والصلاحيات" : "Account Status", missingAr: 0 },
  ], [locale]);

  return (
    <EditorLayout
      title={
        isNew
          ? locale === "ar" ? "إضافة مشرف جديد" : "Add Administrator"
          : `${locale === "ar" ? "تعديل حساب المشرف —" : "Administrator —"} ${form.fullName || "User"}`
      }
      lastUpdatedAt={initialData?.updatedAt}
      subtitle={
        isNew
          ? locale === "ar" ? "إنشاء حساب مشرف جديد للوحة التحكم" : "Create a new admin user with access to WAPTCO Control Panel"
          : `Admin ID: ${initialData?.id} • Email: ${form.email}`
      }
      backUrl="/dashboard/users"
      backLabel={locale === "ar" ? "العودة للمشرفين" : "Back to administrators"}
      sections={sectionsList}
      missingArCount={0}
      isDirty={isDirty}
      isSaving={isSaving}
      onSave={handleSave}
      onDiscard={handleDiscard}
    >
      {/* Section 1: Profile & Email */}
      <SectionCard
        id="sec-profile"
        num={1}
        title={locale === "ar" ? "البيانات الشخصية والبريد" : "Profile Information"}
        note="Full administrator name and email used for authentication"
      >
        <div className="fld">
          <label className="lbl">{locale === "ar" ? "الاسم الكامل للمشرف" : "Full Name"} *</label>
          <input
            type="text"
            className="inp"
            value={form.fullName}
            onChange={(e) => updateField("fullName", e.target.value)}
            placeholder="e.g. WAPTCO Lead Administrator"
          />
        </div>

        <div className="fld">
          <label className="lbl">{locale === "ar" ? "البريد الإلكتروني لتسجيل الدخول" : "Email Address"} *</label>
          <input
            type="email"
            className="inp"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            placeholder="admin@waptco.com.sa"
          />
        </div>
      </SectionCard>

      {/* Section 2: Security & Password */}
      <SectionCard
        id="sec-security"
        num={2}
        title={locale === "ar" ? "الأمان وكلمة المرور" : "Security & Password"}
        note={isNew ? "Set a secure password (min 8 chars)" : "Leave blank to keep existing password unchanged"}
      >
        <div className="row g-3">
          <div className="col-md-6">
            <div className="fld">
              <label className="lbl" htmlFor="admin-password">
                {isNew
                  ? locale === "ar" ? "كلمة المرور *" : "Password *"
                  : locale === "ar" ? "كلمة المرور الجديدة (اختياري)" : "New Password (Optional)"}
              </label>
              <div className="pw-wrapper">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  className="inp"
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="pw-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? t("admins.hidePassword") : t("admins.showPassword")}
                  aria-pressed={showPassword}
                  title={showPassword ? t("admins.hidePassword") : t("admins.showPassword")}
                >
                  <ProtoIcon name={showPassword ? "eyeoff" : "eye"} size={16} />
                </button>
              </div>
            </div>
          </div>

          <div className="col-md-6">
            <div className="fld">
              <label className="lbl" htmlFor="admin-confirm-password">
                {locale === "ar" ? "تأكيد كلمة المرور" : "Confirm Password"}
              </label>
              <div className="pw-wrapper">
                <input
                  id="admin-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  className="inp"
                  value={form.confirmPassword}
                  onChange={(e) => updateField("confirmPassword", e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="pw-toggle-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? t("admins.hideConfirmPassword")
                      : t("admins.showConfirmPassword")
                  }
                  aria-pressed={showConfirmPassword}
                  title={
                    showConfirmPassword
                      ? t("admins.hideConfirmPassword")
                      : t("admins.showConfirmPassword")
                  }
                >
                  <ProtoIcon name={showConfirmPassword ? "eyeoff" : "eye"} size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Section 3: Account Status */}
      <SectionCard
        id="sec-status"
        num={3}
        title={locale === "ar" ? "حالة تفعيل الحساب" : "Account Status & Permissions"}
        note="Active accounts can sign in and manage dashboard modules"
      >
        <div className="fld">
          <label className="lbl">{locale === "ar" ? "تفعيل الحساب" : "Account Active Status"}</label>
          <div className="togrow mt-2">
            <label className="tog">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => updateField("active", e.target.checked)}
              />
              <span />
            </label>
            <span className="small fw-semibold">
              {form.active
                ? locale === "ar" ? "الحساب مفعّل ويمكنه الدخول" : "Account active (permitted to sign in)"
                : locale === "ar" ? "الحساب معطل وممنوع من الدخول" : "Account suspended / disabled"}
            </span>
          </div>
        </div>
      </SectionCard>
    </EditorLayout>
  );
}
