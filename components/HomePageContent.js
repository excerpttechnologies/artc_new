"use client";

import Link from "next/link";
import Image from "next/image";
import HomeBottomSection from "./HomeBottomSection";
import HomeHero from "./HomeHero";
import HomeHighlights from "./HomeHighlights";
import HomeMachineCards from "./HomeMachineCards";
import MoldTypesSection from "./MoldTypesSection";

export default function HomePageContent({ data, marquee, homeBottom, homeHighlights, designNotes }) {
  const { site, heroSlides, services, machines, about, contentError } = data;
  const clients = site.clients?.items || [];
  const marqueeDuration = clients.length * 4;
  const serviceItems = (services.items || []).filter((item) => item.visible !== false);
  const machineItems = (machines.items || []).filter((item) => item.visible !== false);

  return (
    <main className="home-page">
      <HomeHero heroSlides={heroSlides} />

      {clients.length > 0 && <div className="strip" aria-label={site.clients.ariaLabel}><div className="track" style={{ "--marquee-duration": `${marqueeDuration}s` }}>
        {[...clients, ...clients].map((client, index) => <div className="gi" key={`${client.name || client.label}-${index}`}><Image src={client.image} alt={client.name || client.label || "Client logo"} width={180} height={100} sizes="180px" style={{ width: "auto", height: "auto" }} /></div>)}
      </div></div>}

      {(services.intro?.heading || services.intro?.text) && <section className="sec8 home-highlights-adjacent"><div className="container">
        <h2 className="h18">{services.intro.heading}</h2><h3 className="h28">{services.intro.text}</h3>
        {serviceItems.length > 0 && <div className="cols3">{serviceItems.map((service, index) => <article className="box8" key={`${service.title}-${index}`}>
          <Image src={service.image} alt={service.imageAlt || ""} width={service.imageWidth || 1024} height={service.imageHeight || 680} sizes="(max-width: 860px) 92vw, 33vw" /><h3>{service.title}</h3><p>{service.description}</p>
        </article>)}</div>}
      </div></section>}

      <HomeHighlights data={homeHighlights} />

      <HomeMachineCards machines={{ ...machines, items: machineItems }} />

      <MoldTypesSection />
      {designNotes}

      <HomeBottomSection data={homeBottom} />

      <section className="row2"><div className="container rowflex">
        <div><h2>{site.productBanner.title}</h2><p>{site.productBanner.text}</p></div>
        <Link className="btn" href={site.productBanner.buttonHref}>{site.productBanner.buttonLabel}</Link>
      </div></section>

      {marquee}
      {contentError && <p className="container content-load-error" role="status">{contentError}</p>}

      <section className="row1 home-about"><div className="container"><div className="box2">
        <h2>{about.heading}</h2><p>{about.text}</p><Link className="btn" href={about.buttonHref}>{about.buttonLabel}</Link>
      </div></div></section>
    </main>
  );
}
