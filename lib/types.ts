export type LinkType = "web" | "youtube";
export type CardDensity = "comfortable" | "balanced" | "compact";

export interface SavedLink {
  id: string;
  serialNumber: string;
  url: string;
  title: string;
  type: LinkType;
  domain: string;
  faviconUrl: string;
  previewImageUrl: string;
  categoryId: string | null;
  tagIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  createdAt: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface AppSettings {
  autoFetchMetadata: boolean;
  confirmBeforeDelete: boolean;
  cardDensity: CardDensity;
  profileName: string;
  profileEmail: string;
}

export type LinkSortOption = "newest" | "oldest" | "title-asc" | "title-desc";
export type LinkTypeFilter = "all" | "web" | "youtube";

export interface LinkFilterState {
  query: string;
  type: LinkTypeFilter;
  categoryId: string;
  tagId: string;
  sort: LinkSortOption;
}

export type CategorySortOption =
  | "newest"
  | "oldest"
  | "name-asc"
  | "name-desc"
  | "most-links";

export interface CategoryFilterState {
  query: string;
  sort: CategorySortOption;
}

export interface LinkMetadataResponse {
  title: string;
  previewImageUrl: string;
  faviconUrl: string;
  type: LinkType;
  domain: string;
}
