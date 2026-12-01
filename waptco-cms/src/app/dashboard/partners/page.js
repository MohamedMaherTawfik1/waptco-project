"use client";

import React, { useState } from "react";
import Link from "next/link";
import ProtoIcon from "@/components/common/ProtoIcon";
import {
  usePartners,
  useTechCategories,
  useCreateTechCategory,
  useUpdateTechCategory,
  useDeleteTechCategory,
} from "@/hooks/usePartnersTechnologies";
import { useI18n } from "@/hooks/useI18n";
import { resolveUploadUrl } from "@/utils/publicPath";
import { confirmAction } from "@/utils/confirm";
import LastUpdated from "@/components/shared/LastUpdated";
import {
  RELATIONSHIP_TYPES,
  RELATIONSHIP_TYPE_LABEL_KEYS,
} from "@/hooks/usePartnersTechnologies";

export default function PartnersListPage() {
  const { locale, t } = useI18n();
  const [activeTab, setActiveTab] = useState("partners");
  const [searchTerm, setSearchTerm] = useState("");
  const [relFilter, setRelFilter] = useState("");

  const { data: partnersData, isLoading: isPartnersLoading } = usePartners();
  const { data: categoriesData, isLoading: isCatsLoading } = useTechCategories();
  const createCat = useCreateTechCategory();
  const updateCat = useUpdateTechCategory();
  const deleteCat = useDeleteTechCategory();

  // Category inline modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: { en: "", ar: "" }, order: 1 });

  const allPartners = partnersData?.data || [];
  const categories = Array.isArray(categoriesData)
    ? categoriesData
    : categoriesData?.data || [];

  const filteredPartners = allPartners
    .filter((p) => {
      if (relFilter && p.relationshipType !== relFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const nameEn = p.name?.en?.toLowerCase() || "";
        const nameAr = p.name?.ar?.toLowerCase() || "";
        return nameEn.includes(q) || nameAr.includes(q);
      }
      return true;
    })
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const handleSaveCategory = async () => {
    if (!catForm.name.en?.trim() || !catForm.name.ar?.trim()) {
      alert("Please enter English and Arabic names");
      return;
    }
    if (editingCat) {
      await updateCat.mutateAsync({ id: editingCat.id, payload: catForm });
    } else {
      await createCat.mutateAsync(catForm);
    }
    setCatModalOpen(false);
    setEditingCat(null);
  };

  const handleDeleteCat = (cat) => {
    confirmAction({
      title: locale === "ar" ? "حذف فئة التقنية" : "Delete Technology Category",
      message: `Delete "${cat.name?.en}"?`,
      confirmLabel: locale === "ar" ? "حذف" : "Delete",
      isDestructive: true,
      onConfirm: async () => {
        await deleteCat.mutateAsync(cat.id);
      },
    });
  };

  return (
    <div className="partners-page">
      {/* Page Header */}
      <div className="ph">
        <div>
          <h1>{locale === "ar" ? "الشركاء والتقنيات" : "Partners & Technologies"}</h1>
          <p>
            {locale === "ar"
              ? "شركات المجموعة وشركاء التكنولوجيا المعتمدون المعروضون في صفحة الشركاء."
              : "Group companies and authorised technology partners shown on the Partners page."}
          </p>
        </div>

        <div className="sp" />

        {activeTab === "partners" ? (
          <Link href="/dashboard/partners/new" className="btn pri text-decoration-none">
            <ProtoIcon name="plus" size={16} />
            <span>{locale === "ar" ? "إضافة شريك" : "Add partner"}</span>
          </Link>
        ) : (
          <button
            type="button"
            className="btn pri"
            onClick={() => {
              setEditingCat(null);
              setCatForm({ name: { en: "", ar: "" }, order: categories.length + 1 });
              setCatModalOpen(true);
            }}
          >
            <ProtoIcon name="plus" size={16} />
            <span>{locale === "ar" ? "إضافة فئة" : "Add category"}</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          type="button"
          className={activeTab === "partners" ? "on" : ""}
          onClick={() => setActiveTab("partners")}
        >
          {locale === "ar" ? "الشركاء" : "Partners"}{" "}
          <span className="badge">{allPartners.length}</span>
        </button>
        <button
          type="button"
          className={activeTab === "categories" ? "on" : ""}
          onClick={() => setActiveTab("categories")}
        >
          {locale === "ar" ? "فئات التقنيات" : "Technology categories"}{" "}
          <span className="badge">{categories.length}</span>
        </button>
      </div>

      {activeTab === "partners" ? (
        <div className="card">
          {/* Toolbar */}
          <div className="toolbar">
            <div className="search">
              <ProtoIcon name="search" size={16} />
              <input
                type="text"
                className="inp"
                placeholder={locale === "ar" ? "بحث بالاسم" : "Search by name"}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="inp"
              style={{ maxWidth: "220px" }}
              value={relFilter}
              onChange={(e) => setRelFilter(e.target.value)}
            >
              <option value="">{locale === "ar" ? "جميع أنواع العلاقات" : "All relationship types"}</option>
              {RELATIONSHIP_TYPES.map((relationshipType) => (
                <option key={relationshipType} value={relationshipType}>
                  {t(RELATIONSHIP_TYPE_LABEL_KEYS[relationshipType], relationshipType)}
                </option>
              ))}
            </select>

            <span className="small muted">
              {filteredPartners.length} of {allPartners.length}
            </span>
          </div>

          {/* Table */}
          <div className="tbl-wrap">
            {isPartnersLoading ? (
              <div className="empty">{locale === "ar" ? "جارٍ التحميل..." : "Loading partners..."}</div>
            ) : filteredPartners.length === 0 ? (
              <div className="empty">
                {locale === "ar" ? "لا يوجد شركاء مطابقون للبحث" : "No partners match your filters."}
              </div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{locale === "ar" ? "الشعار" : "Logo"}</th>
                    <th>{locale === "ar" ? "الاسم" : "Name"}</th>
                    <th>{locale === "ar" ? "العلاقة" : "Relationship"}</th>
                    <th>{locale === "ar" ? "القطاع" : "Sector"}</th>
                    <th>{locale === "ar" ? "الحالة" : "Status"}</th>
                    <th>{locale === "ar" ? "آخر تعديل" : "Last Updated"}</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPartners.map((p) => {
                    const logoSrc = p.logo ? resolveUploadUrl(p.logo) : null;
                    const nameEn = p.name?.en || "";
                    const initials = (nameEn.match(/\(([^)]+)\)/) || [0, nameEn.split(" ")[0]])[1]?.slice(0, 5)?.toUpperCase() || "LOG";
                    const isGroup = p.relationshipType === "Group company";
                    const missingAr = (!p.name?.ar ? 1 : 0) + (!p.sector?.ar ? 1 : 0);

                    return (
                      <tr key={p.id} className="click">
                        <td>
                          <span className="logo-chip">
                            {logoSrc ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={logoSrc} alt={nameEn} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
                            ) : (
                              initials
                            )}
                          </span>
                        </td>
                        <td>
                          <Link href={`/dashboard/partners/edit/?id=${encodeURIComponent(p.id)}`} className="text-decoration-none">
                            <b>{nameEn}</b>
                          </Link>
                          {missingAr > 0 && (
                            <div className="small" style={{ color: "var(--warn)" }}>
                              {missingAr} AR missing
                            </div>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${isGroup ? "blue" : "cy"}`}>
                            {t(
                              RELATIONSHIP_TYPE_LABEL_KEYS[p.relationshipType],
                              p.relationshipType
                            )}
                          </span>
                        </td>
                        <td>{p.sector?.en || "—"}</td>
                        <td>
                          <span className={p.published ? "badge ok" : "badge"}>
                            {p.published ? "Published" : "Hidden"}
                          </span>{" "}
                          {p.showInHero && <span className="badge blue">Hero</span>}
                        </td>
                        <td><LastUpdated value={p.updatedAt} compact /></td>
                        <td className="act">
                          <Link href={`/dashboard/partners/edit/?id=${encodeURIComponent(p.id)}`} className="ib" aria-label="Edit">
                            <ProtoIcon name="edit" size={16} />
                          </Link>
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
        /* Technology Categories View */
        <div className="card">
          <div className="tbl-wrap">
            {isCatsLoading ? (
              <div className="empty">Loading categories...</div>
            ) : categories.length === 0 ? (
              <div className="empty">No technology categories defined.</div>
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
                  {categories.map((cat, i) => (
                    <tr key={cat.id}>
                      <td className="muted">{i + 1}</td>
                      <td><b>{cat.name?.en}</b></td>
                      <td className="ar" dir="rtl">{cat.name?.ar}</td>
                      <td><LastUpdated value={cat.updatedAt} compact /></td>
                      <td className="act">
                        <div className="d-inline-flex align-items-center gap-1">
                          <button
                            type="button"
                            className="ib"
                            aria-label="Edit"
                            onClick={() => {
                              setEditingCat(cat);
                              setCatForm({
                                name: { en: cat.name?.en || "", ar: cat.name?.ar || "" },
                                order: cat.order || 1,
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
                            onClick={() => handleDeleteCat(cat)}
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

      {/* Tech Category Modal */}
      {catModalOpen && (
        <div className="ov">
          <div className="modal-box sm">
            <div className="modal-h">
              <h3>{editingCat ? "Edit Category" : "New Technology Category"}</h3>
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
                  placeholder="e.g. Desalination Systems"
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
                  placeholder="مثال: أنظمة التحلية"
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
              <button type="button" className="btn sm pri" onClick={handleSaveCategory}>
                Save Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
