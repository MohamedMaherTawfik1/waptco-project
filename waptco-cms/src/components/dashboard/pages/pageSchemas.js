// Field and Section definitions aligned with WAPTCO Backend pages-home.defaults.ts

export const text = (required = false, max = undefined) => ({
  kind: "text",
  required,
  max,
});

export const image = (required = false, groupLogo = false) => ({
  kind: "image",
  required,
  groupLogo,
});

export const str = () => ({ kind: "string" });
export const bool = () => ({ kind: "boolean" });

export const obj = (fields) => ({
  kind: "object",
  fields,
});

export const list = (item, { count, min, maxItems } = {}) => ({
  kind: "array",
  item,
  count,
  min,
  maxItems,
});

export const link = (defaultValue = "", max = undefined) =>
  obj({
    label: text(true, max),
    link: { kind: "link", required: true, value: defaultValue },
  });

const pair = obj({
  title: text(),
  description: text(),
});

export const PAGE_SCHEMAS = {
  home: {
    hero: {
      kicker: text(false, 60),
      heading: text(true, 90),
      summary: text(true, 260),
      backgroundImage: image(true),
      button1: link("/#capabilities", 28),
      button2: link("/about/", 28),
    },
    introBanner: {
      label: text(false, 60),
      heading: text(true, 120),
      supportingText: text(false, 300),
      rotatingKeywords: list(text(true, 40), { min: 2, maxItems: 8 }),
      button1: link("/contact/", 28),
      button2: link("/about/", 28),
    },
    aboutWaptco: {
      label: text(false, 60),
      statement: text(true, 180),
      missionLine: text(false, 200),
      description: text(true, 400),
      image: image(false),
      steps: list(pair, { count: 3 }),
      button: link("/about/", 28),
    },
    coreAreas: {
      label: text(false, 60),
      heading: text(true, 100),
      intro: text(false, 300),
    },
    howWeDeliver: {
      label: text(false, 60),
      heading: text(true, 100),
      cardLabel: text(false, 60),
      cardText: text(false, 300),
      stats: list(
        obj({
          value: text(false, 30),
          label: text(false, 60),
        }),
        { count: 3 }
      ),
      pillars: list(pair, { count: 3 }),
    },
    industries: {
      label: text(false, 60),
      heading: text(true, 100),
      intro: text(false, 300),
    },
    documentation: {
      label: text(false, 60),
      heading: text(true, 100),
      intro: text(false, 300),
      button: link("/contact/", 28),
      cards: list(
        obj({
          title: text(false, 80),
          description: text(false, 200),
          tags: str(),
        }),
        { count: 4 }
      ),
    },
    ecosystem: {
      label: text(false, 60),
      heading: text(true, 100),
      text: text(false, 300),
      blocks: list(
        obj({
          label: text(false, 50),
          title: text(false, 80),
          description: text(false, 250),
        }),
        { count: 2 }
      ),
      groupLogo: image(false, true),
    },
  },
  about: {
    hero: {
      eyebrow: text(false, 60),
      heading: text(true, 90),
      keyFacts: list(
        obj({
          label: text(false, 50),
          value: text(false, 50),
        }),
        { count: 3 }
      ),
      image: image(true),
    },
    overview: {
      heading: text(true, 100),
      paragraph: text(true, 500),
      cards: list(pair, { count: 3 }),
    },
    visionMission: {
      label: text(false, 60),
      vision: text(true, 350),
      mission: text(true, 350),
      badge: text(false, 40),
    },
    whyWaptco: {
      label: text(false, 60),
      heading: text(true, 100),
      image: image(false),
      items: list(pair, { count: 3 }),
    },
    groupRelationship: {
      label: text(false, 60),
      heading: text(true, 100),
      paragraph: text(false, 400),
      image: image(false),
      tagline: text(false, 100),
      statText: text(false, 100),
    },
  },
  solutions: {
    hero: {
      heading: text(true, 100),
      intro: text(false, 300),
      image: image(true),
    },
    processFramework: {
      label: text(false, 60),
      heading: text(true, 100),
      paragraph: text(false, 350),
      requirements: list(
        obj({
          label: text(true, 60),
          technologies: bool(),
          chemicals: bool(),
          support: bool(),
        })
      ),
      summaryLine: text(false, 150),
    },
    catalogueInformation: {
      label: text(false, 60),
      heading: text(true, 100),
      note: text(false, 200),
      image: image(false),
      button: link("/contact/", 28),
      footnote: text(false, 200),
    },
    contact: {
      heading: text(true, 100),
      text: text(false, 300),
      image: image(false),
      button1: link("/contact/", 28),
      button2: link("/about/", 28),
    },
  },
  industries: {
    hero: {
      eyebrow: text(false, 60),
      heading: text(true, 100),
      link: link("/industries/#applications", 28),
    },
    requirementsOverview: {
      heading: text(true, 100),
      items: list(pair, { count: 4 }),
    },
    discovery: {
      label: text(false, 60),
      heading: text(true, 100),
      intro: text(false, 300),
      cards: list(
        obj({
          title: text(false, 80),
          question: text(false, 150),
        }),
        { count: 4 }
      ),
    },
    capabilities: {
      label: text(false, 60),
      heading: text(true, 100),
      subtext: text(false, 300),
      cards: list(
        obj({
          title: text(false, 80),
          badge: text(false, 40),
          description: text(false, 250),
        }),
        { count: 3 }
      ),
    },
  },
  partners: {
    hero: {
      eyebrow: text(false, 60),
      heading: text(true, 100),
      intro: text(false, 300),
      image: image(true),
      imageCaption: text(false, 120),
    },
    relationships: {
      label: text(false, 60),
      heading: text(true, 100),
      text: text(false, 350),
      link: link("/partners/#directory", 28),
    },
    directory: {
      heading: text(true),
      intro: text(),
    },
    categories: {
      heading: text(true),
      note: text(),
    },
    approvedProfile: {
      label: text(false, 60),
      heading: text(true, 100),
      intro: text(false, 300),
      items: list(pair, { count: 6 }),
    },
  },
  resources: {
    hero: {
      heading: text(true, 100),
      intro: text(false, 300),
      button1: link("/resources/#library", 28),
      button2: link("/contact/", 28),
    },
    categories: {
      heading: text(true),
      note: text(),
    },
    library: {
      heading: text(true),
      note: text(),
      searchPlaceholder: text(),
    },
  },
  contact: {
    intro: {
      heading: text(true, 100),
      intro: text(false, 300),
      stepLabels: list(text(true, 60), { count: 3 }),
    },
    enquiryForm: {
      step1Question: text(true, 100),
      fields: list(
        obj({
          label: text(false, 60),
          hint: text(false, 100),
        }),
        { count: 7 }
      ),
      sendButtonLabel: text(true, 40),
      successMessage: text(true, 200),
    },
    sideNotes: {
      whatHappensNextTitle: text(false, 80),
      whatHappensNextText: text(false, 300),
      urgentSupportTitle: text(false, 80),
      urgentSupportText: text(false, 300),
    },
  },
  "shared-blocks": {
    contactCta: {
      label: text(false, 60),
      heading: text(true, 100),
      text: text(true, 350),
      button1: link("/contact/", 28),
      button2: link("/contact/", 28),
      imagePanel: image(false),
      imagePanelTitle: text(false, 80),
      imagePanelSubtitle: text(false, 120),
    },
    discussApplication: {
      heading: text(true, 100),
      text: text(true, 350),
      button: link("/contact/", 28),
      backgroundImage: image(true),
    },
  },
};

