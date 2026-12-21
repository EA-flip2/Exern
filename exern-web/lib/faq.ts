export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

/** How many flagged FAQs the footer preview shows. */
export const FOOTER_FAQ_LIMIT = 4;

/** Edit these questions and answers freely. Only one item is open at a time. */
export const faq: FaqItem[] = [
  {
    id: "what",
    question: "What is an ExernCard?",
    answer:
      "An ExernCard is a smart NFC business card. One tap shares your contact details, portfolio and payment info with the person in front of you.",
  },
  {
    id: "app",
    question: "Do I need an app to use it?",
    answer:
      "People receiving your card do not need an Exern app. A phone with NFC reads the card and opens your profile in the browser.",
  },
  {
    id: "phones",
    question: "Does it work on all phones?",
    answer:
      "It works with most modern smartphones that have NFC, including recent iPhones and Android phones. Phones without NFC cannot read the card.",
  },
  {
    id: "update",
    question: "Can I update my details after purchase?",
    answer:
      "Yes. You manage your professional or personal profile in one place and change it anytime, without reprinting the card.",
  },
  {
    id: "timing",
    question: "How long does an order take?",
    answer:
      "Timing depends on the finish and the quantity. Enquire and we will confirm a delivery window for your order. There is no checkout on this site.",
  },
  {
    id: "order",
    question: "How do I place an order?",
    answer:
      "Use Enquire Now or message us on WhatsApp. Tell us the card or tag you want and we will take it from there.",
  },
];
