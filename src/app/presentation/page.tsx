import type { Metadata } from "next";
import { Deck } from "./Deck";
import "./presentation.css";

export const metadata: Metadata = {
  title: "Жоба презентациясы",
  description: "SYR DIGITAL — Қызылорданың цифрлық егізі. Хакатон жобасының презентациясы (10 слайд).",
};

export default function PresentationPage() {
  return <Deck />;
}
