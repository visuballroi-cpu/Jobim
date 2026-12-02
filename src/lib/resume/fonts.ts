import { Inter, Lora } from "next/font/google";

// Fonts used inside resume templates (separate from the app's UI fonts).
const serif = Lora({ variable: "--font-resume-serif", subsets: ["latin"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"] });
const sans = Inter({ variable: "--font-resume-sans", subsets: ["latin"] });

export const resumeFontVars = `${serif.variable} ${sans.variable}`;
