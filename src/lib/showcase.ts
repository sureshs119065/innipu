// Price helpers shared by the home page cards. The featured products live in src/lib/home-stage.ts.
export const rupees = (paise: number) => `Rs. ${(paise / 100).toFixed(2)}`;
export const discountPct = (price: number, mrp: number) => (mrp > price ? Math.round((1 - price / mrp) * 100) : 0);
