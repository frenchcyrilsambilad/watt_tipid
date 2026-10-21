import { ContentType } from "../types/types";

export const CONTENT_KEYS = {
  PUBLISHED: (type: ContentType) => ["publishedContent", type] as const,
} as const;

export const DISMISSED_ANNOUNCEMENTS_STORAGE_KEY =
  "watttipid:dismissed-announcements";
