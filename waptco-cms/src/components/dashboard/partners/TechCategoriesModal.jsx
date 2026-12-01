"use client";

import { useState, useEffect } from "react";
import { useI18n } from "@/hooks/useI18n";
import LastUpdated from "@/components/shared/LastUpdated";
import {
  useTechCategories,
  useTechCategoryNextOrder,
  useCreateTechCategory,
  useUpdateTechCategory,
  useDeleteTechCategory,
} from "@/hooks/usePartnersTechnologies";

export default function TechCategoriesModal({ show, onClose }) {
  const { t } = useI18n();
  const { data: categories = [], isLoading } = useTechCategories();
  const { data: nextOrder = 1 } = useTechCategoryNextOrder();
  const createCategory = useCreateTechCategory();
  const updateCategory = useUpdateTechCategory();
  const deleteCategory = useDeleteTechCategory();

  const [editingId, setEditingId] = useState(null);
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [descEn, setDescEn] = useState("");
  const [descAr, setDescAr] = useState("");
  const [order, setOrder] = useState(nextOrder);

  useEffect(() => {
    if (!editingId) {
      setOrder(nextOrder);
    }
  }, [nextOrder, editingId]);

  const handleEdit = (cat) => {
    setEditingId(cat.id);
    setNameEn(cat.name?.en || "");
    setNameAr(cat.name?.ar || "");
    setDescEn(cat.description?.en || "");
    setDescAr(cat.description?.ar || "");
    setOrder(cat.order || 1);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setNameEn("");
    setNameAr("");
    setDescEn("");
    setDescAr("");
    setOrder(nextOrder);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: { en: nameEn.trim(), ar: nameAr.trim() },
      description: { en: descEn.trim(), ar: descAr.trim() },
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
    if (
      !window.confirm(
        t(
          "partners.confirmDeleteCategory",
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
                <i className="fal fa-microchip me-2"></i>
                {t("partners.techCategories", "Technology Categories")}
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Close"
              ></button>
            </div>

            <div className="modal-body p-4">
              {/* Add/Edit Form */}
              <form onSubmit={handleSubmit} className="card p-3 bg-light border mb-4">
                <h6 className="fsz-14 fw-bold mb-3 text-dark">
                  {editingId
                    ? t("partners.editCategory", "Edit Technology Category")
                    : t("partners.addCategory", "Add Technology Category")}
                </h6>
                {editingId && (
                  <div className="mb-3">
                    <LastUpdated value={categories.find((cat) => cat.id === editingId)?.updatedAt} />
                  </div>
                )}
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("partners.categoryNameEn", "Name (EN) *")}
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. Desalination Systems"
                      value={nameEn}
                      onChange={(e) => setNameEn(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("partners.categoryNameAr", "Name (AR) *")}
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control form-control-sm"
                      placeholder="مثال: أنظمة تحلية المياه"
                      value={nameAr}
                      onChange={(e) => setNameAr(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("partners.descEn", "Description (EN)")}
                    </label>
                    <textarea
                      className="form-control form-control-sm"
                      rows="2"
                      value={descEn}
                      onChange={(e) => setDescEn(e.target.value)}
                    ></textarea>
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("partners.descAr", "Description (AR)")}
                    </label>
                    <textarea
                      dir="rtl"
                      className="form-control form-control-sm"
                      rows="2"
                      value={descAr}
                      onChange={(e) => setDescAr(e.target.value)}
                    ></textarea>
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("common.order", "Order *")}
                    </label>
                    <input
                      type="number"
                      min="1"
                      className="form-control form-control-sm"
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
                      : t("partners.createCategory", "Create Category")}
                  </button>
                </div>
              </form>

              {/* Existing Categories Table */}
              <h6 className="fsz-14 fw-bold mb-2 text-dark">
                {t("partners.categoriesList", "Existing Categories")} (
                {categories.length})
              </h6>
              {isLoading ? (
                <div className="p-4 text-center text-muted">
                  <i className="fal fa-spinner fa-spin me-2"></i>
                  {t("common.loading", "Loading...")}
                </div>
              ) : categories.length === 0 ? (
                <div className="p-4 text-center text-muted border rounded">
                  {t("partners.noCategories", "No technology categories found.")}
                </div>
              ) : (
                <div className="table-responsive border rounded">
                  <table className="table table-sm table-hover align-middle mb-0">
                    <thead className="table-light fsz-11 text-muted text-uppercase">
                      <tr>
                        <th style={{ width: "60px" }}>{t("common.order", "Order")}</th>
                        <th>{t("partners.name", "Name")}</th>
                        <th>{t("partners.description", "Description")}</th>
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
                          <td className="fsz-12 text-muted">
                            {cat.description?.en || "—"}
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
