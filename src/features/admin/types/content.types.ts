import {
  AnnouncementTone,
  ContentType,
} from "@/features/content/types/types";

export interface AdminContentItem {
  id: string;
  type: ContentType;
  title: string;
  body: string;
  category: string | null;
  tone: AnnouncementTone | null;
  is_published: boolean;
  sort_order: number;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminContentInput {
  title: string;
  body: string;
  category: string | null;
  tone: AnnouncementTone | null;
  is_published: boolean;
  sort_order: number;
  starts_at: string | null;
  ends_at: string | null;
}

export interface AdminContentCreate extends AdminContentInput {
  type: ContentType;
}

export interface ContentTypeCount {
  total: number;
  published: number;
}

export type AdminContentSummary = Record<ContentType, ContentTypeCount>;
