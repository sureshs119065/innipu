const WORDS: Record<string, string> = {
  mysore: "மைசூர்", pak: "பாக்", palkova: "பால்கோவா", halwa: "அல்வா", laddu: "லட்டு", petti: "பெட்டி",
  classic: "கிளாசிக்", cashew: "முந்திரி", badam: "பாதாம்", date: "பேரீச்சை", kesar: "குங்குமப்பூ",
  tirunelveli: "திருநெல்வேலி", kasi: "காசி", motichoor: "மோத்திசூர்", besan: "கடலை மாவு", rava: "ரவா",
  dry: "உலர்", fruit: "பழ", mini: "மினி", gift: "பரிசு", tin: "டப்பா", box: "பெட்டி", ghee: "நெய்",
  jaggery: "வெல்லம்", special: "ஸ்பெஷல்", coconut: "தேங்காய்", milk: "பால்", wheat: "கோதுமை",
  family: "குடும்ப", festive: "பண்டிகை", grand: "கிராண்ட்",
};

/** Word-by-word product name translation. Unknown words stay in English. */
export const tamilName = (name: string) => name.split(" ").map((x) => WORDS[x.toLowerCase()] ?? x).join(" ");
