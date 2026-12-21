export type SiteTextRow = {
  key: string;
  group_key: string;
  label: string;
  value: string;
  kind: "text" | "longtext" | "url";
};

export type SiteImageRow = {
  id: string;
  slot_key: string;
  group_key: string;
  device: "desktop" | "mobile" | "shared";
  storage_path: string;
  alt: string;
  sort_order: number;
  updated_at?: string;
};

export type SlideRow = {
  id: string;
  sort_order: number;
  headline: string;
  highlight_text: string;
  body: string;
  icon: string;
};

export type EventRow = {
  id: string;
  title: string;
  date_label: string;
  location: string;
  summary: string;
  description: string;
  details: string;
  cover_path: string | null;
  sort_order: number;
  is_published: boolean;
  updated_at?: string;
};

export type EventImageRow = {
  id: string;
  event_id: string;
  storage_path: string;
  sort_order: number;
};

export type FaqRow = {
  id: string;
  question: string;
  answer: string;
  sort_order: number;
  is_published: boolean;
  show_in_footer?: boolean;
};

export type FaqQuestionStatus = "new" | "answered" | "published" | "archived";

export type FaqQuestionRow = {
  id: string;
  public_token: string;
  question: string;
  name: string | null;
  contact: string | null;
  contact_type: "email" | "phone" | null;
  consent: boolean;
  status: FaqQuestionStatus;
  answer: string | null;
  answered_at: string | null;
  created_at: string;
};

export type SocialRow = {
  id: string;
  platform: string;
  url: string;
  sort_order: number;
  is_visible: boolean;
};

export type PartnerRow = {
  id: string;
  name: string;
  url: string;
  logo_path: string | null;
  sort_order: number;
  is_visible: boolean;
};

export type InstructionSetRow = {
  id: string;
  title: string;
  subtitle: string;
  list_style: "numbered" | "bullets";
  sort_order: number;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
};

export type InstructionMediaRow = {
  id: string;
  set_id: string;
  kind: "image" | "video" | "video_link";
  storage_path: string | null;
  video_url: string | null;
  poster_path: string | null;
  alt: string;
  caption: string;
  sort_order: number;
};

export type InstructionStepRow = {
  id: string;
  set_id: string;
  text: string;
  sort_order: number;
};

export type GalleryDevice = "desktop" | "mobile";

export type GalleryItemRow = {
  id: string;
  device: GalleryDevice;
  storage_path: string;
  alt: string;
  caption: string;
  sort_order: number;
  is_visible: boolean;
  created_at?: string;
  updated_at?: string;
};

export type CmsBundle = {
  text: Record<string, string>;
  textRows: SiteTextRow[];
  images: SiteImageRow[];
  slides: SlideRow[];
  events: EventRow[];
  eventImages: EventImageRow[];
  faqs: FaqRow[];
  social: SocialRow[];
  partners: PartnerRow[];
  instructionSets: InstructionSetRow[];
  instructionMedia: InstructionMediaRow[];
  instructionSteps: InstructionStepRow[];
  galleryItems: GalleryItemRow[];
};
