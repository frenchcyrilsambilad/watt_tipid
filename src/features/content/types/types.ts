export type ContentType = "tip" | "faq" | "announcement";
export type AnnouncementTone = "info" | "success" | "warning";

/** Published content as returned by the public /content endpoints */
export interface PublicContentItem {
  id: string;
  type: ContentType;
  title: string;
  body: string;
  category: string | null;
  tone: AnnouncementTone | null;
  starts_at: string | null;
  ends_at: string | null;
  updated_at: string;
}
