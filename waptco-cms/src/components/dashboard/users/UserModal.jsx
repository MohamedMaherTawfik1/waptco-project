"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/hooks/useI18n";
import LastUpdated from "@/components/shared/LastUpdated";

const emptyForm = () => ({
    fullName: "",
    email: "",
    active: true,
    password: "",
    confirmPassword: "",
});

export default function UserModal({ isOpen, onClose, onSave, user }) {
    const { t } = useI18n();
    const [formData, setFormData] = useState(emptyForm);
    const [isMounted, setIsMounted] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [saving, setSaving] = useState(false);
    const [validationError, setValidationError] = useState("");

    useEffect(() => {
        setIsMounted(true);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        setShowPassword(false);
        setShowConfirmPassword(false);
        setValidationError("");

        if (user) {
            setFormData({
                fullName: user.fullName || user.name || "",
                email: user.email || "",
                active: user.active !== false && user.status !== "disabled",
                password: "",
                confirmPassword: "",
            });
        } else {
            setFormData(emptyForm());
        }
    }, [isOpen, user]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setValidationError("");

        if (!formData.fullName.trim()) {
            setValidationError(t("admins.nameRequired") || "Full name is required.");
            return;
        }

        if (!formData.email.trim()) {
            setValidationError(t("admins.emailRequired") || "Enter a valid email address.");
            return;
        }

        // On create: password is required
        if (!user) {
            if (!formData.password) {
                setValidationError(t("admins.passwordRequired") || "Password is required.");
                return;
            }
            if (formData.password.length < 8) {
                setValidationError(t("admins.passwordPolicy") || "Use 8+ characters with an uppercase letter, a number and a symbol.");
                return;
            }
            if (formData.password !== formData.confirmPassword) {
                setValidationError(t("admins.passwordsDontMatch") || "Passwords don’t match.");
                return;
            }
        } else {
            // On edit: if password entered, validate
            if (formData.password || formData.confirmPassword) {
                if (formData.password.length < 8) {
                    setValidationError(t("admins.passwordPolicy") || "Use 8+ characters with an uppercase letter, a number and a symbol.");
                    return;
                }
                if (formData.password !== formData.confirmPassword) {
                    setValidationError(t("admins.passwordsDontMatch") || "Passwords don’t match.");
                    return;
                }
            }
        }

        if (saving) return;

        setSaving(true);
        try {
            await onSave({
                id: user?.id,
                fullName: formData.fullName.trim(),
                email: formData.email.trim(),
                active: formData.active,
                password: formData.password || undefined,
                confirmPassword: formData.confirmPassword || undefined,
                newPassword: formData.password || undefined,
            });
            onClose();
        } catch (err) {
            setValidationError(err?.message || "Operation failed");
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen || !isMounted) return null;

    return createPortal(
        <>
            <div className="modal-backdrop fade show"></div>
            <div className="modal fade show d-block" tabIndex="-1">
                <div className="modal-dialog modal-dialog-centered">
                    <div className="modal-content border-0 shadow-lg radius-15">
                        <div className="modal-header border-bottom py-3">
                            <h5 className="modal-title fw-bold">
                                {user ? (t("admins.edit") || "Edit Admin") : (t("admins.addTitle") || "Add New Admin")}
                            </h5>
                            <button
                                type="button"
                                className="btn-close"
                                onClick={onClose}
                                aria-label={t("common.close")}
                                disabled={saving}
                            ></button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="modal-body p-4">
                                {user?.updatedAt && <div className="mb-3"><LastUpdated value={user.updatedAt} /></div>}
                                {validationError && (
                                    <div className="alert alert-danger py-2 fsz-13 mb-3">
                                        <i className="fal fa-exclamation-circle me-2"></i>
                                        {validationError}
                                    </div>
                                )}

                                <div className="mb-3">
                                    <label className="form-label fsz-13 fw-semibold">
                                        {t("common.name") || "Full Name"} <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="fullName"
                                        className="form-control"
                                        value={formData.fullName}
                                        onChange={handleChange}
                                        placeholder="e.g. Abdullah Al-Mansoor"
                                        required
                                        disabled={saving}
                                    />
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fsz-13 fw-semibold">
                                        {t("common.email") || "Email"} <span className="text-danger">*</span>
                                    </label>
                                    <input
                                        type="email"
                                        name="email"
                                        className="form-control"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="name@waptco.com.sa"
                                        required
                                        disabled={saving}
                                    />
                                </div>

                                {user && (
                                    <div className="mb-3 form-check form-switch pt-2">
                                        <input
                                            className="form-check-input"
                                            type="checkbox"
                                            role="switch"
                                            id="adminActiveSwitch"
                                            name="active"
                                            checked={formData.active}
                                            onChange={handleChange}
                                            disabled={saving || Boolean(user?.isCurrentAdmin)}
                                        />
                                        <label className="form-check-label fsz-13 fw-semibold" htmlFor="adminActiveSwitch">
                                            {t("common.activeStatus") || "Active Account"}
                                        </label>
                                        {user?.isCurrentAdmin && (
                                            <div className="text-muted fsz-11 mt-1">
                                                {t("admins.cannotDisableSelf") || "You cannot disable your own active account"}
                                            </div>
                                        )}
                                    </div>
                                )}

                                <hr className="my-3 opacity-25" />

                                <div className="mb-3">
                                    <label className="form-label fsz-13 fw-semibold">
                                        {user ? (t("admins.newPassword") || "New Password (leave blank to keep current)") : (t("common.password") || "Password")}
                                        {!user && <span className="text-danger"> *</span>}
                                    </label>
                                    <div className="input-group">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            name="password"
                                            className="form-control"
                                            value={formData.password}
                                            onChange={handleChange}
                                            placeholder="••••••••"
                                            disabled={saving}
                                        />
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            aria-label={showPassword ? t("admins.hidePassword") : t("admins.showPassword")}
                                            aria-pressed={showPassword}
                                            title={showPassword ? t("admins.hidePassword") : t("admins.showPassword")}
                                        >
                                            <i className={`fal ${showPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
                                        </button>
                                    </div>
                                    <div className="text-muted fsz-11 mt-1">
                                        {t("admins.passwordHint") || "Must be 8+ characters with uppercase letter, digit, and symbol."}
                                    </div>
                                </div>

                                {(formData.password || !user) && (
                                    <div className="mb-3">
                                        <label className="form-label fsz-13 fw-semibold">
                                            {t("admins.confirmPassword") || "Confirm Password"}
                                            {!user && <span className="text-danger"> *</span>}
                                        </label>
                                        <div className="input-group">
                                            <input
                                                type={showConfirmPassword ? "text" : "password"}
                                                name="confirmPassword"
                                                className="form-control"
                                                value={formData.confirmPassword}
                                                onChange={handleChange}
                                                placeholder="••••••••"
                                                disabled={saving}
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-outline-secondary"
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
                                                <i className={`fal ${showConfirmPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="modal-footer border-top py-3">
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary btn-sm px-3"
                                    onClick={onClose}
                                    disabled={saving}
                                >
                                    {t("common.cancel") || "Cancel"}
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-primary btn-sm px-4"
                                    disabled={saving}
                                >
                                    {saving ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                            {t("common.saving") || "Saving..."}
                                        </>
                                    ) : (
                                        t("common.save") || "Save"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </>,
        document.body
    );
}
