"use client";

import React, { useState } from "react";
import Link from "next/link";
import ProtoIcon from "@/components/common/ProtoIcon";
import {
  getResourceCategoryLabel,
  normalizeResourceCategories,
  useResources,
  useDeleteResource,
  useResourceCategories,
  useCreateResourceCategory,
  useUpdateResourceCategory,
  useDeleteResourceCategory,
} from "@/hooks/useResources";
import { useI18n } from "@/hooks/useI18n";
import { confirmAction } from "@/utils/confirm";
import LastUpdated from "@/components/shared/LastUpdated";

export default function ResourcesListPage() {
  const { locale } = useI18n();
  const [activeTab, setActiveTab] = useState("files");
  const [searchTerm, setSearchTerm] = useState("");
  const [catFilter, setCatFilter] = useState("");

  const { data: resourcesData, isLoading } = useResources();
  const { data: categoriesData, isLoading: isCatsLoading } = useResourceCategories();
  const deleteResource = useDeleteResource();
  const createCat = useCreateResourceCategory();
  const updateCat = useUpdateResourceCategory();
  const deleteCat = useDeleteResourceCategory();

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: { en: "", ar: "" }, order: 1 });

  const allResources = resourcesData?.data || [];
  const categories = normalizeResourceCategories(categoriesData);

  const handleDeleteResource = (resource) => {
    confirmAction({
      title: locale === "ar" ? "حذف المورد" : "Delete Resource",
      message:
        locale === "ar"
          ? `هل أنت متأكد من نقل "${resource.title?.ar || resource.title?.en}" إلى سلة المحذوفات؟`
          : `Move "${resource.title?.en || resource.title?.ar}" to Trash?`,
      confirmLabel: locale === "ar" ? "حذف" : "Delete",
      isDestructive: true,
      onConfirm: async () => {
        await deleteResource.mutateAsync(resource.id);
      },
    });
  };

  const filteredResources = allResources
    .filter((r) => {
      const catId = typeof r.category === "object" ? r.category?.id : r.categoryId;
      const catEn = typeof r.category === "object" ? r.category?.name?.en : (r.categoryName || r.category);
      if (catFilter && catEn !== catFilter && catId !== catFilter && r.categoryId !== catFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const titleEn = r.title?.en?.toLowerCase() || "";
        const titleAr = r.title?.ar?.toLowerCase() || "";
        return titleEn.includes(q) || titleAr.includes(q);
      }
      return true;
    })
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const featuredCount = allResources.filter((r) => r.featured).length;

  const handleSaveCat = async () => {
    if (!catForm.name.en?.trim() || !catForm.name.ar?.trim()) {
      alert("Please fill category names in English and Arabic");
      return;
    }
    if (editingCat) {
      await updateCat?.mutateAsync({ id: editingCat.id, payload: catForm });
    } else {
      await createCat?.mutateAsync(catForm);
    }
    setCatModalOpen(false);
    setEditingCat(null);
  };

  const handleDeleteCat = (cat) => {
    confirmAction({
      title: "Delete Category",
      message: `Delete category "${cat.name?.en}"?`,
      confirmLabel: "Delete",
      isDestructive: true,
      onConfirm: async () => {
        await deleteCat.mutateAsync(cat.id);
      },
    });
  };

  return (
    <div className="resources-page">
      {/* Page Header */}
      <div className="ph">
        <div>
          <h1>{locale === "ar" ? "الموارد والملفات" : "Resources"}</h1>
          <p>
            {locale === "ar"
              ? "الملفات القابلة للتحميل في مكتبة الموارد الفنية."
              : "Downloadable files in the technical resource library."}
          </p>
        </div>

        <div className="sp" />

        {activeTab === "files" ? (
          <Link href="/dashboard/resources/new" className="btn pri text-decoration-none">
            <ProtoIcon name="plus" size={16} />
            <span>{locale === "ar" ? "إضافة ملف" : "Add file"}</span>
          </Link>
        ) : (
          <button
            type="button"
            className="btn pri"
            onClick={() => {
              setEditingCat(null);
              const nextCatOrder =
                categories.reduce((max, c) => Math.max(max, Number(c.order) || 0), 0) + 1;
              setCatForm({ name: { en: "", ar: "" }, order: nextCatOrder });
              setCatModalOpen(true);
            }}
          >
            <ProtoIcon name="plus" size={16} />
            <span>{locale === "ar" ? "إضافة تصنيف" : "Add category"}</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          type="button"
          className={activeTab === "files" ? "on" : ""}
          onClick={() => setActiveTab("files")}
        >
          {locale === "ar" ? "الملفات" : "Files"}{" "}
          <span className="badge">{allResources.length}</span>
        </button>
        <button
          type="button"
          className={activeTab === "categories" ? "on" : ""}
          onClick={() => setActiveTab("categories")}
        >
          {locale === "ar" ? "التصنيفات" : "Categories"}{" "}
          <span className="badge">{categories.length}</span>
        </button>
      </div>

      {activeTab === "files" ? (
        <div className="card">
          {/* Toolbar */}
          <div className="toolbar">
            <div className="search">
              <ProtoIcon name="search" size={16} />
              <input
                type="text"
                className="inp"
                placeholder={locale === "ar" ? "بحث بالعنوان" : "Search by title"}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="inp"
              style={{ maxWidth: "240px" }}
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
            >
              <option value="">{locale === "ar" ? "جميع التصنيفات" : "All categories"}</option>
              {categories.map((c) => (
                <option key={c.id || c.name?.en} value={c.id || c.name?.en}>
                  {getResourceCategoryLabel(c, locale)}
                </option>
              ))}
            </select>

            <span className="small muted">
              {filteredResources.length} of {allResources.length} · {featuredCount}/3 featured
            </span>
          </div>

          {/* Table */}
          <div className="tbl-wrap">
            {isLoading ? (
              <div className="empty">{locale === "ar" ? "جارٍ التحميل..." : "Loading resources..."}</div>
            ) : filteredResources.length === 0 ? (
              <div className="empty">{locale === "ar" ? "لا توجد ملفات" : "No resources found"}</div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{locale === "ar" ? "العنوان" : "Title"}</th>
                    <th>{locale === "ar" ? "التصنيف" : "Category"}</th>
                    <th>{locale === "ar" ? "الصيغة" : "Format"}</th>
                    <th>{locale === "ar" ? "الملف" : "File"}</th>
                    <th>{locale === "ar" ? "مميز" : "Featured"}</th>
                    <th>{locale === "ar" ? "الحالة" : "Status"}</th>
                    <th>{locale === "ar" ? "آخر تعديل" : "Last Updated"}</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredResources.map((r) => {
                    const titleEn = r.title?.en || "";
                    const missingAr = (!r.title?.ar ? 1 : 0) + (!r.description?.ar && r.description?.en ? 1 : 0);
                    const fileObj = r.fileEn || r.file;
                    const isListing = r.format === "Listing";
                    const fileSizeMb = fileObj?.size ? (fileObj.size / (1024 * 1024)).toFixed(1) : r.fileSizeMb || "1.2";
                    const pageText = r.pageCount ? ` · ${r.pageCount} page${r.pageCount > 1 ? "s" : ""}` : "";

                    const categoryLabel =
                      r.categoryName ||
                      getResourceCategoryLabel(r.category, locale) ||
                      "—";
                    const isPublished =
                      r.published !== undefined ? Boolean(r.published) : r.status === "Published";

                    return (
                      <tr key={r.id} className="click">
                        <td>
                          <Link href={`/dashboard/resources/edit/?id=${encodeURIComponent(r.id)}`} className="text-decoration-none">
                            <b>{titleEn}</b>
                          </Link>
                          {missingAr > 0 && (
                            <div className="small" style={{ color: "var(--warn)" }}>
                              {missingAr} AR missing
                            </div>
                          )}
                        </td>
                        <td>{categoryLabel}</td>
                        <td className="muted">
                          {r.format || "PDF"}{pageText}
                        </td>
                        <td>
                          {isListing ? (
                            <span className="muted small">No file needed</span>
                          ) : (r.fileEn || r.fileUrlEn) ? (
                            <span className="badge ok">
                              <ProtoIcon name="check" size={12} /> {fileSizeMb} MB
                            </span>
                          ) : (
                            <span className="badge">Not supplied</span>
                          )}
                        </td>
                        <td>
                          {r.featured ? (
                            <span className="badge blue">Featured</span>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                        <td>
                          <span className={isPublished ? "badge ok" : "badge"}>
                            {isPublished ? "Published" : "Hidden"}
                          </span>
                        </td>
                        <td><LastUpdated value={r.updatedAt} compact /></td>
                        <td className="act">
                          <div className="d-inline-flex align-items-center gap-1">
                            <Link
                              href={`/dashboard/resources/edit/?id=${encodeURIComponent(r.id)}`}
                              className="ib"
                              aria-label={locale === "ar" ? "تعديل" : "Edit"}
                              title={locale === "ar" ? "تعديل" : "Edit"}
                            >
                              <ProtoIcon name="edit" size={16} />
                            </Link>
                            <button
                              type="button"
                              className="ib text-danger"
                              aria-label={locale === "ar" ? "حذف" : "Delete"}
                              title={locale === "ar" ? "حذف" : "Delete"}
                              onClick={() => handleDeleteResource(r)}
                            >
                              <ProtoIcon name="trash" size={16} />
                            </button>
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
      ) : (
        /* Categories Tab */
        <div className="card">
          <div className="tbl-wrap">
            {isCatsLoading ? (
              <div className="empty">Loading categories...</div>
            ) : categories.length === 0 ? (
              <div className="empty">No resource categories found.</div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th style={{ width: "50px" }}>#</th>
                    <th>Name (EN)</th>
                    <th>Name (AR)</th>
                    <th>{locale === "ar" ? "آخر تعديل" : "Last Updated"}</th>
                    <th className="act"></th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c, i) => (
                    <tr key={c.id || i}>
                      <td className="muted">{i + 1}</td>
                      <td><b>{c.name?.en}</b></td>
                      <td className="ar" dir="rtl">{c.name?.ar}</td>
                      <td><LastUpdated value={c.updatedAt} compact /></td>
                      <td className="act">
                        <div className="d-inline-flex align-items-center gap-1">
                          <button
                            type="button"
                            className="ib"
                            aria-label="Edit"
                            onClick={() => {
                              setEditingCat(c);
                              setCatForm({
                                name: { en: c.name?.en || "", ar: c.name?.ar || "" },
                                order: c.order || 1,
                              });
                              setCatModalOpen(true);
                            }}
                          >
                            <ProtoIcon name="edit" size={16} />
                          </button>
                          <button
                            type="button"
                            className="ib text-danger"
                            aria-label="Delete"
                            onClick={() => handleDeleteCat(c)}
                          >
                            <ProtoIcon name="trash" size={16} />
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
      )}

      {/* Category Modal */}
      {catModalOpen && (
        <div className="ov">
          <div className="modal-box sm">
            <div className="modal-h">
              <h3>{editingCat ? "Edit Category" : "New Category"}</h3>
              <button type="button" className="ib" onClick={() => setCatModalOpen(false)}>
                <ProtoIcon name="x" size={16} />
              </button>
            </div>
            <div className="modal-b">
              <div className="fld">
                <label className="lbl">Name (EN) *</label>
                <input
                  type="text"
                  className="inp"
                  value={catForm.name.en}
                  onChange={(e) => setCatForm({ ...catForm, name: { ...catForm.name, en: e.target.value } })}
                  placeholder="e.g. Technical Data Sheets"
                />
              </div>
              <div className="fld">
                <label className="lbl">Name (AR) *</label>
                <input
                  type="text"
                  dir="rtl"
                  className="inp"
                  value={catForm.name.ar}
                  onChange={(e) => setCatForm({ ...catForm, name: { ...catForm.name, ar: e.target.value } })}
                  placeholder="مثال: أوراق البيانات الفنية"
                />
              </div>
              <div className="fld">
                <label className="lbl">Display Order</label>
                <input
                  type="number"
                  className="inp"
                  value={catForm.order}
                  onChange={(e) => setCatForm({ ...catForm, order: parseInt(e.target.value) || 1 })}
                />
              </div>
            </div>
            <div className="modal-f">
              <button type="button" className="btn sm ghost" onClick={() => setCatModalOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn sm pri" onClick={handleSaveCat}>
                Save Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
