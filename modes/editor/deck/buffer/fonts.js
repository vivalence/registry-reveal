export const named = (family) =>
  family.split(",").map((name) => name.trim().replace(/^["']|["']$/g, ""));

export const SOURCE = /url\(["']?([^"')]+)["']?\)/;

export const embedded = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`deck: font ${url} answered ${response.status}`);
  const blob = await response.blob();
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
};

export const inlined = async (families) => {
  const faces = [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .filter((rule) => rule instanceof CSSFontFaceRule)
    .filter((rule) => families.includes(named(rule.style.getPropertyValue("font-family"))[0]));
  const rules = [];
  for (const face of faces) {
    const sheet = face.parentStyleSheet;
    const base = sheet.href === null ? document.baseURI : sheet.href;
    const url = new URL(face.style.getPropertyValue("src").match(SOURCE)[1], base);
    rules.push(face.cssText.replace(SOURCE, `url("${await embedded(url)}")`));
  }
  return rules.join("\n");
};

export const worn = async (element) => {
  const style = getComputedStyle(element);
  const main = style.getPropertyValue("--font-family-sans-text").trim();
  const heading = style.getPropertyValue("--font-family-sans-heading").trim();
  const code = style.getPropertyValue("--font-family-code").trim();
  return (
    `${await inlined([main, heading, code].flatMap(named))}\n` +
    `:root { --r-main-font: ${main}; --r-heading-font: ${heading}; --r-code-font: ${code}; }`
  );
};
