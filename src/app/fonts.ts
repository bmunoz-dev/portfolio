import { Anton, Anybody, Inter, JetBrains_Mono } from "next/font/google";

export const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton", display: "swap" });
export const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
export const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });
// The hero's name: every letter sets its own width on the wdth axis (50 condensed … 150 extended).
export const anybody = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anybody", display: "swap" });

export const fontVariables = `${anton.variable} ${inter.variable} ${jetbrainsMono.variable} ${anybody.variable}`;
