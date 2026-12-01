export const SOLUTION_LIMITS = {
  name: 100,
  shortName: 20,
  menuLabel: 20,
  cardTag: 16,
  shortDescription: 200,
  sectionHeading: 120,
  fullDescription: 5000,
  note: 500,
  imageBadgeTitle: 100,
  imageBadgeSubtitle: 160,
  linkLabel: 80,
  link: 2048,
  technology: 200,
  productCategory: 120,
  subType: 120,
  supportTitle: 120,
  supportDescription: 1000,
};

const object = (value) =>
  value && typeof value === "object" && !Array.isArray(value) ? value : {};

export function isValidSolutionLink(value) {
  if (!value || /[\u0000-\u0020\u007f\\]/.test(value)) return false;
  try {
    if (value.startsWith("/") && !value.startsWith("//")) {
      const path = value.split(/[?#]/, 1)[0];
      const decoded = decodeURIComponent(path);
      return (
        !decoded.startsWith("//") &&
        !decoded.includes("\\") &&
        !/[\u0000-\u001f\u007f]/.test(decoded) &&
        !decoded.split("/").some((segment) => segment === "." || segment === "..")
      );
    }
    const url = new URL(value);
    return (
      value.startsWith("https://") &&
      url.protocol === "https:" &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function validateSolutionForm(form, solutionKey, imageFile) {
  const input = object(form);
  const errors = {};
  const add = (path, message) => {
    errors[path] ||= [];
    errors[path].push(message);
  };

  const localized = (value, path, required = false, max, list = false) => {
    const source = object(value);
    if (
      value !== undefined &&
      (value === null || typeof value !== "object" || Array.isArray(value))
    ) {
      add(path, "Expected localized text.");
    }
    if (source.en !== undefined && typeof source.en !== "string")
      add(`${path}.en`, "Expected text.");
    if (source.ar !== undefined && typeof source.ar !== "string")
      add(`${path}.ar`, "Expected text.");

    const en = typeof source.en === "string" ? source.en.trim() : "";
    const ar = typeof source.ar === "string" ? source.ar.trim() : "";
    if (required && !en) {
      add(
        `${path}.en`,
        list ? "Fill in or remove empty rows." : "English text is required."
      );
    }
    if ((required || en) && !ar) {
      add(
        `${path}.ar`,
        list
          ? "Arabic text is required for every item."
          : "Arabic text is required."
      );
    }
    if (max && en.length > max)
      add(`${path}.en`, `Maximum ${max} characters.`);
    if (max && ar.length > max)
      add(`${path}.ar`, `Maximum ${max} characters.`);
    return { en, ar };
  };

  const links = (value, path) => {
    if (!Array.isArray(value)) {
      add(path, "Expected a list.");
      return [];
    }
    if (value.length > 2) add(path, "Maximum 2 items.");
    value.forEach((entry, index) => {
      const item = object(entry);
      localized(
        item.label,
        `${path}.${index}.label`,
        true,
        SOLUTION_LIMITS.linkLabel
      );
      const link = typeof item.link === "string" ? item.link.trim() : "";
      if (!link) add(`${path}.${index}.link`, "Required.");
      else if (link.length > SOLUTION_LIMITS.link)
        add(`${path}.${index}.link`, `Maximum ${SOLUTION_LIMITS.link} characters.`);
      else if (!isValidSolutionLink(link)) {
        add(
          `${path}.${index}.link`,
          "Enter a path starting with / or a full URL starting with https://"
        );
      }
    });
  };

  const list = (value, path, minimum) => {
    if (!Array.isArray(value)) {
      add(path, "Expected a list.");
      return [];
    }
    if (minimum && value.length === 0) add(path, "Add at least 1 item.");
    return value;
  };

  if (!imageFile && !input.imageUrl) add("image", "Image is required.");

  localized(input.name, "name", true, SOLUTION_LIMITS.name);
  localized(input.sectionHeading, "sectionHeading", true, SOLUTION_LIMITS.sectionHeading);
  localized(input.shortName, "shortName", true, SOLUTION_LIMITS.shortName);
  localized(input.menuLabel, "menuLabel", true, SOLUTION_LIMITS.menuLabel);
  localized(input.cardTag, "cardTag", false, SOLUTION_LIMITS.cardTag);
  localized(input.shortDescription, "shortDescription", true, SOLUTION_LIMITS.shortDescription);
  localized(input.fullDescription, "fullDescription", true, SOLUTION_LIMITS.fullDescription);
  localized(input.note, "note", false, SOLUTION_LIMITS.note);

  const imageBadge = object(input.imageBadge);
  localized(imageBadge.title, "imageBadge.title", false, SOLUTION_LIMITS.imageBadgeTitle);
  localized(imageBadge.subtitle, "imageBadge.subtitle", false, SOLUTION_LIMITS.imageBadgeSubtitle);

  links(input.buttons, "buttons");
  links(input.homeCardLinks, "homeCardLinks");

  if (solutionKey === "technologies") {
    list(input.technologies, "technologies", true).forEach((item, index) =>
      localized(item, `technologies.${index}`, true, SOLUTION_LIMITS.technology, true)
    );
  }
  if (solutionKey === "chemicals") {
    list(input.productCategories, "productCategories", true).forEach((entry, index) => {
      const category = object(entry);
      const path = `productCategories.${index}`;
      localized(category.name, `${path}.name`, true, SOLUTION_LIMITS.productCategory);
      list(category.subTypes, `${path}.subTypes`, true).forEach((subType, subIndex) =>
        localized(subType, `${path}.subTypes.${subIndex}`, true, SOLUTION_LIMITS.subType, true)
      );
    });
  }
  if (solutionKey === "support") {
    list(input.supportSteps, "supportSteps", false).forEach((entry, index) => {
      const step = object(entry);
      localized(step.title, `supportSteps.${index}.title`, true, SOLUTION_LIMITS.supportTitle);
      localized(step.description, `supportSteps.${index}.description`, true, SOLUTION_LIMITS.supportDescription);
    });
  }

  return errors;
}

export function localizeSolutionValidationErrors(errors, t) {
  const known = {
    "Expected localized text.": ["solutions.validation.localized", "Enter valid text."],
    "Expected text.": ["solutions.validation.text", "Enter text."],
    "English text is required.": ["solutions.validation.englishRequired", "English text is required."],
    "Fill in or remove empty rows.": ["solutions.validation.fillOrRemove", "Complete or remove empty rows."],
    "Arabic text is required for every item.": ["solutions.validation.arabicItemRequired", "Arabic text is required for every item."],
    "Arabic text is required.": ["solutions.validation.arabicRequired", "Arabic text is required."],
    "Expected a list.": ["solutions.validation.list", "Enter a list."],
    "Required.": ["solutions.validation.required", "This field is required."],
    "Enter a path starting with / or a full URL starting with https://": [
      "solutions.validation.link",
      "Enter a path starting with / or a full URL starting with https://",
    ],
    "Add at least 1 item.": ["solutions.validation.addItem", "Add at least one item."],
    "Image is required.": ["solutions.validation.imageRequired", "An image is required."],
    "Only the current image can be retained.": ["solutions.validation.imageRetain", "Only the current image can be retained."],
  };

  return Object.fromEntries(
    Object.entries(errors || {}).map(([path, rawMessage]) => {
      const message = Array.isArray(rawMessage) ? rawMessage[0] : rawMessage;
      const maxLength = typeof message === "string" && message.match(/^Maximum (\d+) characters\.$/);
      const maxItems = typeof message === "string" && message.match(/^Maximum (\d+) items\.$/);
      if (maxLength) {
        return [path, t("solutions.validation.maxCharacters", { max: maxLength[1] }, message)];
      }
      if (maxItems) {
        return [path, t("solutions.validation.maxItems", { max: maxItems[1] }, message)];
      }
      const translation = known[message];
      return [path, translation ? t(translation[0], translation[1]) : String(message || "")];
    })
  );
}
