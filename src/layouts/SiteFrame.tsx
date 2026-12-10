import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Nav } from "@/components/layout/Nav";
import { StatusProvider } from "@/components/live/StatusProvider";
import type { Profile } from "@/content/schemas";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { MenuFacts } from "@/lib/menu-facts";
import { MotionProvider } from "@/motion/MotionProvider";
import { PageTransition } from "@/motion/PageTransition";
import { SmoothScroll } from "@/motion/SmoothScroll";

export type SiteFrameProps = {
  lang: Locale;
  pathname: string;
  dict: Dictionary;
  profile: Profile;
  facts: MenuFacts;
};

export function SiteFrame({ lang, pathname, dict, profile, facts, children }: SiteFrameProps & { children: ReactNode }) {
  return (
    <MotionProvider>
      <SmoothScroll />
      <StatusProvider>
        <Nav lang={lang} pathname={pathname} dict={dict} facts={facts} />
        <PageTransition>{children}</PageTransition>
        <Footer dict={dict} profile={profile} />
      </StatusProvider>
    </MotionProvider>
  );
}
