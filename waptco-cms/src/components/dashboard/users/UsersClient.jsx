"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import PageHeader from "@/components/layout/PageHeader";
import UsersTable from "./UsersTable";
import UserModal from "./UserModal";
import { confirmAction } from "@/utils/confirm";
import { useUsers, useAddUser, useUpdateUser, useDeleteUser } from "@/hooks/useUsers";
import { useAuth } from "@/providers/AuthProvider";
import { toast } from "react-hot-toast";
import { useI18n } from "@/hooks/useI18n";

export default function UsersClient() {
    const { t } = useI18n();
    const { user: currentAdmin } = useAuth();
    const { data: users = [], isLoading, refetch } = useUsers();
    const addMutation = useAddUser();
    const updateMutation = useUpdateUser();
    const deleteMutation = useDeleteUser();

    const [selectedUser, setSelectedUser] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (searchParams.get("action") === "add") {
            setSelectedUser(null);
            setIsModalOpen(true);
            const params = new URLSearchParams(searchParams);
            params.delete("action");
            const newUrl = params.toString() ? `${pathname}?${params.toString()}` : pathname;
            router.replace(newUrl, { scroll: false });
        }
    }, [searchParams, pathname, router]);

    const handleSave = async (data) => {
        if (selectedUser) {
            await updateMutation.mutateAsync({ ...selectedUser, ...data });
        } else {
            await addMutation.mutateAsync(data);
        }
        setIsModalOpen(false);
        setSelectedUser(null);
    };

    const handleEdit = (user) => {
        setSelectedUser(user);
        setIsModalOpen(true);
    };

    const handleDelete = (id) => {
        if (id === currentAdmin?.id) {
            toast.error(t("admins.cannotDeleteSelf") || "You cannot delete your own account.");
            return;
        }
        confirmAction({
            title: t("confirm.moveTrashTitle") || "Delete Admin",
            message: t("confirm.moveTrashMessage")?.replace("{item}", t("nav.admin")) || "Are you sure you want to delete this admin account? Sessions will be revoked immediately.",
            confirmLabel: t("common.delete") || "Delete",
            onConfirm: async () => {
                await deleteMutation.mutateAsync(id);
            },
        });
    };

    return (
        <>
            <PageHeader
                title={t("admins.title") || "Admins"}
                icon="fal fa-users"
                titleCol="col-lg-5"
                actionCol="col-lg-7"
            >
                <button
                    type="button"
                    className="btn btn-primary btn-sm rounded-pill py-2 px-3 fsz-12 ms-2 border-0"
                    onClick={() => {
                        setSelectedUser(null);
                        setIsModalOpen(true);
                    }}
                >
                    <i className="fal fa-plus me-1"></i>
                    <span>{t("admins.add") || "Add Admin"}</span>
                </button>

                <Link
                    href="/dashboard/trash"
                    className="btn btn-outline-secondary btn-sm rounded-pill py-2 px-3 fsz-12 ms-2"
                >
                    <i className="fal fa-trash-undo me-1"></i>
                    <span>{t("common.viewTrash") || "Recycle Bin"}</span>
                </Link>
            </PageHeader>

            {isLoading ? (
                <div className="text-center py-5 text-muted">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    {t("admins.loading") || "Loading admins..."}
                </div>
            ) : (
                <UsersTable
                    data={users}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                />
            )}

            <UserModal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedUser(null);
                }}
                onSave={handleSave}
                user={selectedUser}
            />
        </>
    );
}
