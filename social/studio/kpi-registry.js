/* Generated from src/kpi/registry.ts by scripts/build-studio-registry.ts. Do not edit by hand: a test fails when it differs. */
window.JhsRegistry = {
 "kpis": {
  "GRO-01": {
   "id": "GRO-01",
   "name": "Relevante sessies",
   "area": "groei",
   "source": "posthog",
   "numerator": "Sessies met minstens een paginaweergave, op de Amsterdamse dag van de eerste",
   "denominator": "niet van toepassing",
   "calculation": "Aantal",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-10-06",
   "definitionVersion": "v3 (filter van 2026-12-06)",
   "updates": "dagelijks",
   "limits": "Het filter veranderde op 2026-11-27 en 2026-12-06; de reeks wordt elke run opnieuw gelezen, dus de dagen zijn onderling vergelijkbaar, oude gepubliceerde rapporten niet.",
   "tier": "management",
   "availability": "beschikbaar",
   "events": [
    "$pageview"
   ],
   "validatie": {
    "state": "gevalideerd",
    "sinds": "2026-12-07",
    "voorVersie": "v3 (filter van 2026-12-06)",
    "opmerking": "Controlegetal 2026-12-07: 107 relevante sessies (22 nov t/m 5 dec), onafhankelijke telling gelijk aan de dagquery. Het verkeersfilter zelf (groep visitor) is een rapportagefilter en geen bewijs van menselijke bezoekers."
   }
  },
  "GRO-02": {
   "id": "GRO-02",
   "name": "Betrokken sessies",
   "area": "groei",
   "source": "posthog",
   "numerator": "Relevante sessies met minstens 2 paginaweergaven, een bewuste actie (klik, filter, wijzer, zoeken, winkelknop) of minstens 10 seconden met 25% gescrold",
   "denominator": "Relevante sessies (GRO-01)",
   "calculation": "Aantal per dag; per eerste pagina ook organisch en organisch betrokken",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-10-06",
   "definitionVersion": "v1",
   "updates": "dagelijks",
   "limits": "Autocapture en automatische weergave-events tellen niet. Duur en scroll komen met het verlaten van de pagina; ontbreekt dat, dan telt alleen de rest. Een korte sessie is geen bewijs van een bot.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "$pageview",
    "retailer_click",
    "product_card_click",
    "catalog_filter",
    "quiz_start"
   ],
   "validatie": {
    "state": "gevalideerd",
    "sinds": "2026-12-26",
    "voorVersie": "v1",
    "opmerking": "Controlegetal 2026-12-26 (1 t/m 25 december, groep visitor): 54 betrokken sessies van 102, waarvan 14 organisch; gelijk aan de dagquery."
   }
  },
  "SEO-01": {
   "id": "SEO-01",
   "name": "Organische sessies (zoekmachines)",
   "area": "seo-geo",
   "source": "posthog",
   "numerator": "Sessies waarvan de eerste paginaweergave uit Google, Bing of een andere zoekmachine (DuckDuckGo, Ecosia, Yahoo, Brave) kwam",
   "denominator": "Relevante sessies (GRO-01)",
   "calculation": "Aantal en aandeel per kanaal (Q02)",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-10-06",
   "definitionVersion": "v2",
   "updates": "dagelijks",
   "limits": "Gebaseerd op de verwijzer; een zoekmachine zonder verwijzer valt onder direct/onbekend.",
   "tier": "management",
   "availability": "beschikbaar",
   "events": [
    "$pageview"
   ],
   "validatie": {
    "state": "gevalideerd",
    "sinds": "2026-12-07",
    "voorVersie": "v2",
    "opmerking": "Controlegetal 2026-12-07 (22 nov t/m 5 dec, groep visitor): onafhankelijke telling Google 35, DuckDuckGo, Ecosia, Yahoo en Brave samen 6, Bing 0, dus 41 organische sessies; de organicQuery gaf 40 voor de toevoeging van Brave en geeft 41 erna. AI-verwijzingen (33) staan apart onder SEO-04, niet onder organisch."
   }
  },
  "SEO-03": {
   "id": "SEO-03",
   "name": "Bing: vertoningen en klikken",
   "area": "seo-geo",
   "source": "bing",
   "numerator": "Klikken",
   "denominator": "Vertoningen",
   "calculation": "Zoals Bing Webmaster het geeft",
   "trafficFilter": "Niet van toepassing (Bing-gegevens)",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-10-06",
   "definitionVersion": "v1",
   "updates": "wekelijks",
   "limits": "Kleine aantallen.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [],
   "validatie": null
  },
  "SEO-04": {
   "id": "SEO-04",
   "name": "AI-referralsessies",
   "area": "seo-geo",
   "source": "posthog",
   "numerator": "Sessies waarvan de eerste paginaweergave van een AI-assistent kwam (verwijzer of utm_source)",
   "denominator": "Relevante sessies (GRO-01)",
   "calculation": "Aantal per assistent (Q02)",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-11-26",
   "definitionVersion": "v1",
   "updates": "dagelijks",
   "limits": "Alleen exacte bekende domeinen. Een AI-agent (een assistent die zelf een pagina ophaalt) is een ander kanaal en staat niet in het bezoekersfilter.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "$pageview"
   ],
   "validatie": null
  },
  "SEO-05": {
   "id": "SEO-05",
   "name": "AI-agent- en onbekend verkeer",
   "area": "seo-geo",
   "source": "posthog",
   "numerator": "Sessies in de groepen ai_agent en direct/onbekend",
   "denominator": "Alle sessies op de live site",
   "calculation": "Aantal en aandeel per groep (Q02)",
   "trafficFilter": "Live site, alle groepen apart getoond",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-12-06",
   "definitionVersion": "v1",
   "updates": "op aanvraag",
   "limits": "Alleen de browsernaam Claude is bekend als agent. Onbekend is geen bewijs van een bot.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "$pageview"
   ],
   "validatie": null
  },
  "PRD-01": {
   "id": "PRD-01",
   "name": "Sessies met actieve productinteresse",
   "area": "productinteresse",
   "source": "posthog",
   "numerator": "Sessies met product_card_click of brand_stick_click",
   "denominator": "Relevante sessies (GRO-01)",
   "calculation": "Aandeel; per lijst, soort en merk (Q03)",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "Opdracht 04 (op /zaalsticks en merkpagina's al eerder)",
   "definitionVersion": "v2",
   "updates": "dagelijks",
   "limits": "Voor de ingangsdatum bestond de kaartklik alleen op /zaalsticks (en merkpagina's): niet vergelijkbaar per lijst. Een getoond adviesproduct telt niet mee.",
   "tier": "detail",
   "availability": "nieuwe data nodig",
   "events": [
    "product_card_click",
    "brand_stick_click"
   ],
   "validatie": null
  },
  "ADV-01": {
   "id": "ADV-01",
   "name": "Wijzer gestart en afgerond",
   "area": "advies",
   "source": "posthog",
   "numerator": "Sessies met quiz_complete",
   "denominator": "Sessies met quiz_start (per wijzer, quiz-eigenschap)",
   "calculation": "Aantal en afrondingsratio (Q06)",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-10-06 (schoenwijzer 2026-11-01)",
   "definitionVersion": "v2",
   "updates": "dagelijks",
   "limits": "advice_started en advice_completed zijn dezelfde stickbezoeken; nooit bij quiz_* optellen.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "quiz_start",
    "quiz_complete"
   ],
   "validatie": null
  },
  "ADV-02": {
   "id": "ADV-02",
   "name": "Adviessessies met winkelklik",
   "area": "advies",
   "source": "posthog",
   "numerator": "Sessies met quiz_complete en daarna retailer_click",
   "denominator": "Sessies met quiz_complete",
   "calculation": "Aandeel; direct (plek wijzer) en ondersteund (elke klik daarna) apart (F2, F3)",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-10-06",
   "definitionVersion": "v1",
   "updates": "dagelijks",
   "limits": "Alleen binnen een sessie en dag. Direct en ondersteund overlappen.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "quiz_complete",
    "retailer_click"
   ],
   "validatie": null
  },
  "ADV-03": {
   "id": "ADV-03",
   "name": "Adviesproduct aangeklikt",
   "area": "advies",
   "source": "posthog",
   "numerator": "product_card_click met page stickwijzer of schoenwijzer",
   "denominator": "Sessies met quiz_complete",
   "calculation": "Aandeel",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "Opdracht 04",
   "definitionVersion": "v1",
   "updates": "dagelijks",
   "limits": "Gedeelde adviezen tellen mee.",
   "tier": "detail",
   "availability": "nieuwe data nodig",
   "events": [
    "product_card_click"
   ],
   "validatie": null
  },
  "ENG-01": {
   "id": "ENG-01",
   "name": "Gebruik productvergelijker",
   "area": "productinteresse",
   "source": "posthog",
   "numerator": "Relevante sessies met een vergelijkactie (compare_select, compare_open, advice_compare_click of offer_compare_click)",
   "denominator": "Relevante sessies (GRO-01)",
   "calculation": "Aandeel in procent, uit de totalen van de periode",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "COMPARISON_DEFINITION_FROM (src/kpi/definitions.ts)",
   "definitionVersion": "v2",
   "updates": "dagelijks",
   "limits": "Een winkelklik, een filter, een klik in een contentblok en het bezoeken van een vergelijkpagina tellen niet. Voor de ingangsdatum telden andere acties mee: de reeks heeft op die datum een sprong.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "compare_select",
    "compare_open",
    "advice_compare_click",
    "offer_compare_click"
   ],
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Definitie van de vergelijkactie veranderde op COMPARISON_DEFINITION_FROM en het verkeersfilter op 2026-12-06; nog niet gecontroleerd.",
    "voorVersie": null
   }
  },
  "ENG-02": {
   "id": "ENG-02",
   "name": "Start Stickwijzer",
   "area": "advies",
   "source": "posthog",
   "numerator": "Relevante sessies met de startpagina en een gestarte wijzer",
   "denominator": "Relevante sessies met de startpagina",
   "calculation": "Aandeel in procent, uit de totalen van de periode",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-11-27",
   "definitionVersion": "v2",
   "updates": "dagelijks",
   "limits": "Starts van elders tellen hier niet mee.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "quiz_start"
   ],
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Het verkeersfilter veranderde op 2026-12-06; nog niet gecontroleerd.",
    "voorVersie": null
   }
  },
  "ENG-03": {
   "id": "ENG-03",
   "name": "Voltooiing Stickwijzer",
   "area": "advies",
   "source": "posthog",
   "numerator": "Relevante sessies met een gestarte en afgeronde wijzer",
   "denominator": "Relevante sessies met een gestarte wijzer",
   "calculation": "Aandeel in procent, uit de totalen van de periode",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-11-27",
   "definitionVersion": "v2",
   "updates": "dagelijks",
   "limits": "Alleen binnen hetzelfde bezoek; later afronden telt niet.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "quiz_start",
    "quiz_complete"
   ],
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Het verkeersfilter veranderde op 2026-12-06; nog niet gecontroleerd.",
    "voorVersie": null
   }
  },
  "ENG-04": {
   "id": "ENG-04",
   "name": "Klik vanuit het wijzerresultaat",
   "area": "advies",
   "source": "posthog",
   "numerator": "Relevante sessies met een winkelklik met plek stickwijzer",
   "denominator": "Relevante sessies met een wijzerresultaat",
   "calculation": "Aandeel in procent, uit de totalen van de periode",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-11-27",
   "definitionVersion": "v2",
   "updates": "dagelijks",
   "limits": "Klikken na doorbladeren naar een stickpagina tellen niet.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "quiz_complete",
    "retailer_click"
   ],
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Het verkeersfilter veranderde op 2026-12-06; nog niet gecontroleerd.",
    "voorVersie": null
   }
  },
  "CNT-01": {
   "id": "CNT-01",
   "name": "Content naar product",
   "area": "content",
   "source": "posthog",
   "numerator": "Sessies met knowledge_to_product_click, length_table_click of length_calculator_product_click",
   "denominator": "Sessies met een kennisartikel of blog bekeken",
   "calculation": "Aandeel; per bronpagina (Q09)",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-12-05",
   "definitionVersion": "v1",
   "updates": "dagelijks",
   "limits": "Vanaf 2026-12-05. Ondersteunde bijdragen overlappen en zijn niet optelbaar. Nooit lichaamslengtes.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "knowledge_to_product_click",
    "length_table_click",
    "length_calculator_product_click"
   ],
   "validatie": null
  },
  "SRC-01": {
   "id": "SRC-01",
   "name": "Interne zoekfunctie",
   "area": "content",
   "source": "posthog",
   "numerator": "Zoeksessies; waarvan zonder resultaat en met winkelklik",
   "denominator": "Zoeksessies",
   "calculation": "Aantallen en aandelen (Q08)",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-11-24",
   "definitionVersion": "v1",
   "updates": "dagelijks",
   "limits": "Nooit de zoektekst.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "search",
    "search_results",
    "search_no_results",
    "retailer_click"
   ],
   "validatie": null
  },
  "WIN-01": {
   "id": "WIN-01",
   "name": "Winkelvertoningen (viewport)",
   "area": "winkel",
   "source": "posthog",
   "numerator": "retailer_impression met trigger visible",
   "denominator": "niet van toepassing",
   "calculation": "Aantal, per winkel, plek en positie",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "Eerste volle dag na de livegang van opdracht 03",
   "definitionVersion": "v1",
   "updates": "dagelijks",
   "limits": "Niet mengen met klikken van voor de ingangsdatum. Drempel 50% en 500 ms is voorgesteld.",
   "tier": "detail",
   "availability": "nieuwe data nodig",
   "events": [
    "retailer_impression"
   ],
   "validatie": null
  },
  "WIN-02": {
   "id": "WIN-02",
   "name": "Winkelklikken",
   "area": "winkel",
   "source": "posthog",
   "numerator": "retailer_click",
   "denominator": "niet van toepassing",
   "calculation": "Aantal, per winkel, plek en positie",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-10-06 (middenklik vanaf de eerste volle dag na de livegang van opdracht 02, zie Q10)",
   "definitionVersion": "v2",
   "updates": "dagelijks",
   "limits": "Ondergrens: blokkers en het contextmenu worden niet gemeten. Geen bewezen aankoop.",
   "tier": "management",
   "availability": "beschikbaar",
   "events": [
    "retailer_click"
   ],
   "validatie": {
    "state": "gevalideerd",
    "sinds": "2026-12-07",
    "voorVersie": "v2",
    "opmerking": "Controlegetal door de eigenaar op 2026-12-07: een PostHog-telling van retailer_click met hetzelfde bezoekersfilter gaf 25 klikken (22 nov t/m 5 dec) en 19 (8 nov t/m 21 nov), gelijk aan de Studio. Een ondergrens: blokkers en het contextmenu worden niet gemeten."
   }
  },
  "WIN-03": {
   "id": "WIN-03",
   "name": "Klikken per 100 viewportvertoningen",
   "area": "winkel",
   "source": "posthog",
   "numerator": "Klikken bij viewportvertoningen (zelfde sessie, winkel, product, plek, positie, bedrag)",
   "denominator": "Viewportvertoningen",
   "calculation": "100 x teller / noemer, met niveau indicatief, voorlopig of beter onderbouwd",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "Eerste volle dag na de livegang van opdracht 03",
   "definitionVersion": "v1",
   "updates": "wekelijks",
   "limits": "Geen percentage unieke bezoekers. Indicatief onder 100 vertoningen of 10 klikken; beter onderbouwd vanaf 500 en 30. Geen significantietoets.",
   "tier": "detail",
   "availability": "nieuwe data nodig",
   "events": [
    "retailer_impression",
    "retailer_click"
   ],
   "validatie": null
  },
  "CON-01": {
   "id": "CON-01",
   "name": "Commerci\u00eble sessieconversie",
   "area": "conversie",
   "source": "posthog",
   "numerator": "Relevante sessies met minstens een winkelklik",
   "denominator": "Relevante sessies (GRO-01)",
   "calculation": "Aandeel; per landingspagina, kanaal en funnel (Q01, F1 tot F7)",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-10-06",
   "definitionVersion": "v2 (filter van 2026-12-06)",
   "updates": "dagelijks",
   "limits": "Commerciele intentie, geen aankoop. Geen unieke personen en geen meerdaagse attributie.",
   "tier": "management",
   "availability": "beschikbaar",
   "events": [
    "$pageview",
    "retailer_click"
   ],
   "validatie": {
    "state": "gevalideerd",
    "sinds": "2026-12-07",
    "voorVersie": "v2 (filter van 2026-12-06)",
    "opmerking": "Controlegetal 2026-12-07 (22 nov t/m 5 dec): 16 van de 107 relevante sessies hebben een winkelklik (15,0%), de 25 winkelklikken in die periode zijn gelijk aan de controle van WIN-02."
   }
  },
  "SEO-02": {
   "id": "SEO-02",
   "name": "Google-vertoningen",
   "area": "seo-geo",
   "source": "search-console",
   "numerator": "Vertoningen in Google (Search Console)",
   "denominator": "niet van toepassing",
   "calculation": "Zoals Search Console het geeft, per periode en per pagina",
   "trafficFilter": "Niet van toepassing (Google-gegevens)",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-10-06",
   "definitionVersion": "v1",
   "updates": "wekelijks",
   "limits": "Loopt ongeveer drie dagen achter. Alleen combineren met PostHog op geaggregeerd URL- en periodeniveau, nooit per persoon.",
   "tier": "management",
   "availability": "beschikbaar",
   "events": [],
   "validatie": {
    "state": "bestaand",
    "sinds": "2026-11-27",
    "opmerking": "Search Console per dag, in gebruik sinds KPI Performance; definitie ongewijzigd.",
    "voorVersie": "v1"
   }
  },
  "SEO-06": {
   "id": "SEO-06",
   "name": "Google-klikken",
   "area": "seo-geo",
   "source": "search-console",
   "numerator": "Klikken vanuit Google (Search Console)",
   "denominator": "niet van toepassing",
   "calculation": "Zoals Search Console het geeft, per periode en per pagina",
   "trafficFilter": "Niet van toepassing (Google-gegevens)",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-10-06",
   "definitionVersion": "v1",
   "updates": "wekelijks",
   "limits": "Klikken in Google zijn geen sessies op de site: lees ze naast SEO-01. Loopt ongeveer drie dagen achter.",
   "tier": "management",
   "availability": "beschikbaar",
   "events": [],
   "validatie": {
    "state": "bestaand",
    "sinds": "2026-11-27",
    "opmerking": "Search Console per dag, in gebruik sinds KPI Performance; definitie ongewijzigd.",
    "voorVersie": "v1"
   }
  },
  "SEO-07": {
   "id": "SEO-07",
   "name": "Google CTR",
   "area": "seo-geo",
   "source": "search-console",
   "numerator": "Klikken",
   "denominator": "Vertoningen",
   "calculation": "Totaal klikken gedeeld door totaal vertoningen over de periode; nooit een gemiddelde van daglijks berekende percentages",
   "trafficFilter": "Niet van toepassing (Google-gegevens)",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-10-06",
   "definitionVersion": "v1",
   "updates": "wekelijks",
   "limits": "Seizoen (veld en zaal) werkt door in vertoningen: vergelijk met dezelfde periode van een jaar eerder zodra die er is, en lees CTR en positie apart.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [],
   "validatie": {
    "state": "bestaand",
    "sinds": "2026-11-27",
    "opmerking": "Klikken gedeeld door vertoningen uit Search Console, in gebruik sinds KPI Performance; formule ongewijzigd. Alleen de CTR; de positie is een eigen KPI (SEO-08).",
    "voorVersie": "v1"
   }
  },
  "SEO-08": {
   "id": "SEO-08",
   "name": "Google gemiddelde positie",
   "area": "seo-geo",
   "source": "search-console",
   "numerator": "Positie maal vertoningen, per dag opgeteld",
   "denominator": "Vertoningen",
   "calculation": "Gewogen met de vertoningen zoals Search Console het rekent; nooit een ongewogen gemiddelde van daggemiddelden. Een gemiddelde positie is geen dagelijks vastgestelde ranking",
   "trafficFilter": "Niet van toepassing (Google-gegevens)",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "Eerste Dagcijfers-run na de acceptatiecorrectie (positie per dag staat daarvoor niet in de dagcijfers)",
   "definitionVersion": "v1",
   "updates": "dagelijks",
   "limits": "Loopt ongeveer drie dagen achter. Een zoekterm of pagina met weinig vertoningen heeft een onzekere positie. Oudere dagcijfers hebben geen positie: dan is de positie onbekend, nooit nul.",
   "tier": "detail",
   "availability": "nieuwe data nodig",
   "events": [],
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nieuw: de positie per dag staat pas in de dagcijfers na de eerste run met de acceptatiecorrectie en is nooit met Search Console vergeleken.",
    "voorVersie": null
   }
  },
  "SEO-09": {
   "id": "SEO-09",
   "name": "Relevante zoektermen in de top 3",
   "area": "seo-geo",
   "source": "search-console",
   "numerator": "Zoektermen met een gemiddelde positie van 3 of beter",
   "denominator": "Niet van toepassing (aantal)",
   "calculation": "Zoektermen uit Search Console over de laatste 28 beschikbare dagen met minimaal 5 vertoningen die aantoonbaar over hockey of onze producten gaan (zoekterm-v1, src/seo/queryPositions.ts); elke term telt \u00e9\u00e9n keer; cumulatief (top 10 omvat top 3); het eigen merk apart; gemiddelde positie gewogen met de vertoningen",
   "trafficFilter": "Niet van toepassing (Google-gegevens)",
   "period": "Wekelijks vastgelegd over de laatste 28 beschikbare dagen; een trend vergelijkt alleen weken met dezelfde definitie en drempel",
   "since": "Eerste wekelijkse analyse na invoering",
   "definitionVersion": "v1",
   "updates": "wekelijks",
   "limits": "Een gemiddelde positie over 28 dagen is geen dagelijkse ranking. Search Console laat geanonimiseerde zoektermen weg: de dekking staat bij het cijfer. Het cijfer hangt af van de lijst van herkende termen (merken en modellen uit de catalogus); termen die we niet herkennen staan ter beoordeling in de lijst en tellen niet mee.",
   "tier": "detail",
   "availability": "nieuwe data nodig",
   "events": [],
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nieuw: de zoektermanalyse draait wekelijks; de herkenning van relevante termen is nog niet inhoudelijk gecontroleerd door de eigenaar.",
    "voorVersie": null
   }
  },
  "SEO-10": {
   "id": "SEO-10",
   "name": "Relevante zoektermen in de top 10",
   "area": "seo-geo",
   "source": "search-console",
   "numerator": "Zoektermen met een gemiddelde positie van 10 of beter",
   "denominator": "Niet van toepassing (aantal)",
   "calculation": "Zoektermen uit Search Console over de laatste 28 beschikbare dagen met minimaal 5 vertoningen die aantoonbaar over hockey of onze producten gaan (zoekterm-v1, src/seo/queryPositions.ts); elke term telt \u00e9\u00e9n keer; cumulatief (top 10 omvat top 3); het eigen merk apart; gemiddelde positie gewogen met de vertoningen",
   "trafficFilter": "Niet van toepassing (Google-gegevens)",
   "period": "Wekelijks vastgelegd over de laatste 28 beschikbare dagen; een trend vergelijkt alleen weken met dezelfde definitie en drempel",
   "since": "Eerste wekelijkse analyse na invoering",
   "definitionVersion": "v1",
   "updates": "wekelijks",
   "limits": "Een gemiddelde positie over 28 dagen is geen dagelijkse ranking. Search Console laat geanonimiseerde zoektermen weg: de dekking staat bij het cijfer. Het cijfer hangt af van de lijst van herkende termen (merken en modellen uit de catalogus); termen die we niet herkennen staan ter beoordeling in de lijst en tellen niet mee.",
   "tier": "detail",
   "availability": "nieuwe data nodig",
   "events": [],
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nieuw: zie SEO-09.",
    "voorVersie": null
   }
  },
  "SEO-11": {
   "id": "SEO-11",
   "name": "Relevante zoektermen in de top 20",
   "area": "seo-geo",
   "source": "search-console",
   "numerator": "Zoektermen met een gemiddelde positie van 20 of beter",
   "denominator": "Niet van toepassing (aantal)",
   "calculation": "Zoektermen uit Search Console over de laatste 28 beschikbare dagen met minimaal 5 vertoningen die aantoonbaar over hockey of onze producten gaan (zoekterm-v1, src/seo/queryPositions.ts); elke term telt \u00e9\u00e9n keer; cumulatief (top 10 omvat top 3); het eigen merk apart; gemiddelde positie gewogen met de vertoningen",
   "trafficFilter": "Niet van toepassing (Google-gegevens)",
   "period": "Wekelijks vastgelegd over de laatste 28 beschikbare dagen; een trend vergelijkt alleen weken met dezelfde definitie en drempel",
   "since": "Eerste wekelijkse analyse na invoering",
   "definitionVersion": "v1",
   "updates": "wekelijks",
   "limits": "Een gemiddelde positie over 28 dagen is geen dagelijkse ranking. Search Console laat geanonimiseerde zoektermen weg: de dekking staat bij het cijfer. Het cijfer hangt af van de lijst van herkende termen (merken en modellen uit de catalogus); termen die we niet herkennen staan ter beoordeling in de lijst en tellen niet mee.",
   "tier": "detail",
   "availability": "nieuwe data nodig",
   "events": [],
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nieuw: zie SEO-09.",
    "voorVersie": null
   }
  },
  "AFF-01": {
   "id": "AFF-01",
   "name": "Goedgekeurde affiliateverkopen",
   "area": "affiliate",
   "source": "affiliate-netwerken",
   "numerator": "Verkopen met de status goedgekeurd",
   "denominator": "niet van toepassing",
   "calculation": "Aantal per winkel en plek (sub-ID)",
   "trafficFilter": "Niet van toepassing (netwerkgegevens)",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "Nog niet vastgelegd: de huidige rapporten tellen open en goedgekeurde verkopen samen",
   "definitionVersion": "v2",
   "updates": "dagelijks",
   "limits": "De bestaande verkooprapporten geven open plus goedgekeurd samen (voorlopig). Alleen goedgekeurd vraagt de status per transactie te bewaren. Decathlon (Odyssey) geeft geen status per verkoop: daar is goedgekeurd onbekend, niet nul. Plek van oude klikken is niet te herleiden naar kaart en pagina.",
   "tier": "management",
   "availability": "nieuwe data nodig",
   "events": [],
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Transactieregister nog niet tegen de echte netwerken gelezen.",
    "voorVersie": null
   }
  },
  "AFF-02": {
   "id": "AFF-02",
   "name": "Goedgekeurde affiliatecommissies",
   "area": "affiliate",
   "source": "affiliate-netwerken",
   "numerator": "Commissie van goedgekeurde verkopen (ons inkomen)",
   "denominator": "niet van toepassing",
   "calculation": "Som per winkel en maand",
   "trafficFilter": "Niet van toepassing",
   "period": "Per maand of kwartaal",
   "since": "Nog niet vastgelegd: zie AFF-01",
   "definitionVersion": "v2",
   "updates": "dagelijks",
   "limits": "Vertrouwelijk: alleen versleuteld of in de priv\u00e9 studio, nooit in de repository. Open commissie is een voorlopige stand (AFF-05). Decathlon geeft alleen aantallen.",
   "tier": "management",
   "availability": "nieuwe data nodig",
   "events": [],
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Transactieregister nog niet tegen de echte netwerken gelezen.",
    "voorVersie": null
   }
  },
  "AFF-05": {
   "id": "AFF-05",
   "name": "Open en voorlopige verkopen en commissie",
   "area": "affiliate",
   "source": "affiliate-netwerken",
   "numerator": "Verkopen en commissie die nog niet zijn goedgekeurd (open), of de stand open plus goedgekeurd zoals de rapporten die nu geven",
   "denominator": "niet van toepassing",
   "calculation": "Aantal en som per winkel",
   "trafficFilter": "Niet van toepassing",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-11-11",
   "definitionVersion": "v1",
   "updates": "dagelijks",
   "limits": "Kan nog wijzigen of worden afgewezen. Nooit optellen bij goedgekeurd zonder het te zeggen.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [],
   "validatie": null
  },
  "FIN-01": {
   "id": "FIN-01",
   "name": "Winkelomzet (orderwaarde)",
   "area": "financieel",
   "source": "affiliate-netwerken",
   "numerator": "Orderwaarde van verkopen via onze links",
   "denominator": "niet van toepassing",
   "calculation": "Som per winkel",
   "trafficFilter": "Niet van toepassing",
   "period": "Per maand of kwartaal",
   "since": "2026-11-11",
   "definitionVersion": "v1",
   "updates": "dagelijks",
   "limits": "Omzet van de winkel, niet van ons. Onbekend bij bol.com en bij de klikken van Daka; onbekend is geen nul.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [],
   "validatie": null
  },
  "FIN-02": {
   "id": "FIN-02",
   "name": "Eigen productverkopen",
   "area": "financieel",
   "source": "afgeleid",
   "numerator": "Geen: de site heeft geen eigen checkout, voorraad of betaalverwerking",
   "denominator": "niet van toepassing",
   "calculation": "Niet van toepassing",
   "trafficFilter": "Niet van toepassing",
   "period": "niet van toepassing",
   "since": "niet van toepassing",
   "definitionVersion": "v1",
   "updates": "op aanvraag",
   "limits": "Geen eigen productverkopen betekent niet dat er geen eigen omzet is: zie FIN-03.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [],
   "validatie": null
  },
  "FIN-03": {
   "id": "FIN-03",
   "name": "Eigen omzet",
   "area": "financieel",
   "source": "eigenaar",
   "numerator": "Wat JouwHockeystick zelf ontvangt: de affiliatecommissie (AFF-02) en andere inkomsten, als die er zijn",
   "denominator": "niet van toepassing",
   "calculation": "Som van de goedgekeurde commissie en andere ontvangsten, per maand",
   "trafficFilter": "Niet van toepassing",
   "period": "Per maand of kwartaal",
   "since": "niet van toepassing",
   "definitionVersion": "v1",
   "updates": "maandelijks",
   "limits": "Andere inkomsten dan commissie staan nergens in de repository: de eigenaar levert ze aan (boekhouding). Niet gekoppeld, dus niet beschikbaar.",
   "tier": "detail",
   "availability": "bron nog niet gekoppeld",
   "events": [],
   "validatie": null
  },
  "FIN-04": {
   "id": "FIN-04",
   "name": "Directe kosten",
   "area": "financieel",
   "source": "eigenaar",
   "numerator": "Kosten die rechtstreeks bij de site horen (bijvoorbeeld hosting, tools, betaalde API-gebruik, advertenties)",
   "denominator": "niet van toepassing",
   "calculation": "Som per maand",
   "trafficFilter": "Niet van toepassing",
   "period": "Per maand of kwartaal",
   "since": "niet van toepassing",
   "definitionVersion": "v1",
   "updates": "maandelijks",
   "limits": "Alleen door de eigenaar aan te leveren; nooit in de repository. Niet gekoppeld, dus niet beschikbaar.",
   "tier": "detail",
   "availability": "bron nog niet gekoppeld",
   "events": [],
   "validatie": null
  },
  "FIN-05": {
   "id": "FIN-05",
   "name": "Operationeel resultaat",
   "area": "financieel",
   "source": "afgeleid",
   "numerator": "Eigen omzet (FIN-03) min directe kosten (FIN-04)",
   "denominator": "niet van toepassing",
   "calculation": "Verschil per maand, alleen als beide betrouwbaar beschikbaar zijn",
   "trafficFilter": "Niet van toepassing",
   "period": "Per maand of kwartaal",
   "since": "niet van toepassing",
   "definitionVersion": "v1",
   "updates": "maandelijks",
   "limits": "Wordt niet getoond zolang FIN-03 of FIN-04 ontbreekt of onvolledig is; een ontbrekend deel is geen nul.",
   "tier": "detail",
   "availability": "bron nog niet gekoppeld",
   "events": [],
   "validatie": null
  },
  "SOC-01": {
   "id": "SOC-01",
   "name": "Social media (Metricool)",
   "area": "social",
   "source": "metricool",
   "numerator": "Bereik en betrokkenheid zoals Metricool ze geeft",
   "denominator": "niet van toepassing",
   "calculation": "Overgenomen, niet herberekend",
   "trafficFilter": "Niet van toepassing",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-10-06",
   "definitionVersion": "v1",
   "updates": "wekelijks",
   "limits": "Geen tweede Metricool bouwen; koppeling met sessies alleen via utm_source in PostHog (kanaal social).",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [],
   "validatie": null
  },
  "DQ-01": {
   "id": "DQ-01",
   "name": "Verkeerskwaliteit",
   "area": "datakwaliteit",
   "source": "posthog",
   "numerator": "Sessies buiten de groep visitor (technical, outside, ai_agent)",
   "denominator": "Alle sessies op de live site",
   "calculation": "Aandeel per groep (bestaande trafficGroupsQuery)",
   "trafficFilter": "Live site, alle groepen apart getoond",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-12-06",
   "definitionVersion": "v1",
   "updates": "dagelijks",
   "limits": "Een sterke aanwijzing, geen bewijs.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "$pageview"
   ],
   "validatie": null
  },
  "DQ-02": {
   "id": "DQ-02",
   "name": "Mogelijke meetafwijkingen",
   "area": "datakwaliteit",
   "source": "posthog",
   "numerator": "Dagen na de ingangsdatum met aanbodblokken maar zonder winkelvertoningen",
   "denominator": "Dagen na de ingangsdatum",
   "calculation": "Q10 en Q11",
   "trafficFilter": "Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer",
   "period": "Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode",
   "since": "2026-12-06",
   "definitionVersion": "v1",
   "updates": "dagelijks",
   "limits": "Een mogelijke afwijking, geen bewezen meetbreuk; een ontbrekende meting is geen nul. Paginaweergaven en aanbodblokken staan als context erbij.",
   "tier": "detail",
   "availability": "beschikbaar",
   "events": [
    "$pageview",
    "retailer_impression"
   ],
   "validatie": null
  }
 },
 "overzicht": [
  {
   "id": "SEO-02",
   "groep": "Groei & vindbaarheid",
   "studioKey": "vertoningen"
  },
  {
   "id": "SEO-06",
   "groep": "Groei & vindbaarheid",
   "studioKey": "googleKlikken"
  },
  {
   "id": "GRO-01",
   "groep": "Groei & vindbaarheid",
   "studioKey": "bezoeken"
  },
  {
   "id": "SEO-01",
   "groep": "Groei & vindbaarheid",
   "studioKey": null
  },
  {
   "id": "WIN-02",
   "groep": "Commercie & rendement",
   "studioKey": "partnerKlikken"
  },
  {
   "id": "CON-01",
   "groep": "Commercie & rendement",
   "studioKey": "partnerCtr"
  },
  {
   "id": "AFF-01",
   "groep": "Commercie & rendement",
   "studioKey": null
  },
  {
   "id": "AFF-02",
   "groep": "Commercie & rendement",
   "studioKey": null
  }
 ],
 "studioKeys": {
  "SEO-02": "vertoningen",
  "SEO-06": "googleKlikken",
  "SEO-07": "googleCtr",
  "SEO-08": "googlePositie",
  "SEO-09": "top3",
  "SEO-10": "top10",
  "SEO-11": "top20",
  "ENG-01": "vergelijker",
  "ENG-02": "wijzerStart",
  "ENG-03": "wijzerVoltooid",
  "ENG-04": "resultaatCtr",
  "GRO-01": "bezoeken",
  "WIN-02": "partnerKlikken",
  "CON-01": "partnerCtr"
 },
 "gateAlias": {
  "sessiesMetKlik": "CON-01"
 },
 "meetmomenten": [
  {
   "fase": "02",
   "onderdeel": "Herkomst en winkelklik (#389)",
   "livegang": "2026-12-07T13:38:06Z",
   "eersteEvent": null,
   "eersteVolleDag": "2026-12-08"
  },
  {
   "fase": "03",
   "onderdeel": "Winkelvertoningen (#391)",
   "livegang": "2026-12-07T13:38:06Z",
   "eersteEvent": null,
   "eersteVolleDag": "2026-12-08"
  },
  {
   "fase": "04",
   "onderdeel": "Kaartklik, filterkeuze en definities (#393)",
   "livegang": "2026-12-07T13:38:06Z",
   "eersteEvent": null,
   "eersteVolleDag": "2026-12-08"
  }
 ],
 "vergelijkDefinitieVanaf": "2026-12-08",
 "queries": {
  "GP": {
   "titel": "Groeikansen per landingspagina",
   "vraag": "Welke landingspagina krijgt een groeikans?",
   "let_op": "Google en PostHog alleen op pagina en periode samengevoegd.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nieuwe analyse (Search Console per pagina met zes categorie\u00ebn); nog nooit gedraaid en gecontroleerd.",
    "voorVersie": null
   }
  },
  "F1": {
   "titel": "Productcatalogus naar winkelklik",
   "vraag": "Productcatalogus naar winkelklik",
   "let_op": "Een winkelklik op de kaart zelf slaat de productpagina over; dat is geen uitval.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "F2": {
   "titel": "Stickwijzer naar winkelklik",
   "vraag": "Stickwijzer naar winkelklik",
   "let_op": "De strikte keten is: bezoek, start, afgerond, klik. Een advies zonder match eindigt zonder klik; dat is een uitkomst, geen meetfout.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "F3": {
   "titel": "Schoenwijzer naar winkelklik",
   "vraag": "Schoenwijzer naar winkelklik",
   "let_op": "Een keeper krijgt twee vragen en geen modelkeuze. Vraag 7 (pasproblemen) blijft in de browser en staat niet in de meting.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "F4": {
   "titel": "Kennisartikel naar commerciele actie",
   "vraag": "Kennisartikel naar commerciele actie",
   "let_op": "Ondersteunde bijdragen (artikel eerder in de sessie, klik later) overlappen met andere funnels en zijn niet optelbaar. Landingspaginaconversie: de sessie begon op het artikel.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "F5": {
   "titel": "Lengtehulp naar productaanbod en winkelklik",
   "vraag": "Lengtehulp naar productaanbod en winkelklik",
   "let_op": "Een gefilterde lijst na de lengtehulp is een verband in tijd: de bezoeker kan die lijst elders hebben gevonden. Er is geen verplichte stap en geen lichaamslengte in de meting.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "F6": {
   "titel": "Interne zoekfunctie naar commerciele actie",
   "vraag": "Interne zoekfunctie naar commerciele actie",
   "let_op": "De zoekactie zelf kan het resultaat dragen: de stap \"resultaat\" mag dezelfde gebeurtenis (of dezelfde tijdstempel) zijn als de instap. Een zoekactie zonder resultaat (search_no_results) staat in Q08.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "F7": {
   "titel": "Productpagina naar winkelklik",
   "vraag": "Productpagina naar winkelklik",
   "let_op": "Een productpagina zonder prijs of met een enkele winkel kan geen vergelijking tonen; lees dat naast de conversie (`offerCount` op `retailer_click`).",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "C01": {
   "titel": "Vertoningen en klikken per winkel",
   "vraag": "Vertoningen en klikken per winkel",
   "let_op": "Alleen vanaf de eerste volle dag na de livegang van de vertoningen; klikken van daarvoor staan er niet in. Onder 100 vertoningen of 10 klikken is het indicatief; geen significantietoets.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "In opdracht 03 op syntax gecontroleerd op data zonder vertoningen (nul rijen); nog geen cijfer gecontroleerd.",
    "voorVersie": null
   }
  },
  "C02": {
   "titel": "Klikken per 100 viewportvertoningen per winkel",
   "vraag": "Klikken per 100 viewportvertoningen per winkel",
   "let_op": "Alleen vanaf de eerste volle dag na de livegang van de vertoningen; klikken van daarvoor staan er niet in. Onder 100 vertoningen of 10 klikken is het indicatief; geen significantietoets.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "In opdracht 03 op syntax gecontroleerd op data zonder vertoningen (nul rijen); nog geen cijfer gecontroleerd.",
    "voorVersie": null
   }
  },
  "C03": {
   "titel": "Sessieconversie per winkel",
   "vraag": "Sessieconversie per winkel",
   "let_op": "Alleen vanaf de eerste volle dag na de livegang van de vertoningen; klikken van daarvoor staan er niet in. Onder 100 vertoningen of 10 klikken is het indicatief; geen significantietoets.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "In opdracht 03 op syntax gecontroleerd op data zonder vertoningen (nul rijen); nog geen cijfer gecontroleerd.",
    "voorVersie": null
   }
  },
  "C04": {
   "titel": "Conversie per positie",
   "vraag": "Conversie per positie",
   "let_op": "Alleen vanaf de eerste volle dag na de livegang van de vertoningen; klikken van daarvoor staan er niet in. Onder 100 vertoningen of 10 klikken is het indicatief; geen significantietoets.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "In opdracht 03 op syntax gecontroleerd op data zonder vertoningen (nul rijen); nog geen cijfer gecontroleerd.",
    "voorVersie": null
   }
  },
  "C05": {
   "titel": "E\u00e9n aanbieder, meerdere beschikbaar of meerdere getoond",
   "vraag": "E\u00e9n aanbieder, meerdere beschikbaar of meerdere getoond",
   "let_op": "Alleen vanaf de eerste volle dag na de livegang van de vertoningen; klikken van daarvoor staan er niet in. Onder 100 vertoningen of 10 klikken is het indicatief; geen significantietoets.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "In opdracht 03 op syntax gecontroleerd op data zonder vertoningen (nul rijen); nog geen cijfer gecontroleerd.",
    "voorVersie": null
   }
  },
  "C06": {
   "titel": "Conversie naar de aantoonbaar goedkoopste aanbieder",
   "vraag": "Conversie naar de aantoonbaar goedkoopste aanbieder",
   "let_op": "Alleen vanaf de eerste volle dag na de livegang van de vertoningen; klikken van daarvoor staan er niet in. Onder 100 vertoningen of 10 klikken is het indicatief; geen significantietoets.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "In opdracht 03 op syntax gecontroleerd op data zonder vertoningen (nul rijen); nog geen cijfer gecontroleerd.",
    "voorVersie": null
   }
  },
  "C07": {
   "titel": "Productkaart versus vergelijkingstabel",
   "vraag": "Productkaart versus vergelijkingstabel",
   "let_op": "Alleen vanaf de eerste volle dag na de livegang van de vertoningen; klikken van daarvoor staan er niet in. Onder 100 vertoningen of 10 klikken is het indicatief; geen significantietoets.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "In opdracht 03 op syntax gecontroleerd op data zonder vertoningen (nul rijen); nog geen cijfer gecontroleerd.",
    "voorVersie": null
   }
  },
  "C08": {
   "titel": "Winkelprestaties per productcategorie en paginasoort",
   "vraag": "Winkelprestaties per productcategorie en paginasoort",
   "let_op": "Alleen vanaf de eerste volle dag na de livegang van de vertoningen; klikken van daarvoor staan er niet in. Onder 100 vertoningen of 10 klikken is het indicatief; geen significantietoets.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "In opdracht 03 op syntax gecontroleerd op data zonder vertoningen (nul rijen); nog geen cijfer gecontroleerd.",
    "voorVersie": null
   }
  },
  "C09": {
   "titel": "Aandeel in vertoningen en in klikken",
   "vraag": "Aandeel in vertoningen en in klikken",
   "let_op": "Alleen vanaf de eerste volle dag na de livegang van de vertoningen; klikken van daarvoor staan er niet in. Onder 100 vertoningen of 10 klikken is het indicatief; geen significantietoets.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "In opdracht 03 op syntax gecontroleerd op data zonder vertoningen (nul rijen); nog geen cijfer gecontroleerd.",
    "voorVersie": null
   }
  },
  "Q01": {
   "titel": "Landingspagina en kanaal",
   "vraag": "Welke landingspagina's brengen sessies met productinteresse, advies, winkelvertoning en winkelklik?",
   "let_op": "Eerste paginaweergave en bron van de sessie. Vertoningen tellen vanaf de ingangsdatum. Een UTM-bron van Google of Bing is een gemarkeerde campagnelink en geen organisch verkeer.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "Q02": {
   "titel": "Kanalen en AI-verkeer",
   "vraag": "Hoeveel sessies komen uit Google, Bing, social, AI-referrals, AI-agents en onbekend?",
   "let_op": "AI-agents staan buiten het bezoekersfilter en alleen hier apart. Een AI-referral per platform bewijst geen vermelding in een AI-antwoord. Direct en onbekend zijn een kanaal.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "Q03": {
   "titel": "Productinteresse",
   "vraag": "Welke producten, merken en lijsten krijgen actieve klikken?",
   "let_op": "Voor opdracht 04 bestond de kaartklik alleen op /zaalsticks. Een onbekende plek telt niet mee in het gemiddelde.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "Q04": {
   "titel": "Productlagen",
   "vraag": "Hoeveel sessies zagen een adviesproduct of aanbodblok, klikten op een product en zagen een winkelknop?",
   "let_op": "Getoond is niet aangeklikt. Beschikbaar (aanbod in de catalogus) is geen event.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "Q05": {
   "titel": "Homepage",
   "vraag": "Hoe vaak is de homepage landing, en welke route volgt?",
   "let_op": "Vervolgroute alleen via CTA- en blokklikken; paginaweergaven erna staan in F1 tot F7.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "Q06": {
   "titel": "Wijzers",
   "vraag": "Hoeveel advies gestart en afgerond, per wijzer, in events en in unieke sessies?",
   "let_op": "quiz_* is canoniek; advice_* is dezelfde bezoeken. De route staat alleen op de afronding, niet op de start.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "Q07": {
   "titel": "Filters",
   "vraag": "Welke filters kiest een bezoeker echt, en welke staan klaar?",
   "let_op": "Een getoonde gefilterde lijst is geen bewijs van een keuze. Het veld changed bestaat vanaf opdracht 04. Een ontbrekend resultCount is onbekend.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "Q08": {
   "titel": "Zoeken",
   "vraag": "Hoeveel sessies zoeken, vinden niets en gaan naar een winkel (direct en ondersteund)?",
   "let_op": "Alleen aantallen; nooit de tekst. Ondersteund telt elke klik op of na de eerste zoekactie in de sessie en overlapt met directe conversie.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "Q09": {
   "titel": "Content en lengtehulp",
   "vraag": "Welke artikelen en welke lengtehulp leiden naar producten?",
   "let_op": "Ondersteunde bijdragen overlappen en zijn niet optelbaar. Nooit lichaamslengtes. Een ontbrekend resultCount is onbekend.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "Q10": {
   "titel": "Eerste waarneming",
   "vraag": "Sinds wanneer bestaat elk event, elke nieuwe eigenschap en elke nieuwe waarde echt?",
   "let_op": "Gebruik dit voor elke periode over een wijziging heen.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  },
  "Q11": {
   "titel": "Mogelijke meetafwijkingen",
   "vraag": "Op welke dagen zijn er aanbodblokken maar geen vertoningen?",
   "let_op": "Een mogelijke afwijking, geen bewezen meetbreuk. Geen aanbodblokken betekent dat er geen vertoningen te verwachten waren.",
   "validatie": {
    "state": "niet_gevalideerd",
    "sinds": null,
    "opmerking": "Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.",
    "voorVersie": null
   }
  }
 }
};
