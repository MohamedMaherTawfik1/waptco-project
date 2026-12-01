"use client";

import { useState, useEffect } from "react";
import { useI18n } from "@/hooks/useI18n";
import LastUpdated from "@/components/shared/LastUpdated";
import {
  useResourceCategories,
  useCategoryNextOrder,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from "@/hooks/useResources";

export default function ResourceCategoriesModal({ show, onClose }) {
  const { t, isRtl } = useI18n();
  const { data: categories = [], isLoading } = useResourceCategories();
  const { data: nextOrder = 1 } = useCategoryNextOrder();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [editingId, setEditingId] = useState(null);
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [slug, setSlug] = useState("");
  const [order, setOrder] = useState(nextOrder);
  const [isSlugTouched, setIsSlugTouched] = useState(false);

  useEffect(() => {
    if (!editingId) {
      setOrder(nextOrder);
    }
  }, [nextOrder, editingId]);

  const handleNameEnChange = (val) => {
    setNameEn(val);
    if (!editingId && !isSlugTouched) {
      const generated = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      setSlug(generated);
    }
  };

  const handleEdit = (cat) => {
    setEditingId(cat.id);
    setNameEn(cat.name?.en || "");
    setNameAr(cat.name?.ar || "");
    setSlug(cat.slug || "");
    setOrder(cat.order || 1);
    setIsSlugTouched(true);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setNameEn("");
    setNameAr("");
    setSlug("");
    setOrder(nextOrder);
    setIsSlugTouched(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: { en: nameEn.trim(), ar: nameAr.trim() },
      slug: slug.trim(),
      order: Number(order),
    };

    if (editingId) {
      await updateCategory.mutateAsync({ id: editingId, payload });
    } else {
      await createCategory.mutateAsync(payload);
    }
    handleCancelEdit();
  };

  const handleDelete = async (cat) => {
    if (cat.total > 0) {
      alert(
        t(
          "resources.categoryInUse",
          `Cannot delete category "${cat.name?.en}": it is currently assigned to ${cat.total} resource(s). Reassign or delete those resources first.`
        )
      );
      return;
    }
    if (
      !window.confirm(
        t(
          "resources.confirmDeleteCategory",
          `Are you sure you want to delete category "${cat.name?.en}"?`
        )
      )
    ) {
      return;
    }
    await deleteCategory.mutateAsync(cat.id);
  };

  if (!show) return null;

  return (
    <>
      <div
        className="modal fade show d-block"
        tabIndex="-1"
        style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1055 }}
      >
        <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
          <div className="modal-content border-0 shadow">
            <div className="modal-header border-bottom py-3">
              <h5 className="modal-title fsz-16">
                <i className="fal fa-folders me-2"></i>
                {t("resources.manageCategories", "Manage Resource Categories")}
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Close"
              ></button>
            </div>

            <div className="modal-body p-4">
              {/* Form */}
              <form onSubmit={handleSubmit} className="card p-3 bg-light border mb-4">
                <h6 className="fsz-14 fw-bold mb-3 text-dark">
                  {editingId
                    ? t("resources.editCategory", "Edit Category")
                    : t("resources.addCategory", "Add New Category")}
                </h6>
                {editingId && (
                  <div className="mb-3">
                    <LastUpdated value={categories.find((cat) => cat.id === editingId)?.updatedAt} />
                  </div>
                )}
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("resources.categoryNameEn", "Name (EN) *")}
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. Safety Data Sheets"
                      value={nameEn}
                      onChange={(e) => handleNameEnChange(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("resources.categoryNameAr", "Name (AR) *")}
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control form-control-sm"
                      placeholder="مثال: صحائف بيانات السلامة"
                      value={nameAr}
                      onChange={(e) => setNameAr(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("resources.categorySlug", "Slug (URL identifier) *")}
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. safety-data-sheets"
                      value={slug}
                      onChange={(e) => {
                        setSlug(e.target.value);
                        setIsSlugTouched(true);
                      }}
                      pattern="[a-z0-9\-]+"
                      title="Lowercase letters, numbers, and hyphens only"
                      required
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("common.order", "Order *")}
                    </label>
                    <input
                      type="number"
                      className="form-control form-control-sm"
                      min="1"
                      value={order}
                      onChange={(e) => setOrder(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="d-flex justify-content-end gap-2 mt-3">
                  {editingId && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      onClick={handleCancelEdit}
                    >
                      {t("common.cancel", "Cancel")}
                    </button>
                  )}
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={createCategory.isPending || updateCategory.isPending}
                  >
                    {editingId
                      ? t("common.saveChanges", "Save Changes")
                      : t("resources.createCategory", "Create Category")}
                  </button>
                </div>
              </form>

              {/* Existing Categories Table */}
              <h6 className="fsz-14 fw-bold mb-2 text-dark">
                {t("resources.categoriesList", "Existing Categories")} (
                {categories.length})
              </h6>
              {isLoading ? (
                <div className="p-4 text-center text-muted">
                  <i className="fal fa-spinner fa-spin me-2"></i>
                  {t("common.loading", "Loading...")}
                </div>
              ) : categories.length === 0 ? (
                <div className="p-4 text-center text-muted border rounded">
                  {t("resources.noCategories", "No categories found.")}
                </div>
              ) : (
                <div className="table-responsive border rounded">
                  <table className="table table-sm table-hover align-middle mb-0">
                    <thead className="table-light fsz-11 text-muted text-uppercase">
                      <tr>
                        <th style={{ width: "60px" }}>{t("common.order", "Order")}</th>
                        <th>{t("resources.name", "Name")}</th>
                        <th>{t("resources.slug", "Slug")}</th>
                        <th style={{ width: "90px" }}>{t("resources.files", "Files")}</th>
                        <th style={{ minWidth: "170px" }}>{t("common.lastUpdated", "Last Updated")}</th>
                        <th style={{ width: "90px" }} className="text-end">
                          {t("common.actions", "Actions")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map((cat) => (
                        <tr key={cat.id}>
                          <td>
                            <span className="badge bg-light text-dark border">
                              {cat.order}
                            </span>
                          </td>
                          <td>
                            <div className="fw-semibold fsz-13 text-dark">
                              {cat.name?.en}
                            </div>
                            <div className="text-muted fsz-11" dir="rtl">
                              {cat.name?.ar}
                            </div>
                          </td>
                          <td>
                            <code className="fsz-11">{cat.slug}</code>
                          </td>
                          <td>
                            <span className="badge bg-secondary fsz-11">
                              {cat.published ?? 0} / {cat.total ?? 0}
                            </span>
                          </td>
                          <td><LastUpdated value={cat.updatedAt} compact /></td>
                          <td className="text-end">
                            <div className="d-flex justify-content-end gap-1">
                              <button
                                type="button"
                                className="btn btn-outline-primary btn-sm p-1"
                                title={t("common.edit", "Edit")}
                                onClick={() => handleEdit(cat)}
                              >
                                <i className="fal fa-edit"></i>
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm p-1"
                                title={t("common.delete", "Delete")}
                                onClick={() => handleDelete(cat)}
                                disabled={deleteCategory.isPending}
                              >
                                <i className="fal fa-trash-alt"></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="modal-footer border-top py-2">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onClose}
              >
                {t("common.close", "Close")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
