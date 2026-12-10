import type { FlavorSlug } from "@/types/shop";

export type Landing = {
  slug: string;
  title: string;
  titleTa: string;
  description: string;
  flavors: FlavorSlug[];
  text: string[];
  textTa: string[];
};

export const LANDINGS: Landing[] = [
  {
    slug: "mysore-pak-in-coimbatore",
    title: "Mysore Pak in Coimbatore",
    titleTa: "கோயம்புத்தூரில் மைசூர் பாக்",
    description: "Order ghee Mysore Pak online in Coimbatore and Avinashi. Packed fresh, with batch and best-before date.",
    flavors: ["mysore-pak"],
    text: [
      "Looking for Mysore Pak in Coimbatore or Avinashi? Order online: gram flour and real ghee that melts before it chews.",
      "Enter your pincode at checkout to confirm delivery. Every pack carries its batch and best-before date.",
    ],
    textTa: [
      "கோயம்புத்தூர் அல்லது அவிநாசியில் மைசூர் பாக் தேடுகிறீர்களா? ஆன்லைனில் ஆர்டர் செய்யுங்கள்: கடலை மாவும் சுத்தமான நெய்யும் சேர்ந்த, வாயில் கரையும் இனிப்பு.",
      "டெலிவரி உள்ளதா என அறிய செக்அவுட்டில் உங்கள் பின்கோடை உள்ளிடுங்கள். ஒவ்வொரு பாக்கெட்டிலும் தயாரிப்பு விவரமும் காலாவதி தேதியும் இருக்கும்.",
    ],
  },
  {
    slug: "deepavali-gifting",
    title: "Sweets for Deepavali gifting",
    titleTa: "தீபாவளி பரிசு இனிப்புகள்",
    description: "Deepavali sweet gifts: Mysore Pak, Laddu and festive tins for family, friends and office teams.",
    flavors: ["petti", "mysore-pak", "laddu"],
    text: [
      "Send Mysore Pak, Laddu or a festive tin this Deepavali to family, friends and colleagues.",
      "Order early so the box arrives in time. You can also build your own gift box.",
    ],
    textTa: [
      "இந்த தீபாவளிக்கு குடும்பத்தினர், நண்பர்கள், சக ஊழியர்களுக்கு மைசூர் பாக், லட்டு அல்லது பண்டிகை பெட்டியை அனுப்புங்கள்.",
      "நேரத்தில் வந்து சேர முன்கூட்டியே ஆர்டர் செய்யுங்கள். உங்கள் சொந்த பரிசு பெட்டியையும் உருவாக்கலாம்.",
    ],
  },
];