export function isArabicTextMissing(value, field) {
  if (field?.kind !== "text") return false;
  const en = typeof value?.en === "string" ? value.en.trim() : "";
  const ar = typeof value?.ar === "string" ? value.ar.trim() : "";
  return Boolean((field.required || en) && !ar);
}

export function missingArabicPaths(value, schema, path = "") {
  if (schema?.kind === "text") {
    return isArabicTextMissing(value, schema) ? [`${path}.ar`] : [];
  }

  if (schema?.kind === "object") {
    const fields = schema.fields || {};
    return Object.entries(fields).flatMap(([key, field]) =>
      missingArabicPaths(value?.[key], field, path ? `${path}.${key}` : key)
    );
  }

  if (schema?.kind === "array") {
    const items = Array.isArray(value) ? value : [];
    const requiredCount = schema.count ?? schema.min ?? 0;
    return Array.from({ length: Math.max(items.length, requiredCount) }, (_, index) =>
      missingArabicPaths(items[index], schema.item, `${path}.${index}`)
    ).flat();
  }

  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      missingArabicPaths(item, undefined, `${path}.${index}`)
    );
  }

  if (!value || typeof value !== "object") return [];
  if (typeof value.en === "string" && typeof value.ar === "string") {
    return value.en.trim() && !value.ar.trim() ? [`${path}.ar`] : [];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    missingArabicPaths(child, undefined, path ? `${path}.${key}` : key)
  );
}

function initialValue(field) {
  if (field?.kind === "array") {
    const count = field.count ?? field.min ?? 0;
    return Array.from({ length: count }, () => initialValue(field.item));
  }
  if (field?.kind === "object") {
    return Object.fromEntries(
      Object.entries(field.fields || {}).map(([key, child]) => [key, initialValue(child)])
    );
  }
  if (field?.kind === "text") return { en: "", ar: "" };
  if (field?.kind === "link") return field.value || "";
  if (field?.kind === "boolean") return false;
  if (field?.kind === "image") return null;
  if (field?.kind === "string") return "";
  return undefined;
}

function normalizeField(field, value) {
  if (field?.kind === "array") {
    const current = Array.isArray(value) ? value : [];
    const length = field.count ?? current.length;
    return Array.from({ length }, (_, index) =>
      normalizeField(field.item, current[index] === undefined ? initialValue(field.item) : current[index])
    );
  }
  if (field?.kind === "object") {
    const current = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    return {
      ...current,
      ...Object.fromEntries(
        Object.entries(field.fields || {}).map(([key, child]) => [
          key,
          normalizeField(child, current[key] === undefined ? initialValue(child) : current[key]),
        ])
      ),
    };
  }
  return value;
}

export function normalizePageContent(pageKey, content) {
  const current = content && typeof content === "object" ? content : {};
  const fields = PAGE_SCHEMAS[pageKey] || {};
  return {
    ...current,
    ...Object.fromEntries(
      Object.entries(fields).map(([section, schema]) => [
        section,
        normalizeField({ kind: "object", fields: schema }, current[section]),
      ])
    ),
  };
}
