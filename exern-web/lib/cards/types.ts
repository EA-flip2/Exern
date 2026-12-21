export type LabeledValue = {
  id: string;
  label: string;
  value: string;
};

export type SocialPlatform =
  | "instagram"
  | "linkedin"
  | "tiktok"
  | "whatsapp"
  | "facebook"
  | "x"
  | "youtube"
  | "snapchat"
  | "telegram"
  | "github"
  | "custom";

export type SocialChannel = {
  id: string;
  platform: SocialPlatform;
  value: string;
  label?: string;
};

export type CardAddress = {
  street: string;
  postal: string;
  city: string;
  region: string;
  country: string;
  mapUrl: string;
};

export type CardContent = {
  fullName: string;
  photoUrl: string;
  phones: LabeledValue[];
  emails: LabeledValue[];
  websites: LabeledValue[];
  company: string;
  jobTitle: string;
  summary: string;
  address: CardAddress;
  socials: SocialChannel[];
  welcomeLogoUrl: string;
  cardName: string;
};

export type QrDotStyle = "square" | "rounded" | "dots";
export type QrCornerStyle = "square" | "rounded";

export type CardDesign = {
  primary: string;
  secondary: string;
  headerStyle: "solid" | "gradient";
  buttonShape: "rounded" | "pill";
  mode: "light" | "dark";
  qr: {
    fg: string;
    bg: string;
    dot: QrDotStyle;
    corner: QrCornerStyle;
    logo: boolean;
    logoSize: number;
  };
};

export type CardRecord = {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  content: CardContent;
  design: CardDesign;
  published: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
};

export type DraftState = {
  content: CardContent;
  design: CardDesign;
  slug: string;
  cardId: string | null;
  step: 1 | 2 | 3;
  maxStep: 1 | 2 | 3;
};
