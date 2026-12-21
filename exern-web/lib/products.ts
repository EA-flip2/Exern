export type ProductImage = {
  src: string;
  alt: string;
};

export type Product = {
  id: string;
  group: "cards" | "tags";
  name: string;
  description: string;
  images: ProductImage[];
  /** Shown when images is empty. Drop a file at this public path, then add it to images. */
  placeholder?: string;
};

/** Product catalogue. Add a photo under public/images/products/ and a row here. */
export const products: Product[] = [
  {
    id: "gold",
    group: "cards",
    name: "Gold ExernCard",
    description: "A metal NFC card that opens your profile with a single tap.",
    images: [
      {
        src: "/images/products/card-gold-flat.jpg",
        alt: "Gold ExernCard printed with the name Emmanuel Anyimah",
      },
      {
        src: "/images/products/card-gold.jpg",
        alt: "Another finish of the gold ExernCard for Emmanuel Anyimah",
      },
    ],
  },
  {
    id: "navy",
    group: "cards",
    name: "Navy ExernCard",
    description: "A deep navy card for a sharp, quiet first impression.",
    images: [
      {
        src: "/images/products/card-navy.jpg",
        alt: "Navy ExernCard printed with the name Edna Osei",
      },
    ],
  },
  {
    id: "silver",
    group: "cards",
    name: "Silver ExernCard",
    description: "A brushed silver card that shares who you are, instantly.",
    images: [
      {
        src: "/images/products/card-silver.jpg",
        alt: "Silver ExernCard printed with the name Mr. Muniru Yussif",
      },
    ],
  },
  {
    id: "carry",
    group: "cards",
    name: "ExernCard, carried",
    description: "The same tap, ready in a pocket for the next introduction.",
    images: [
      {
        src: "/images/products/card-pocket.jpg",
        alt: "A gold ExernCard held against a jacket pocket",
      },
    ],
  },
  {
    id: "tag-3d",
    group: "tags",
    name: "Custom 3D tag",
    description: "A printed tag shaped for your brand. One tap opens the link you choose.",
    images: [],
    placeholder: "public/images/products/tag-3d.jpg",
  },
  {
    id: "tag-smart",
    group: "tags",
    name: "Smart tag",
    description: "Wi-Fi, a call, an SMS, a payment or a banking link, placed wherever you need it.",
    images: [],
    placeholder: "public/images/products/tag-brand.jpg",
  },
];

export const cardProducts = products.filter((item) => item.group === "cards");
export const tagProducts = products.filter((item) => item.group === "tags");

/** Gold, Navy and Silver. The pocket photo is the homepage tile, not a fourth product. */
export const catalogueCards = cardProducts.filter((item) => item.id !== "carry");

/**
 * Homepage product tiles. To change the Smart Exern Tags photo, replace:
 * public/images/products/tags-mobile.jpg (screens up to 767px)
 * public/images/products/tags.jpg (768px and wider)
 */
export const productEntries = [
  {
    href: "/products/cards",
    group: "ExernCards",
    title: "ExernCards",
    description: "Smart NFC cards that share who you are with one tap.",
    image: {
      src: "/images/products/card-pocket.jpg",
      alt: "A gold ExernCard held against a jacket pocket",
    },
  },
  {
    href: "/products/tags",
    group: "Smart Exern Tags",
    title: "Smart Exern Tags",
    description: "Tap-to-connect tags for Wi-Fi, social links, payments and more.",
    image: {
      mobile: "/images/products/tags-mobile.jpg",
      desktop: "/images/products/tags.jpg",
      alt: "Exern smart tags for calls, social links and Wi-Fi",
    },
  },
] as const;
