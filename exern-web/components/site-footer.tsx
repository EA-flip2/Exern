import { Footer } from "@/components/footer";
import { getCmsBundle, t } from "@/lib/cms/content";
import { mapFooterFaqs, mapLogo, mapPartners, mapSite, mapSocial } from "@/lib/cms/map";

export async function SiteFooter() {
  const bundle = await getCmsBundle();
  const copy = mapSite(bundle);
  const logo = mapLogo(bundle);
  return (
    <Footer
      faqs={mapFooterFaqs(bundle)}
      faqTitle={copy.faqTitle}
      partnerList={mapPartners(bundle)}
      partnersTitle={copy.partnersTitle}
      links={mapSocial(bundle)}
      phone={copy.phone}
      phoneTel={copy.phoneTel}
      email={copy.email}
      location={copy.location}
      tagline={copy.tagline}
      rights={copy.legalRights}
      contactTitle={copy.contactTitle}
      enquire={copy.enquire}
      logoSrc={logo.src}
      logoAlt={logo.alt}
      homeLabel={t(bundle, "nav.home", "Home")}
      profileLabel={t(bundle, "nav.profile", "Profile")}
    />
  );
}
