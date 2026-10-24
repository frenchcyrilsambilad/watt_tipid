"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { ContentType } from "@/features/content/types/types";
import {
  AdminContentCreate,
  AdminContentFormDialog,
  AdminContentInput,
  AdminContentItem,
  AdminContentList,
  CONTENT_TYPE_LABELS,
  useAdminContent,
  useAdminContentSummary,
} from "@/features/admin";

const TABS: ContentType[] = ["tip", "faq", "announcement"];

const TAB_DESCRIPTIONS: Record<ContentType, string> = {
  tip: "General tips shown on every household's Savings Tips page, next to their AI recommendations.",
  faq: "Fixed answers shown on the landing page and the AI Advisor page, labelled as official so they aren't mistaken for AI replies.",
  announcement: "Banners shown at the top of every household page while published and within their schedule.",
};

export default function AdminContentPage() {
  const [activeType, setActiveType] = useState<ContentType>("tip");
  const { summary } = useAdminContentSummary();
  const {
    items,
    isLoading,
    error,
    createItem,
    isCreating,
    createError,
    resetCreate,
    updateItem,
    isUpdating,
    updateError,
    resetUpdate,
    setPublished,
    deleteItem,
  } = useAdminContent(activeType);

  const [isAdding, setIsAdding] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminContentItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminContentItem | null>(null);

  const labels = CONTENT_TYPE_LABELS[activeType];

  if (error) {
    return <ErrorScreen title="Couldn't load content" homeHref="/admin" homeLabel="Go to overview" />;
  }

  const closeForm = () => {
    setIsAdding(false);
    setEditingItem(null);
    resetCreate();
    resetUpdate();
  };

  const switchTab = (type: ContentType) => {
    closeForm();
    setActiveType(type);
  };

  const handleCreate = (data: AdminContentCreate) => {
    createItem(data, { onSuccess: closeForm });
  };

  const handleUpdate = (id: string, data: AdminContentInput) => {
    updateItem({ id, data }, { onSuccess: closeForm });
  };

  const handleConfirmDelete = () => {
    if (deleteTarget) {
      deleteItem(deleteTarget.id);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold tracking-tight">Content</h1>
          <p className="text-sm text-muted-foreground">
            Write the tips, answers and announcements households see.
          </p>
        </div>

        <Button
          onClick={() => setIsAdding(true)}
          className="shrink-0 self-start sm:self-auto font-semibold gap-2 rounded-xl"
        >
          <Plus className="h-4 w-4" />
          <span>Add {labels.singular}</span>
        </Button>
      </div>

      <div
        role="tablist"
        aria-label="Content type"
        className="flex flex-wrap gap-2"
      >
        {TABS.map((type) => {
          const count = summary?.[type];
          const isActive = type === activeType;
          return (
            <button
              key={type}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => switchTab(type)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors cursor-pointer",
                isActive
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted/50",
              )}
            >
              {CONTENT_TYPE_LABELS[type].tab}
              {count && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs tabular-nums",
                    isActive ? "bg-primary-foreground/20" : "bg-muted",
                  )}
                  title={`${count.published} published of ${count.total}`}
                >
                  {count.published}/{count.total}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <p className="text-sm text-muted-foreground -mt-2">
        {TAB_DESCRIPTIONS[activeType]}
      </p>

      {isLoading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : (
        <AdminContentList
          type={activeType}
          items={items}
          onEdit={setEditingItem}
          onTogglePublished={(item) =>
            setPublished({ id: item.id, isPublished: !item.is_published })
          }
          onDelete={setDeleteTarget}
        />
      )}

      <AdminContentFormDialog
        type={activeType}
        open={isAdding || editingItem !== null}
        onOpenChange={(open) => !open && closeForm()}
        item={editingItem}
        isSubmitting={isCreating || isUpdating}
        submitError={editingItem ? updateError : createError}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${labels.singular.toLowerCase()}`}
        description={`"${deleteTarget?.title ?? ""}" will be removed for everyone. This can't be undone. To hide it but keep it, unpublish it instead.`}
        onConfirm={handleConfirmDelete}
        confirmText="Delete"
      />
    </div>
  );
}
