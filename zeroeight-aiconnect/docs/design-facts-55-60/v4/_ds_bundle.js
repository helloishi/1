/* @ds-bundle: {"format":4,"namespace":"WorldsRadioDesignSystem_574ca7","components":[{"name":"Banner","sourcePath":"components/cards/Banner.jsx"},{"name":"CatalogCard","sourcePath":"components/cards/CatalogCard.jsx"},{"name":"ContactCard","sourcePath":"components/cards/ContactCard.jsx"},{"name":"NewsCard","sourcePath":"components/cards/NewsCard.jsx"},{"name":"Popup","sourcePath":"components/cards/Popup.jsx"},{"name":"Button","sourcePath":"components/core/Button.jsx"},{"name":"Chip","sourcePath":"components/core/Chip.jsx"},{"name":"Icon","sourcePath":"components/core/Icon.jsx"},{"name":"IconButton","sourcePath":"components/core/IconButton.jsx"},{"name":"Label","sourcePath":"components/core/Label.jsx"},{"name":"Link","sourcePath":"components/core/Link.jsx"},{"name":"Tabs","sourcePath":"components/core/Tabs.jsx"},{"name":"Toggle","sourcePath":"components/core/Toggle.jsx"},{"name":"SearchField","sourcePath":"components/forms/SearchField.jsx"},{"name":"TextField","sourcePath":"components/forms/TextField.jsx"},{"name":"Accordion","sourcePath":"components/layout/Accordion.jsx"},{"name":"Footer","sourcePath":"components/layout/Footer.jsx"},{"name":"Header","sourcePath":"components/layout/Header.jsx"},{"name":"ListItem","sourcePath":"components/layout/ListItem.jsx"},{"name":"CareerCard","sourcePath":"components/sections/CareerCard.jsx"},{"name":"CityList","sourcePath":"components/sections/CityList.jsx"},{"name":"FaqBlock","sourcePath":"components/sections/FaqBlock.jsx"},{"name":"Hero","sourcePath":"components/sections/Hero.jsx"},{"name":"LeadText","sourcePath":"components/sections/LeadText.jsx"},{"name":"LogoGrid","sourcePath":"components/sections/LogoGrid.jsx"},{"name":"PartnerList","sourcePath":"components/sections/PartnerList.jsx"},{"name":"PromoWord","sourcePath":"components/sections/PromoWord.jsx"},{"name":"SectionHead","sourcePath":"components/sections/SectionHead.jsx"},{"name":"SplitBanner","sourcePath":"components/sections/SplitBanner.jsx"},{"name":"TestimonialCard","sourcePath":"components/sections/TestimonialCard.jsx"}],"sourceHashes":{"components/cards/Banner.jsx":"78ac93ae9f44","components/cards/CatalogCard.jsx":"236b9adb0bfd","components/cards/ContactCard.jsx":"1a1aeb6338fb","components/cards/NewsCard.jsx":"d2ff9660ad47","components/cards/Popup.jsx":"08d2ef27d02e","components/core/Button.jsx":"7532ec42f1fc","components/core/Chip.jsx":"f3b28cb29c13","components/core/Icon.jsx":"712c6132383a","components/core/IconButton.jsx":"25a1b254b29a","components/core/Label.jsx":"6b9b81b86215","components/core/Link.jsx":"430ebf5d7ecd","components/core/Tabs.jsx":"4540011eaa69","components/core/Toggle.jsx":"7a7cdc2bf712","components/forms/SearchField.jsx":"c4a35cb5dfc6","components/forms/TextField.jsx":"8db06084dcb8","components/layout/Accordion.jsx":"e76fbbd6e4e9","components/layout/Footer.jsx":"1863088e28ca","components/layout/Header.jsx":"9338a72cafe4","components/layout/ListItem.jsx":"4a1967996059","components/sections/CareerCard.jsx":"ee8aa85cde3f","components/sections/CityList.jsx":"df5b724f046c","components/sections/FaqBlock.jsx":"f589b4c20d2c","components/sections/Hero.jsx":"dc85822785a1","components/sections/LeadText.jsx":"4d86f78155a0","components/sections/LogoGrid.jsx":"5130c319083a","components/sections/PartnerList.jsx":"643f4b4022a5","components/sections/PromoWord.jsx":"1e55d20d1c0e","components/sections/SectionHead.jsx":"58d843dd309f","components/sections/SplitBanner.jsx":"a70c16328668","components/sections/TestimonialCard.jsx":"6fba04565bfd","ui_kits/app/ChooseWorld.jsx":"6f707399d6ba","ui_kits/app/NowPlaying.jsx":"a87e58ecca0c","ui_kits/app/data.js":"da15d1e224ca"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.WorldsRadioDesignSystem_574ca7 = window.WorldsRadioDesignSystem_574ca7 || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/cards/ContactCard.jsx
try { (() => {
/* Kit "Contacts-Items > Cards": dark grey slab, H4 white title, 01 index top-right, uppercase descriptor bottom-left. Hover lightens to 50%. */
function ContactCard({
  index,
  title,
  descriptor,
  selected = false,
  onClick,
  size = "l",
  style
}) {
  const [h, setH] = React.useState(false);
  const on = h || selected;
  return /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onClick,
    onPointerEnter: () => setH(true),
    onPointerLeave: () => setH(false),
    style: {
      appearance: "none",
      border: 0,
      cursor: "pointer",
      textAlign: "left",
      position: "relative",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      minHeight: size === "l" ? 200 : 140,
      padding: size === "l" ? 20 : 16,
      boxSizing: "border-box",
      borderRadius: "var(--radius-card)",
      background: on ? "#5E5E5C" : "var(--grey)",
      color: "var(--white)",
      fontFamily: "var(--font-sans)",
      transition: "background var(--dur-base) var(--ease-out)",
      width: "100%",
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: size === "l" ? "var(--h4-size)" : "var(--h5-size)",
      fontWeight: 500,
      letterSpacing: "-0.02em",
      lineHeight: 1.1,
      paddingRight: 32
    }
  }, title), index != null && /*#__PURE__*/React.createElement("span", {
    style: {
      position: "absolute",
      right: 16,
      top: 16,
      fontSize: 10,
      letterSpacing: "0.02em"
    }
  }, String(index).padStart(2, "0")), descriptor && /*#__PURE__*/React.createElement("span", {
    style: {
      marginTop: 24,
      fontSize: "var(--body4-size)",
      fontWeight: 500,
      letterSpacing: "var(--body4-ls)",
      textTransform: "uppercase"
    }
  }, descriptor));
}
Object.assign(__ds_scope, { ContactCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/cards/ContactCard.jsx", error: String((e && e.message) || e) }); }

// components/core/Icon.jsx
try { (() => {
/* Kit icon set = thin 1.5px stroke arrows/UI glyphs at 24/20/16. Substitution: Lucide (CDN). name = lucide kebab name. */
const CDN = "https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js";
function ensureLucide(cb) {
  if (window.lucide && window.lucide.icons) return cb();
  let s = document.querySelector("script[data-lucide-cdn]");
  if (!s) {
    s = document.createElement("script");
    s.src = CDN;
    s.setAttribute("data-lucide-cdn", "1");
    document.head.appendChild(s);
  }
  s.addEventListener("load", cb, {
    once: true
  });
}
const pascal = n => n.split("-").map(p => p.charAt(0).toUpperCase() + p.slice(1)).join("");
function Icon({
  name,
  size = 24,
  color = "currentColor",
  strokeWidth = 1.5,
  style
}) {
  const [, tick] = React.useState(0);
  React.useEffect(() => {
    let alive = true;
    ensureLucide(() => alive && tick(t => t + 1));
    return () => {
      alive = false;
    };
  }, []);
  if (name === "dot") return /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-block",
      width: size / 3,
      height: size / 3,
      borderRadius: 99,
      background: color,
      ...style
    }
  });
  const node = window.lucide && window.lucide.icons && window.lucide.icons[pascal(name)];
  const kids = node ? Array.isArray(node[2]) ? node[2] : node : [];
  return /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: strokeWidth,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    style: {
      flex: "0 0 auto",
      display: "block",
      ...style
    },
    "aria-hidden": "true"
  }, kids.map((k, i) => Array.isArray(k) && typeof k[0] === "string" ? React.createElement(k[0], {
    key: i,
    ...k[1]
  }) : null));
}
Object.assign(__ds_scope, { Icon });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Icon.jsx", error: String((e && e.message) || e) }); }

// components/cards/CatalogCard.jsx
try { (() => {
/* Kit "Catalog-Cards": square photo with H4 name bottom-left; hover blurs the photo and slides up a white detail card. */
function CatalogCard({
  image,
  name,
  address,
  description,
  meta,
  href = "#",
  style
}) {
  const [h, setH] = React.useState(false);
  return /*#__PURE__*/React.createElement("a", {
    href: href,
    onPointerEnter: () => setH(true),
    onPointerLeave: () => setH(false),
    style: {
      position: "relative",
      display: "block",
      aspectRatio: "1 / 1",
      borderRadius: "var(--radius-card)",
      overflow: "hidden",
      textDecoration: "none",
      color: "var(--white)",
      fontFamily: "var(--font-sans)",
      background: "var(--grey)",
      ...style
    }
  }, image && /*#__PURE__*/React.createElement("img", {
    src: image,
    alt: "",
    style: {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      objectFit: "cover",
      filter: h ? "blur(12px)" : "none",
      transform: h ? "scale(1.06)" : "none",
      transition: "filter var(--dur-slow) var(--ease-out), transform var(--dur-slow) var(--ease-out)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 16,
      bottom: 16,
      fontSize: "var(--h4-size)",
      fontWeight: 600,
      letterSpacing: "-0.02em",
      lineHeight: 1,
      opacity: h ? 0 : 1,
      transition: "opacity var(--dur-base)"
    }
  }, name), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 8,
      right: 8,
      bottom: 8,
      top: "30%",
      background: "var(--white)",
      color: "var(--grey)",
      borderRadius: "var(--radius-card)",
      padding: 16,
      boxSizing: "border-box",
      display: "flex",
      flexDirection: "column",
      transform: h ? "translateY(0)" : "translateY(110%)",
      transition: "transform var(--dur-slow) var(--ease-out)"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "arrow-up-right",
    size: 16
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: "auto"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "var(--h5-size)",
      fontWeight: 600,
      letterSpacing: "-0.02em",
      lineHeight: 1
    }
  }, name), address && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 6,
      fontSize: "var(--body4-size)",
      fontWeight: 500,
      letterSpacing: "var(--body4-ls)",
      textTransform: "uppercase"
    }
  }, address), description && /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "12px 0 0",
      fontSize: 12,
      lineHeight: 1.3,
      color: "var(--brown-100-50)",
      display: "-webkit-box",
      WebkitLineClamp: 5,
      WebkitBoxOrient: "vertical",
      overflow: "hidden"
    }
  }, description), meta && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      fontSize: "var(--body4-size)",
      fontWeight: 500,
      letterSpacing: "var(--body4-ls)",
      textTransform: "uppercase"
    }
  }, meta))));
}
Object.assign(__ds_scope, { CatalogCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/cards/CatalogCard.jsx", error: String((e && e.message) || e) }); }

// components/cards/Popup.jsx
try { (() => {
/* Kit "Alerts & Pop-Up-Windows": cream card, 1px ink border, radius 16, × top-right */
function Popup({
  title,
  children,
  image,
  onClose,
  actions,
  width = 400,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      width,
      maxWidth: "100%",
      padding: 24,
      boxSizing: "border-box",
      borderRadius: "var(--radius-card)",
      border: "1px solid var(--grey)",
      background: "var(--brown-900)",
      color: "var(--grey)",
      fontFamily: "var(--font-sans)",
      boxShadow: "var(--shadow-elements)",
      ...style
    }
  }, onClose && /*#__PURE__*/React.createElement("button", {
    type: "button",
    "aria-label": "Close",
    onClick: onClose,
    style: {
      position: "absolute",
      right: 16,
      top: 16,
      background: "none",
      border: 0,
      padding: 4,
      cursor: "pointer",
      color: "var(--grey)",
      display: "flex"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "x",
    size: 24
  })), image && /*#__PURE__*/React.createElement("img", {
    src: image,
    alt: "",
    style: {
      width: 160,
      height: 160,
      objectFit: "contain",
      display: "block",
      marginBottom: 16
    }
  }), title && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "var(--h4-size)",
      fontWeight: 500,
      letterSpacing: "-0.02em",
      lineHeight: 1.1,
      paddingRight: 32
    }
  }, title), children && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 8,
      fontSize: "var(--body3-size)",
      lineHeight: 1.3
    }
  }, children), actions && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 24,
      display: "flex",
      gap: 16,
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, actions));
}
Object.assign(__ds_scope, { Popup });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/cards/Popup.jsx", error: String((e && e.message) || e) }); }

// components/core/Button.jsx
try { (() => {
const H = {
  l: "var(--button-h-l)",
  m: "var(--button-h-m)",
  s: "var(--button-h-s)",
  xs: "var(--button-h-xs)"
};
const PX = {
  l: "var(--button-px-l)",
  m: "var(--button-px-m)",
  s: "var(--button-px-s)",
  xs: "var(--button-px-xs)"
};
const FS = {
  l: "var(--button-l-size)",
  m: "var(--button-m-size)",
  s: "var(--button-s-size)",
  xs: "var(--button-s-size)"
};
const IC = {
  l: 20,
  m: 16,
  s: 16,
  xs: 12
};
/* Kit: filled pill with text + dot; on hover the dot becomes an arrow-up-right in an inverted circle. Outline variant has 1px border. Counter shows "(15)". Inverted = for dark backgrounds. */
function Button({
  children,
  variant = "filled",
  size = "l",
  inverted = false,
  icon = "dot",
  hoverIcon = "arrow-up-right",
  counter,
  disabled = false,
  fullWidth = false,
  onClick,
  style
}) {
  const [h, setH] = React.useState(false);
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const paper = inverted ? "var(--grey)" : "var(--white)";
  const filled = variant === "filled";
  let bg, fg, border;
  if (filled) {
    bg = h ? inverted ? "var(--white)" : "var(--grey)" : ink;
    fg = paper;
    border = "1px solid transparent";
    if (h && !inverted) {
      fg = "var(--white-50)";
    }
    if (h && inverted) {
      fg = "var(--brown-100-50)";
    }
  } else {
    bg = h ? ink : "transparent";
    fg = h ? paper : ink;
    border = "1px solid " + (h ? ink : ink);
    if (h && !inverted) fg = "var(--white)";
  }
  if (h && inverted && !filled) {
    bg = "var(--white)";
    fg = "var(--brown-100-50)";
    border = "1px solid var(--white)";
  }
  if (filled && h && !inverted) {
    bg = "var(--grey)";
    fg = "var(--white-50)";
  }
  const showArrow = h && icon === "dot" && !counter;
  return /*#__PURE__*/React.createElement("button", {
    type: "button",
    disabled: disabled,
    onClick: onClick,
    onPointerEnter: () => setH(true),
    onPointerLeave: () => setH(false),
    style: {
      appearance: "none",
      cursor: disabled ? "default" : "pointer",
      height: H[size],
      padding: "0 " + PX[size],
      paddingRight: showArrow ? 4 : PX[size],
      borderRadius: "var(--radius-pill)",
      border,
      background: bg,
      color: fg,
      display: "inline-flex",
      alignItems: "center",
      gap: size === "xs" ? 6 : 12,
      width: fullWidth ? "100%" : undefined,
      justifyContent: fullWidth ? "space-between" : "center",
      boxSizing: "border-box",
      fontFamily: "var(--font-sans)",
      fontSize: FS[size],
      fontWeight: "var(--button-weight)",
      letterSpacing: "var(--button-l-ls)",
      textTransform: "uppercase",
      lineHeight: 1,
      whiteSpace: "nowrap",
      opacity: disabled ? 0.3 : 1,
      transition: "background var(--dur-base) var(--ease-out), color var(--dur-base) var(--ease-out), padding var(--dur-base) var(--ease-out)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", null, children, counter != null && /*#__PURE__*/React.createElement("span", {
    style: {
      marginLeft: 4
    }
  }, "(", counter, ")")), icon && !counter && (showArrow ? /*#__PURE__*/React.createElement("span", {
    style: {
      width: H[size] === "var(--button-h-xs)" ? 18 : "calc(" + H[size] + " - 10px)",
      height: "calc(" + H[size] + " - 10px)",
      borderRadius: 99,
      background: paper,
      color: ink,
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: hoverIcon,
    size: IC[size]
  })) : /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: IC[size]
  })));
}
Object.assign(__ds_scope, { Button });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Button.jsx", error: String((e && e.message) || e) }); }

// components/cards/Banner.jsx
try { (() => {
/* Kit "Banners": grey-20% slab, H4 question, body-3 text, two stacked buttons right */
function Banner({
  title,
  text,
  primary = "Become a partner",
  secondary = "About partnership",
  onPrimary,
  onSecondary,
  stacked = false,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: stacked ? "column" : "row",
      justifyContent: "space-between",
      gap: 24,
      padding: 24,
      borderRadius: "var(--radius-card-lg)",
      background: "var(--brown-100-20)",
      color: "var(--grey)",
      fontFamily: "var(--font-sans)",
      boxSizing: "border-box",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 560
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "var(--h4-size)",
      fontWeight: 500,
      letterSpacing: "-0.02em",
      lineHeight: 1.1
    }
  }, title), text && /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "16px 0 0",
      fontSize: "var(--body3-size)",
      lineHeight: 1.3
    }
  }, text)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 8,
      alignItems: stacked ? "stretch" : "flex-end"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Button, {
    size: "m",
    onClick: onPrimary,
    fullWidth: stacked
  }, primary), /*#__PURE__*/React.createElement(__ds_scope.Button, {
    size: "m",
    variant: "outline",
    onClick: onSecondary,
    fullWidth: stacked
  }, secondary)));
}
Object.assign(__ds_scope, { Banner });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/cards/Banner.jsx", error: String((e && e.message) || e) }); }

// components/core/Chip.jsx
try { (() => {
const H = {
  l: 32,
  m: 28,
  s: 24
};
const FS = {
  l: "var(--body2-size)",
  m: "var(--body4-size)",
  s: "10px"
};
/* Kit "Tabs > Chips": outline default; hover/active = ink fill. removable adds ×. */
function Chip({
  children,
  active = false,
  size = "l",
  inverted = false,
  removable = false,
  onClick,
  onRemove,
  style
}) {
  const [h, setH] = React.useState(false);
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const paper = inverted ? "var(--grey)" : "var(--white)";
  const on = active || h;
  const fg = on ? paper : ink;
  return /*#__PURE__*/React.createElement("button", {
    type: "button",
    "aria-pressed": active,
    onClick: onClick,
    onPointerEnter: () => setH(true),
    onPointerLeave: () => setH(false),
    style: {
      appearance: "none",
      cursor: "pointer",
      height: H[size],
      padding: "0 12px",
      borderRadius: "var(--radius-pill)",
      border: "1px solid " + (on ? inverted ? "var(--white)" : "var(--grey)" : inverted ? "var(--white-50)" : "var(--brown-100-50)"),
      background: on ? inverted ? "var(--white)" : "var(--grey)" : "transparent",
      color: on ? fg : inverted ? "var(--white-50)" : "var(--brown-100-50)",
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      fontFamily: "var(--font-sans)",
      fontSize: FS[size],
      fontWeight: 500,
      letterSpacing: "var(--body2-ls)",
      textTransform: "uppercase",
      lineHeight: 1,
      whiteSpace: "nowrap",
      transition: "background var(--dur-base) var(--ease-out), color var(--dur-base) var(--ease-out)",
      ...style
    }
  }, children, removable && /*#__PURE__*/React.createElement("span", {
    onClick: e => {
      e.stopPropagation();
      onRemove && onRemove();
    },
    style: {
      display: "inline-flex"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "x",
    size: size === "s" ? 12 : 16
  })));
}
Object.assign(__ds_scope, { Chip });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Chip.jsx", error: String((e && e.message) || e) }); }

// components/core/IconButton.jsx
try { (() => {
const D = {
  l: 48,
  m: 40,
  s: 32,
  xs: 24
};
const IC = {
  l: 24,
  m: 20,
  s: 16,
  xs: 12
};
function IconButton({
  icon = "arrow-up-right",
  label,
  size = "l",
  variant = "filled",
  inverted = false,
  onClick,
  style
}) {
  const [h, setH] = React.useState(false);
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const paper = inverted ? "var(--grey)" : "var(--white)";
  const filled = variant === "filled";
  const bg = filled ? h ? paper : ink : h ? ink : "transparent";
  const fg = filled ? h ? ink : paper : h ? paper : ink;
  return /*#__PURE__*/React.createElement("button", {
    type: "button",
    "aria-label": label,
    onClick: onClick,
    onPointerEnter: () => setH(true),
    onPointerLeave: () => setH(false),
    style: {
      appearance: "none",
      cursor: "pointer",
      width: D[size],
      height: D[size],
      borderRadius: 99,
      border: "1px solid " + ink,
      background: bg,
      color: fg,
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 0,
      transition: "background var(--dur-base) var(--ease-out), color var(--dur-base) var(--ease-out)",
      ...style
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: IC[size]
  }));
}
Object.assign(__ds_scope, { IconButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/IconButton.jsx", error: String((e && e.message) || e) }); }

// components/core/Label.jsx
try { (() => {
/* Kit "Labels": outline pill; open = success fill; closed = grey fill; solid = white fill */
function Label({
  children,
  variant = "outline",
  size = "m",
  inverted = false,
  dot = false,
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const map = {
    outline: {
      bg: "transparent",
      fg: ink,
      border: "1px solid " + ink
    },
    open: {
      bg: "var(--success)",
      fg: "var(--white)",
      border: "1px solid var(--success)"
    },
    closed: {
      bg: inverted ? "var(--white-20)" : "var(--brown-100-20)",
      fg: inverted ? "var(--white-50)" : "var(--brown-100-50)",
      border: "1px solid transparent"
    },
    solid: {
      bg: inverted ? "var(--white-50)" : "var(--white)",
      fg: inverted ? "var(--white)" : "var(--grey)",
      border: "1px solid transparent"
    }
  }[variant];
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      height: size === "s" ? "var(--label-h-s)" : "var(--label-h)",
      padding: "0 8px",
      borderRadius: "var(--radius-pill)",
      background: map.bg,
      color: map.fg,
      border: map.border,
      boxSizing: "border-box",
      fontFamily: "var(--font-sans)",
      fontSize: "var(--body4-size)",
      fontWeight: 500,
      letterSpacing: "var(--body4-ls)",
      textTransform: "uppercase",
      lineHeight: 1,
      whiteSpace: "nowrap",
      ...style
    }
  }, children, dot && /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "dot",
    size: 16,
    color: map.fg
  }));
}
Object.assign(__ds_scope, { Label });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Label.jsx", error: String((e && e.message) || e) }); }

// components/cards/NewsCard.jsx
try { (() => {
/* Kit "Cards > News": 16:9 image with label pill, meta "SOURCE | DATE", H4 title (ink → 50% on hover), body-3 excerpt */
function NewsCard({
  image,
  label,
  source,
  date,
  title,
  excerpt,
  href = "#",
  size = "l",
  inverted = false,
  style
}) {
  const [h, setH] = React.useState(false);
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const dim = inverted ? "var(--white-50)" : "var(--brown-100-50)";
  return /*#__PURE__*/React.createElement("a", {
    href: href,
    onPointerEnter: () => setH(true),
    onPointerLeave: () => setH(false),
    style: {
      display: "block",
      textDecoration: "none",
      color: ink,
      fontFamily: "var(--font-sans)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      aspectRatio: "16 / 10",
      borderRadius: "var(--radius-card)",
      overflow: "hidden",
      background: "var(--brown-100-20)"
    }
  }, image && /*#__PURE__*/React.createElement("img", {
    src: image,
    alt: "",
    style: {
      width: "100%",
      height: "100%",
      objectFit: "cover",
      display: "block",
      transform: h ? "scale(1.03)" : "none",
      transition: "transform var(--dur-slow) var(--ease-out)"
    }
  }), label && /*#__PURE__*/React.createElement(__ds_scope.Label, {
    variant: "solid",
    style: {
      position: "absolute",
      left: 16,
      top: 16,
      border: "1px solid var(--grey)"
    }
  }, label)), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 16,
      display: "flex",
      gap: 6,
      color: ink,
      fontSize: "var(--body4-size)",
      fontWeight: 500,
      letterSpacing: "var(--body4-ls)",
      textTransform: "uppercase"
    }
  }, /*#__PURE__*/React.createElement("span", null, source), /*#__PURE__*/React.createElement("span", {
    style: {
      color: dim
    }
  }, "|"), /*#__PURE__*/React.createElement("span", null, date)), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      fontSize: size === "l" ? "var(--h4-size)" : "var(--h5-size)",
      fontWeight: size === "l" ? 600 : 500,
      letterSpacing: "-0.02em",
      lineHeight: 1.1,
      color: h ? dim : ink,
      transition: "color var(--dur-base) var(--ease-out)"
    }
  }, title), excerpt && /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "8px 0 0",
      fontSize: "var(--body3-size)",
      lineHeight: 1.3,
      color: ink,
      maxWidth: 560
    }
  }, excerpt));
}
Object.assign(__ds_scope, { NewsCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/cards/NewsCard.jsx", error: String((e && e.message) || e) }); }

// components/core/Link.jsx
try { (() => {
const FS = {
  l: "var(--button-l-size)",
  m: "var(--button-m-size)",
  s: "var(--button-s-size)"
};
function Link({
  children,
  href = "#",
  size = "m",
  icon,
  inverted = false,
  onClick,
  style
}) {
  const [h, setH] = React.useState(false);
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const dim = inverted ? "var(--white-50)" : "var(--brown-100-50)";
  return /*#__PURE__*/React.createElement("a", {
    href: href,
    onClick: onClick,
    onPointerEnter: () => setH(true),
    onPointerLeave: () => setH(false),
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      color: h ? dim : ink,
      fontFamily: "var(--font-sans)",
      fontSize: FS[size],
      fontWeight: 500,
      letterSpacing: "var(--button-l-ls)",
      textTransform: "uppercase",
      lineHeight: 1.2,
      textDecoration: "underline",
      textUnderlineOffset: 4,
      textDecorationThickness: 1,
      transition: "color var(--dur-base) var(--ease-out)",
      ...style
    }
  }, children, icon && /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: size === "l" ? 20 : 16
  }));
}
Object.assign(__ds_scope, { Link });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Link.jsx", error: String((e && e.message) || e) }); }

// components/core/Tabs.jsx
try { (() => {
const FS = {
  l: "var(--h4-size)",
  m: "var(--h5-size)",
  s: "var(--body1-size)"
};
/* Kit "Tabs": plain text with superscript counter; selected = ink, others = 50% */
function Tabs({
  items,
  value,
  onChange,
  size = "l",
  inverted = false,
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const dim = inverted ? "var(--white-50)" : "var(--brown-100-50)";
  return /*#__PURE__*/React.createElement("div", {
    role: "tablist",
    style: {
      display: "flex",
      gap: size === "l" ? 40 : 24,
      alignItems: "baseline",
      flexWrap: "wrap",
      ...style
    }
  }, items.map(it => {
    const sel = it.id === value;
    return /*#__PURE__*/React.createElement("button", {
      key: it.id,
      role: "tab",
      "aria-selected": sel,
      type: "button",
      onClick: () => onChange && onChange(it.id),
      style: {
        appearance: "none",
        background: "none",
        border: 0,
        padding: 0,
        cursor: "pointer",
        color: sel ? ink : dim,
        fontFamily: "var(--font-sans)",
        fontSize: FS[size],
        fontWeight: 500,
        letterSpacing: "-0.02em",
        lineHeight: 1.1,
        display: "inline-flex",
        alignItems: "flex-start",
        gap: 4,
        transition: "color var(--dur-base) var(--ease-out)"
      },
      onPointerEnter: e => {
        if (!sel) e.currentTarget.style.color = ink;
      },
      onPointerLeave: e => {
        if (!sel) e.currentTarget.style.color = dim;
      }
    }, it.label, it.count != null && /*#__PURE__*/React.createElement("sup", {
      style: {
        fontSize: "0.45em",
        letterSpacing: 0,
        fontWeight: 600,
        lineHeight: 1,
        marginTop: 2
      }
    }, String(it.count).padStart(2, "0")));
  }));
}
Object.assign(__ds_scope, { Tabs });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Tabs.jsx", error: String((e && e.message) || e) }); }

// components/core/Toggle.jsx
try { (() => {
/* Kit toggle: a pill track (grey 20%) with a cream thumb that carries the ON/OFF word. */
function Toggle({
  value = true,
  onChange,
  label,
  onText = "On",
  offText = "Off",
  size = "m",
  inverted = false,
  style
}) {
  const h = size === "l" ? 40 : 32;
  const trackBg = inverted ? "var(--white-20)" : "var(--brown-100-20)";
  const dim = inverted ? "var(--white-50)" : "var(--brown-100-50)";
  const seg = {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    height: h - 8,
    borderRadius: 99,
    fontFamily: "var(--font-sans)",
    fontSize: "var(--body4-size)",
    fontWeight: 500,
    letterSpacing: "var(--body4-ls)",
    textTransform: "uppercase",
    transition: "background var(--dur-base) var(--ease-out), color var(--dur-base) var(--ease-out)"
  };
  return /*#__PURE__*/React.createElement("label", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 16,
      cursor: "pointer",
      ...style
    }
  }, label && /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-sans)",
      fontSize: "var(--body4-size)",
      fontWeight: 500,
      letterSpacing: "var(--body4-ls)",
      textTransform: "uppercase",
      color: dim
    }
  }, label), /*#__PURE__*/React.createElement("span", {
    role: "switch",
    "aria-checked": value,
    onClick: () => onChange && onChange(!value),
    style: {
      display: "inline-flex",
      width: size === "l" ? 160 : 128,
      height: h,
      padding: 4,
      boxSizing: "border-box",
      borderRadius: 99,
      background: trackBg,
      border: inverted ? "1px solid var(--white)" : "1px solid transparent"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...seg,
      background: value ? "var(--brown-900)" : "transparent",
      color: value ? "var(--grey)" : dim
    }
  }, onText), /*#__PURE__*/React.createElement("span", {
    style: {
      ...seg,
      background: !value ? "var(--brown-900)" : "transparent",
      color: !value ? "var(--grey)" : dim
    }
  }, offText)));
}
Object.assign(__ds_scope, { Toggle });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Toggle.jsx", error: String((e && e.message) || e) }); }

// components/forms/SearchField.jsx
try { (() => {
const H = {
  l: "var(--field-h-l)",
  m: "var(--field-h-m)",
  s: "var(--field-h-s)"
};
/* Kit "Search-Field": 1px outline, uppercase placeholder, "/" shortcut hint at rest; ↵ and × when typing. */
function SearchField({
  value = "",
  onChange,
  onSubmit,
  placeholder = "Enter name or address",
  size = "l",
  inverted = false,
  style
}) {
  const [f, setF] = React.useState(false);
  const [h, setH] = React.useState(false);
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const dim = inverted ? "var(--white-50)" : "var(--brown-100-50)";
  const faint = inverted ? "var(--white-20)" : "var(--brown-100-20)";
  const has = value.length > 0;
  const fs = size === "s" ? "var(--body4-size)" : "var(--body2-size)";
  return /*#__PURE__*/React.createElement("div", {
    onPointerEnter: () => setH(true),
    onPointerLeave: () => setH(false),
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      height: H[size],
      padding: "0 12px 0 16px",
      boxSizing: "border-box",
      borderRadius: size === "s" ? "var(--radius-field-sm)" : "var(--radius-field)",
      border: "1px solid " + (f || has ? ink : h ? dim : faint),
      background: "transparent",
      transition: "border-color var(--dur-base) var(--ease-out)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("input", {
    value: value,
    onChange: e => onChange && onChange(e.target.value),
    onFocus: () => setF(true),
    onBlur: () => setF(false),
    onKeyDown: e => {
      if (e.key === "Enter") onSubmit && onSubmit(value);
      if (e.key === "Escape") onChange && onChange("");
    },
    placeholder: placeholder,
    style: {
      flex: 1,
      minWidth: 0,
      background: "none",
      border: 0,
      outline: "none",
      color: ink,
      fontFamily: "var(--font-sans)",
      fontSize: fs,
      fontWeight: 500,
      letterSpacing: "var(--body2-ls)",
      textTransform: "uppercase",
      caretColor: ink
    }
  }), !f && !has && /*#__PURE__*/React.createElement("span", {
    style: {
      color: dim,
      display: "flex"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "slash",
    size: 16
  })), (f || has) && has && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => onSubmit && onSubmit(value),
    style: {
      background: "none",
      border: 0,
      padding: 0,
      color: ink,
      cursor: "pointer",
      display: "flex"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "corner-down-left",
    size: 16
  })), (f || has) && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => onChange && onChange(""),
    style: {
      background: "none",
      border: 0,
      padding: 0,
      color: has ? ink : dim,
      cursor: "pointer",
      display: "flex"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "x",
    size: 16
  })));
}
Object.assign(__ds_scope, { SearchField });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/SearchField.jsx", error: String((e && e.message) || e) }); }

// components/forms/TextField.jsx
try { (() => {
/* Kit "Text-Field": large outlined box, uppercase placeholder pinned bottom-left, red helper on error, scrolls when full. */
function TextField({
  value = "",
  onChange,
  placeholder = "Write a comment",
  error,
  rows = 6,
  inverted = false,
  style
}) {
  const [f, setF] = React.useState(false);
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const dim = inverted ? "var(--white-50)" : "var(--brown-100-50)";
  const faint = inverted ? "var(--white-20)" : "var(--brown-100-20)";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      ...style
    }
  }, /*#__PURE__*/React.createElement("textarea", {
    value: value,
    onChange: e => onChange && onChange(e.target.value),
    onFocus: () => setF(true),
    onBlur: () => setF(false),
    rows: rows,
    placeholder: placeholder,
    style: {
      width: "100%",
      boxSizing: "border-box",
      resize: "none",
      padding: "16px 16px 40px",
      borderRadius: "var(--radius-field)",
      border: "1px solid " + (error ? "var(--error)" : f || value ? ink : faint),
      background: "transparent",
      outline: "none",
      color: ink,
      fontFamily: "var(--font-sans)",
      fontSize: "var(--body2-size)",
      fontWeight: 500,
      letterSpacing: "var(--body2-ls)",
      textTransform: "uppercase",
      lineHeight: 1.4,
      caretColor: ink
    }
  }), error && /*#__PURE__*/React.createElement("span", {
    style: {
      position: "absolute",
      left: 16,
      bottom: 32,
      color: "var(--error)",
      fontFamily: "var(--font-sans)",
      fontSize: "var(--body4-size)",
      fontWeight: 500,
      letterSpacing: "var(--body4-ls)",
      textTransform: "uppercase"
    }
  }, error), /*#__PURE__*/React.createElement("span", {
    style: {
      position: "absolute",
      right: 16,
      bottom: 16,
      color: dim,
      fontFamily: "var(--font-sans)",
      fontSize: 10,
      letterSpacing: "var(--body4-ls)",
      textTransform: "uppercase"
    }
  }, value.length ? value.length : ""));
}
Object.assign(__ds_scope, { TextField });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/TextField.jsx", error: String((e && e.message) || e) }); }

// components/layout/Accordion.jsx
try { (() => {
/* Kit "List-Elements": numbered rows, H3/H4 question, round + button; open row shows ×; hover row inverts to ink. */
function Accordion({
  items,
  inverted = false,
  size = "l",
  style
}) {
  const [open, setOpen] = React.useState(null);
  const [hov, setHov] = React.useState(null);
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const paper = inverted ? "var(--grey)" : "var(--white)";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-sans)",
      ...style
    }
  }, items.map((it, i) => {
    const isOpen = open === i;
    const isHov = hov === i && !isOpen;
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      onPointerEnter: () => setHov(i),
      onPointerLeave: () => setHov(null),
      style: {
        borderBottom: "1px solid " + (inverted ? "var(--white-20)" : "var(--brown-100-20)"),
        background: isHov ? ink : "transparent",
        color: isHov ? paper : ink,
        borderRadius: isHov ? 4 : 0,
        transition: "background var(--dur-base) var(--ease-out), color var(--dur-base) var(--ease-out)"
      }
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => setOpen(isOpen ? null : i),
      style: {
        appearance: "none",
        background: "none",
        border: 0,
        width: "100%",
        cursor: "pointer",
        color: "inherit",
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: size === "l" ? "24px 16px" : "16px 8px",
        textAlign: "left"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 10,
        letterSpacing: "0.02em",
        alignSelf: "flex-start"
      }
    }, String(i + 1).padStart(2, "0")), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        fontSize: size === "l" ? "var(--h4-size)" : "var(--h5-size)",
        fontWeight: 500,
        letterSpacing: "-0.02em",
        lineHeight: 1.1
      }
    }, it.title), /*#__PURE__*/React.createElement(__ds_scope.IconButton, {
      icon: isOpen ? "x" : "plus",
      label: isOpen ? "Collapse" : "Expand",
      size: "m",
      inverted: isHov ? !inverted : inverted,
      variant: isHov ? "filled" : "filled",
      style: isHov ? {
        background: "var(--brown-900)",
        color: "var(--grey)",
        borderColor: "var(--brown-900)"
      } : undefined
    })), isOpen && /*#__PURE__*/React.createElement("div", {
      style: {
        padding: size === "l" ? "0 16px 32px 42px" : "0 8px 24px 34px",
        fontSize: "var(--body3-size)",
        lineHeight: 1.3,
        maxWidth: 560
      }
    }, it.content));
  }));
}
Object.assign(__ds_scope, { Accordion });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/layout/Accordion.jsx", error: String((e && e.message) || e) }); }

// components/layout/Footer.jsx
try { (() => {
/* Kit "Footer-Navigation": one uppercase row separated by | ; right: socials, "Say hi at email", "Design: …" */
function Footer({
  links = ["About", "Catalog", "For business", "Coffee News", "Careers", "Contacts", "Policy"],
  language = "English",
  email = "info@coffee.guide",
  credit = "Design: Raw Material",
  inverted = false,
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const t = {
    fontFamily: "var(--font-sans)",
    fontSize: "var(--body4-size)",
    fontWeight: 500,
    letterSpacing: "var(--body4-ls)",
    textTransform: "uppercase",
    color: ink,
    textDecoration: "none"
  };
  return /*#__PURE__*/React.createElement("footer", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 24,
      flexWrap: "wrap",
      padding: "24px 0",
      color: ink,
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...t,
      display: "inline-flex",
      alignItems: "center",
      gap: 4
    }
  }, language, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "chevron-down",
    size: 12
  })), links.map(l => /*#__PURE__*/React.createElement(React.Fragment, {
    key: l
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...t,
      opacity: .3
    }
  }, "|"), /*#__PURE__*/React.createElement("a", {
    href: "#",
    style: t
  }, l)))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 16
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...t,
      textTransform: "none",
      letterSpacing: 0
    }
  }, "Say ", /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-block",
      verticalAlign: "middle"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "hand",
    size: 14
  })), " at ", /*#__PURE__*/React.createElement("a", {
    href: "mailto:" + email,
    style: {
      ...t,
      textTransform: "none",
      letterSpacing: 0,
      textDecoration: "underline"
    }
  }, email)), /*#__PURE__*/React.createElement("span", {
    style: {
      ...t,
      textTransform: "none",
      letterSpacing: 0,
      opacity: .5
    }
  }, credit)));
}
Object.assign(__ds_scope, { Footer });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/layout/Footer.jsx", error: String((e && e.message) || e) }); }

// components/layout/Header.jsx
try { (() => {
/* Kit "Header-Navigation": cream bar, tagline left (body-1), items right: LANGUAGE ▾ · CITY · BECOME A PARTNER (filled m) · MENU ●● (outline m). On scroll the bar shrinks to a logo. */
function Header({
  tagline,
  logo,
  language = "English",
  city = "Belgrade, Serbia",
  cta = "Become a partner",
  onCta,
  onMenu,
  menuOpen = false,
  compact = false,
  style
}) {
  const item = {
    fontFamily: "var(--font-sans)",
    fontSize: "var(--body4-size)",
    fontWeight: 500,
    letterSpacing: "var(--body4-ls)",
    textTransform: "uppercase",
    color: "var(--grey)",
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    background: "none",
    border: 0,
    padding: 0,
    cursor: "pointer"
  };
  return /*#__PURE__*/React.createElement("header", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 24,
      padding: compact ? "12px 24px" : "24px 32px",
      background: "var(--brown-900)",
      borderRadius: "var(--radius-card)",
      color: "var(--grey)",
      boxSizing: "border-box",
      ...style
    }
  }, compact || !tagline ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-sans)",
      fontSize: "var(--h5-size)",
      fontWeight: 500,
      letterSpacing: "-0.02em",
      lineHeight: 1,
      whiteSpace: "pre-line"
    }
  }, logo) : /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--font-sans)",
      fontSize: "var(--body1-size)",
      fontWeight: 500,
      lineHeight: 1.1,
      maxWidth: 360
    }
  }, tagline), /*#__PURE__*/React.createElement("nav", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 24
    }
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    style: item
  }, language, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "chevron-down",
    size: 12
  })), /*#__PURE__*/React.createElement("span", {
    style: item
  }, city), cta && /*#__PURE__*/React.createElement(__ds_scope.Button, {
    size: "m",
    onClick: onCta
  }, cta), /*#__PURE__*/React.createElement(__ds_scope.Button, {
    size: "m",
    variant: "outline",
    icon: null,
    onClick: onMenu
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 12
    }
  }, menuOpen ? "Close" : "Menu", /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 2
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "dot",
    size: 14
  }), /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "dot",
    size: 14
  }))))));
}
Object.assign(__ds_scope, { Header });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/layout/Header.jsx", error: String((e && e.message) || e) }); }

// components/layout/ListItem.jsx
try { (() => {
/* Kit "Animated-List-Item": index, H4 name, uppercase descriptor, right-aligned VISIT PAGE link; 1px divider. */
function ListItem({
  index,
  title,
  descriptor,
  linkText = "Visit page",
  href = "#",
  inverted = false,
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: 24,
      padding: "32px 0 16px",
      borderBottom: "1px solid " + (inverted ? "var(--white-20)" : "var(--brown-100-20)"),
      color: ink,
      fontFamily: "var(--font-sans)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12
    }
  }, index != null && /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 10,
      letterSpacing: "0.02em",
      marginTop: 4
    }
  }, String(index).padStart(2, "0")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "var(--h4-size)",
      fontWeight: 500,
      letterSpacing: "-0.02em",
      lineHeight: 1
    }
  }, title), descriptor && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 8,
      fontSize: "var(--body4-size)",
      fontWeight: 500,
      letterSpacing: "var(--body4-ls)",
      textTransform: "uppercase"
    }
  }, descriptor))), /*#__PURE__*/React.createElement(__ds_scope.Link, {
    href: href,
    size: "m",
    icon: "corner-down-right",
    inverted: inverted
  }, linkText));
}
Object.assign(__ds_scope, { ListItem });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/layout/ListItem.jsx", error: String((e && e.message) || e) }); }

// components/sections/CareerCard.jsx
try { (() => {
/* Landing "Careers": 16px card on brown-100/5, outline labels row, H4 title, uppercase company, 3-line clamped text, date | VIEW DETAILS ↗ */
function CareerCard({
  tags = [],
  title,
  company,
  text,
  date,
  linkText = "View details",
  href = "#",
  inverted = false,
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const dim = inverted ? "var(--white-50)" : "var(--brown-100-50)";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 16,
      padding: 20,
      borderRadius: "var(--radius-card)",
      background: inverted ? "var(--white-10)" : "var(--brown-100-5)",
      color: ink,
      fontFamily: "var(--font-sans)",
      boxSizing: "border-box",
      minWidth: 0,
      ...style
    }
  }, tags.length > 0 && /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 6,
      flexWrap: "wrap"
    }
  }, tags.map(t => /*#__PURE__*/React.createElement(__ds_scope.Label, {
    key: t,
    size: "s",
    inverted: inverted
  }, t))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "var(--h5-size)",
      fontWeight: 500,
      letterSpacing: "-0.02em",
      lineHeight: 1.1
    }
  }, title), company && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 6,
      fontSize: "var(--body4-size)",
      fontWeight: 500,
      letterSpacing: "var(--body4-ls)",
      textTransform: "uppercase",
      color: dim
    }
  }, company)), text && /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: "var(--body3-size)",
      lineHeight: 1.3,
      color: dim,
      display: "-webkit-box",
      WebkitLineClamp: 3,
      WebkitBoxOrient: "vertical",
      overflow: "hidden"
    }
  }, text), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: "auto",
      paddingTop: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "var(--body4-size)",
      fontWeight: 500
    }
  }, date), /*#__PURE__*/React.createElement(__ds_scope.Link, {
    href: href,
    size: "s",
    icon: "arrow-up-right",
    inverted: inverted
  }, linkText)));
}
Object.assign(__ds_scope, { CareerCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/sections/CareerCard.jsx", error: String((e && e.message) || e) }); }

// components/sections/CityList.jsx
try { (() => {
/* Landing "Discover other places": centered vertical list — tiny country label above each H3 city name; hover dims to 50%. */
function CityList({
  items,
  onSelect,
  inverted = false,
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const dim = inverted ? "var(--white-50)" : "var(--brown-100-50)";
  const [h, setH] = React.useState(null);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 24,
      color: ink,
      fontFamily: "var(--font-sans)",
      ...style
    }
  }, items.map((it, i) => /*#__PURE__*/React.createElement("button", {
    key: i,
    type: "button",
    onClick: () => onSelect && onSelect(it),
    onPointerEnter: () => setH(i),
    onPointerLeave: () => setH(null),
    style: {
      appearance: "none",
      background: "none",
      border: 0,
      padding: 0,
      cursor: "pointer",
      color: "inherit",
      display: "flex",
      alignItems: "flex-start",
      gap: 8,
      opacity: h === i ? .5 : 1,
      transition: "opacity var(--dur-base) var(--ease-out)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 10,
      letterSpacing: "0.02em",
      color: dim,
      marginTop: 6
    }
  }, it.country), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "var(--h3-size)",
      lineHeight: 1,
      fontWeight: 500,
      letterSpacing: "-0.02em"
    }
  }, it.city))));
}
Object.assign(__ds_scope, { CityList });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/sections/CityList.jsx", error: String((e && e.message) || e) }); }

// components/sections/FaqBlock.jsx
try { (() => {
/* 1024 landing "FAQs": brown-100/5 slab with H2 "FAQs" left and a "Can't find your answer?" note + WRITE US link right; Accordion below. */
function FaqBlock({
  title = "FAQs",
  note = "Can't find your answer?",
  noteText = "No problem: let us know by email, and we'll get back to you as soon as possible.",
  linkText = "Write us",
  href = "#",
  items,
  inverted = false,
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      color: ink,
      fontFamily: "var(--font-sans)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr auto",
      gap: 40,
      alignItems: "start",
      padding: "32px 40px",
      borderRadius: "var(--radius-card)",
      background: inverted ? "var(--white-10)" : "var(--brown-100-5)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "var(--h2-size)",
      lineHeight: 1,
      fontWeight: 500,
      letterSpacing: "-0.02em"
    }
  }, title), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "var(--h5-size)",
      fontWeight: 500,
      letterSpacing: "-0.02em",
      lineHeight: 1.1
    }
  }, note), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "8px 0 0",
      fontSize: "var(--body3-size)",
      lineHeight: 1.3,
      maxWidth: 380
    }
  }, noteText)), /*#__PURE__*/React.createElement(__ds_scope.Link, {
    href: href,
    size: "m",
    icon: "corner-down-right",
    inverted: inverted,
    style: {
      textTransform: "none",
      letterSpacing: 0,
      textDecoration: "none",
      fontSize: "var(--body1-size)",
      marginTop: 4
    }
  }, linkText)), /*#__PURE__*/React.createElement(__ds_scope.Accordion, {
    items: items,
    inverted: inverted,
    size: "s",
    style: {
      marginTop: 16
    }
  }));
}
Object.assign(__ds_scope, { FaqBlock });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/sections/FaqBlock.jsx", error: String((e && e.message) || e) }); }

// components/sections/Hero.jsx
try { (() => {
/* Landing hero: H1 (two lines) left, mascot right; underneath a row with the cookie popup (outline, cream) left and SOUND on/off toggle right. */
function Hero({
  title,
  image,
  cookieText = "By continuing to browse this site, you agree or reject the use of cookies",
  showCookie = true,
  onCookie,
  sound = true,
  onSound,
  inverted = false,
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  return /*#__PURE__*/React.createElement("section", {
    style: {
      color: ink,
      fontFamily: "var(--font-sans)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr auto",
      alignItems: "end",
      gap: 40,
      minHeight: 440
    }
  }, /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: 0,
      fontSize: "clamp(120px, 14vw, 200px)",
      lineHeight: .85,
      fontWeight: 500,
      letterSpacing: "-0.04em",
      whiteSpace: "pre-line"
    }
  }, title), image && /*#__PURE__*/React.createElement("img", {
    src: image,
    alt: "",
    style: {
      width: 460,
      maxWidth: "36vw",
      display: "block",
      justifySelf: "end"
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 24,
      marginTop: 24
    }
  }, showCookie ? /*#__PURE__*/React.createElement(__ds_scope.Popup, {
    width: 620,
    style: {
      padding: "12px 20px",
      display: "flex",
      alignItems: "center",
      gap: 24,
      border: "1px solid " + ink,
      boxShadow: "none",
      background: "transparent"
    },
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(__ds_scope.Link, {
      size: "s",
      onClick: e => {
        e.preventDefault();
        onCookie && onCookie(true);
      },
      inverted: inverted
    }, "Agree"), /*#__PURE__*/React.createElement(__ds_scope.Link, {
      size: "s",
      onClick: e => {
        e.preventDefault();
        onCookie && onCookie(false);
      },
      inverted: inverted
    }, "Reject all"))
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "var(--body3-size)"
    }
  }, cookieText)) : /*#__PURE__*/React.createElement("span", null), /*#__PURE__*/React.createElement(__ds_scope.Toggle, {
    label: "Sound",
    value: sound,
    onChange: onSound,
    inverted: inverted
  })));
}
Object.assign(__ds_scope, { Hero });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/sections/Hero.jsx", error: String((e && e.message) || e) }); }

// components/sections/LeadText.jsx
try { (() => {
/* Landing "About" paragraph: H3 (40/110 M −2) with a leading bullet dot, full width. */
function LeadText({
  children,
  inverted = false,
  size = "l",
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  return /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      color: ink,
      fontFamily: "var(--font-sans)",
      fontSize: size === "l" ? "var(--h3-size)" : "var(--h4-size)",
      lineHeight: 1.1,
      fontWeight: 500,
      letterSpacing: "-0.02em",
      textWrap: "pretty",
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      display: "inline-block",
      width: 12,
      height: 12,
      borderRadius: 99,
      background: ink,
      marginRight: 20,
      verticalAlign: "middle",
      transform: "translateY(-4px)"
    }
  }), children);
}
Object.assign(__ds_scope, { LeadText });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/sections/LeadText.jsx", error: String((e && e.message) || e) }); }

// components/sections/LogoGrid.jsx
try { (() => {
/* 1024 landing "Our Partners": 5-up grid of 16px cream tiles (brown-100/5 on cream) holding monochrome logos; hover dims to 50%. */
function LogoGrid({
  logos,
  columns = 5,
  inverted = false,
  style
}) {
  const [h, setH] = React.useState(null);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: `repeat(${columns},minmax(0,1fr))`,
      gap: 12,
      ...style
    }
  }, logos.map((l, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    onPointerEnter: () => setH(i),
    onPointerLeave: () => setH(null),
    style: {
      aspectRatio: "1/1",
      borderRadius: "var(--radius-card)",
      background: inverted ? "var(--white-10)" : "var(--brown-100-5)",
      color: inverted ? "var(--white)" : "var(--grey)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
      boxSizing: "border-box",
      opacity: h === i ? .5 : 1,
      transition: "opacity var(--dur-base) var(--ease-out)",
      fontFamily: "var(--font-sans)",
      fontWeight: 600,
      letterSpacing: "-0.02em",
      fontSize: 22,
      textAlign: "center"
    }
  }, typeof l === "string" && /\.(png|svg|jpe?g|webp)$/i.test(l) ? /*#__PURE__*/React.createElement("img", {
    src: l,
    alt: "",
    style: {
      maxWidth: "100%",
      maxHeight: "100%",
      filter: inverted ? "invert(1)" : "none"
    }
  }) : l)));
}
Object.assign(__ds_scope, { LogoGrid });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/sections/LogoGrid.jsx", error: String((e && e.message) || e) }); }

// components/sections/PartnerList.jsx
try { (() => {
/* Landing "Our Partners": dark 24px slab, centered head, numbered ListItems; hovering a row floats its logo tile (white 16px card) that follows the cursor. */
function PartnerList({
  items,
  inverted = true,
  head,
  style
}) {
  const [hov, setHov] = React.useState(null);
  const [pos, setPos] = React.useState({
    x: 0,
    y: 0
  });
  const ref = React.useRef(null);
  const move = e => {
    const r = ref.current.getBoundingClientRect();
    setPos({
      x: e.clientX - r.left,
      y: e.clientY - r.top
    });
  };
  return /*#__PURE__*/React.createElement("div", {
    ref: ref,
    onPointerMove: move,
    style: {
      position: "relative",
      background: inverted ? "var(--grey)" : "var(--brown-900)",
      color: inverted ? "var(--white)" : "var(--grey)",
      borderRadius: "var(--radius-card-lg)",
      padding: "48px 24px 32px",
      fontFamily: "var(--font-sans)",
      ...style
    }
  }, head && /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 32
    }
  }, head), items.map((it, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    onPointerEnter: () => setHov(i),
    onPointerLeave: () => setHov(null)
  }, /*#__PURE__*/React.createElement(__ds_scope.ListItem, {
    index: i + 1,
    title: it.title,
    descriptor: it.descriptor,
    linkText: it.linkText || "Visit page",
    href: it.href,
    inverted: inverted,
    style: {
      padding: "24px 0 16px"
    }
  }))), hov != null && items[hov].logo && /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: pos.x + 24,
      top: pos.y - 84,
      width: 216,
      height: 168,
      borderRadius: "var(--radius-card)",
      background: "var(--white)",
      color: "var(--grey)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      pointerEvents: "none",
      boxShadow: "var(--shadow-dark-mode)",
      overflow: "hidden"
    }
  }, typeof items[hov].logo === "string" ? /*#__PURE__*/React.createElement("img", {
    src: items[hov].logo,
    alt: "",
    style: {
      maxWidth: "70%",
      maxHeight: "60%"
    }
  }) : items[hov].logo));
}
Object.assign(__ds_scope, { PartnerList });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/sections/PartnerList.jsx", error: String((e && e.message) || e) }); }

// components/sections/PromoWord.jsx
try { (() => {
/* Landing "Special offers": a single giant word (≈2× H1) centered, with a lot of air. Marquee optional. */
function PromoWord({
  children,
  size = 160,
  inverted = false,
  marquee = false,
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const word = /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-sans)",
      fontSize: size,
      lineHeight: 1,
      fontWeight: 500,
      letterSpacing: "-0.03em",
      color: ink,
      whiteSpace: "nowrap"
    }
  }, children);
  if (!marquee) return /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      padding: "64px 0",
      ...style
    }
  }, word);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      overflow: "hidden",
      padding: "48px 0",
      ...style
    }
  }, /*#__PURE__*/React.createElement("style", null, "@keyframes wr-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "inline-flex",
      gap: 48,
      animation: "wr-marquee 18s linear infinite",
      willChange: "transform"
    }
  }, [0, 1, 2, 3].map(i => /*#__PURE__*/React.createElement(React.Fragment, {
    key: i
  }, word))));
}
Object.assign(__ds_scope, { PromoWord });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/sections/PromoWord.jsx", error: String((e && e.message) || e) }); }

// components/sections/SectionHead.jsx
try { (() => {
/* Landing pages: body-1 label left, optional link right (dimmed, ↳ icon), 1px ink hairline below. Centered variant: body-3 eyebrow above an underlined H2 title. */
function SectionHead({
  label,
  linkText,
  href = "#",
  onLink,
  title,
  centered = false,
  inverted = false,
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const dim = inverted ? "var(--white-50)" : "var(--brown-100-50)";
  if (centered) return /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      color: ink,
      fontFamily: "var(--font-sans)",
      ...style
    }
  }, label && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "var(--body3-size)",
      color: dim
    }
  }, label), title && /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: "12px auto 0",
      maxWidth: 560,
      fontSize: "var(--h3-size)",
      lineHeight: "var(--h3-lh)",
      fontWeight: 500,
      letterSpacing: "-0.02em",
      textDecoration: "underline",
      textDecorationThickness: 1,
      textUnderlineOffset: 6
    }
  }, title));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      color: ink,
      fontFamily: "var(--font-sans)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: 24,
      paddingBottom: 12,
      borderBottom: "1px solid " + ink
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "var(--body1-size)",
      fontWeight: 500,
      lineHeight: 1.1
    }
  }, label), linkText && /*#__PURE__*/React.createElement(__ds_scope.Link, {
    href: href,
    onClick: onLink,
    size: "m",
    icon: "corner-down-right",
    inverted: inverted,
    style: {
      textTransform: "none",
      letterSpacing: 0,
      textDecoration: "none",
      fontSize: "var(--body1-size)",
      color: dim
    }
  }, linkText)), title && /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: "24px 0 0",
      fontSize: "var(--h3-size)",
      lineHeight: "var(--h3-lh)",
      fontWeight: 500,
      letterSpacing: "-0.02em",
      maxWidth: 520
    }
  }, title));
}
Object.assign(__ds_scope, { SectionHead });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/sections/SectionHead.jsx", error: String((e && e.message) || e) }); }

// components/sections/SplitBanner.jsx
try { (() => {
/* 1024 landing "Plan your route": dark 16px slab, H3 top-left, body-3 bottom-left, square photo fills the right half edge to edge. */
function SplitBanner({
  title,
  text,
  image,
  inverted = true,
  ratio = "1fr 1fr",
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: ratio,
      borderRadius: "var(--radius-card)",
      overflow: "hidden",
      background: inverted ? "var(--grey)" : "var(--brown-100-5)",
      color: ink,
      fontFamily: "var(--font-sans)",
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      gap: 48,
      padding: 32
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "var(--h3-size)",
      lineHeight: "var(--h3-lh)",
      fontWeight: 500,
      letterSpacing: "-0.02em",
      maxWidth: 360
    }
  }, title), text && /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: "var(--body3-size)",
      lineHeight: 1.35,
      maxWidth: 420
    }
  }, text)), /*#__PURE__*/React.createElement("div", {
    style: {
      minHeight: 320,
      background: "var(--brown-100-20)"
    }
  }, image && /*#__PURE__*/React.createElement("img", {
    src: image,
    alt: "",
    style: {
      width: "100%",
      height: "100%",
      objectFit: "cover",
      display: "block"
    }
  })));
}
Object.assign(__ds_scope, { SplitBanner });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/sections/SplitBanner.jsx", error: String((e && e.message) || e) }); }

// components/sections/TestimonialCard.jsx
try { (() => {
/* Landing "Reviews": wide 16px card on brown-100/5; 160px square photo left, body-1 quote right; footer = pager "1 / 12" · name + city · VIEW ALL ↗ */
function TestimonialCard({
  photo,
  quote,
  name,
  place,
  index,
  total,
  linkText = "View all",
  href = "#",
  inverted = false,
  style
}) {
  const ink = inverted ? "var(--white)" : "var(--grey)";
  const dim = inverted ? "var(--white-50)" : "var(--brown-100-50)";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "160px minmax(0,1fr)",
      gridTemplateRows: "1fr auto",
      columnGap: 40,
      rowGap: 48,
      padding: 24,
      borderRadius: "var(--radius-card)",
      background: inverted ? "var(--white-10)" : "var(--brown-100-5)",
      color: ink,
      fontFamily: "var(--font-sans)",
      boxSizing: "border-box",
      minWidth: 0,
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 160,
      height: 160,
      borderRadius: 12,
      overflow: "hidden",
      background: "var(--brown-100-20)"
    }
  }, photo && /*#__PURE__*/React.createElement("img", {
    src: photo,
    alt: "",
    style: {
      width: "100%",
      height: "100%",
      objectFit: "cover",
      display: "block"
    }
  })), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: "var(--body1-size)",
      lineHeight: 1.25,
      fontWeight: 500,
      textWrap: "pretty"
    }
  }, quote), /*#__PURE__*/React.createElement("div", {
    style: {
      alignSelf: "end",
      fontSize: "var(--body4-size)",
      fontWeight: 500,
      letterSpacing: "var(--body4-ls)",
      color: dim
    }
  }, index != null && total != null && /*#__PURE__*/React.createElement(React.Fragment, null, index, "\xA0\xA0/\xA0\xA0", total)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-end",
      gap: 24
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "var(--body3-size)",
      fontWeight: 500
    }
  }, name), place && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "var(--body4-size)",
      color: dim,
      marginTop: 2
    }
  }, place)), /*#__PURE__*/React.createElement(__ds_scope.Link, {
    href: href,
    size: "s",
    icon: "arrow-up-right",
    inverted: inverted
  }, linkText)));
}
Object.assign(__ds_scope, { TestimonialCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/sections/TestimonialCard.jsx", error: String((e && e.message) || e) }); }

// ui_kits/app/ChooseWorld.jsx
try { (() => {
const {
  Button,
  Chip,
  Label,
  Toggle,
  ContactCard,
  Icon,
  IconButton
} = window.WorldsRadioDesignSystem_574ca7;
/* Block structure follows the original app screenshots (eyebrow → title → region chips → station carousel → Era → Mood → Tempo → sticky CTA); every element is restyled to the Coffee Guide kit. */
function ChooseWorld({
  onEnter,
  dark,
  setDark
}) {
  const D = window.WR_DATA;
  const [region, setRegion] = React.useState("All");
  const [station, setStation] = React.useState(null);
  const [era, setEra] = React.useState(null);
  const [mood, setMood] = React.useState(null);
  const [tempo, setTempo] = React.useState("Slow");
  const list = D.stations.filter(s => region === "All" || s.region === region);
  const sel = D.stations.find(s => s.id === station);
  const ink = dark ? "var(--white)" : "var(--grey)";
  const dim = dark ? "var(--white-50)" : "var(--brown-100-50)";
  const cap = {
    fontSize: "var(--body4-size)",
    fontWeight: 500,
    letterSpacing: "var(--body4-ls)",
    textTransform: "uppercase",
    color: dim
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      height: "100%",
      display: "flex",
      flexDirection: "column",
      background: dark ? "var(--grey)" : "var(--white)",
      color: ink,
      fontFamily: "var(--font-sans)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      overflowY: "auto",
      padding: "0 0 160px",
      scrollbarWidth: "none"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      margin: 8,
      padding: "14px 16px",
      borderRadius: 16,
      background: "var(--brown-900)",
      color: "var(--grey)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 500,
      lineHeight: 1.1,
      maxWidth: 190
    }
  }, "Radio by time and place \u2014 press play, switch worlds"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement(IconButton, {
    size: "s",
    variant: "outline",
    icon: dark ? "sun" : "moon",
    label: "Theme",
    onClick: () => setDark(!dark)
  }), /*#__PURE__*/React.createElement(Button, {
    size: "s",
    variant: "outline",
    icon: null
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 8
    }
  }, "Menu", /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 2
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "dot",
    size: 12
  }), /*#__PURE__*/React.createElement(Icon, {
    name: "dot",
    size: 12
  })))))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "28px 16px 0",
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      ...cap
    }
  }, "Updated: ", new Date().toLocaleDateString("de-DE")), /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: "8px 0 0",
      fontSize: "var(--h2-size-sm)",
      lineHeight: "var(--h2-lh-sm)",
      fontWeight: 500,
      letterSpacing: "-0.02em",
      textDecoration: "underline",
      textDecorationThickness: 1,
      textUnderlineOffset: 6
    }
  }, "Choose", /*#__PURE__*/React.createElement("br", null), "your world")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      padding: "24px 16px 0",
      overflowX: "auto",
      scrollbarWidth: "none"
    }
  }, D.regions.map(r => /*#__PURE__*/React.createElement(Chip, {
    key: r,
    size: "m",
    inverted: dark,
    active: r === region,
    onClick: () => setRegion(r)
  }, r))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      padding: "16px 16px 0",
      overflowX: "auto",
      scrollbarWidth: "none",
      scrollSnapType: "x mandatory"
    }
  }, list.map((s, i) => {
    const on = station === s.id;
    return /*#__PURE__*/React.createElement("button", {
      key: s.id,
      type: "button",
      onClick: () => setStation(s.id),
      style: {
        flex: "0 0 220px",
        scrollSnapAlign: "start",
        appearance: "none",
        cursor: "pointer",
        textAlign: "left",
        position: "relative",
        height: 180,
        padding: 16,
        boxSizing: "border-box",
        borderRadius: 16,
        border: "1px solid " + (on ? ink : dark ? "var(--white-20)" : "var(--brown-100-20)"),
        background: on ? ink : "transparent",
        color: on ? dark ? "var(--grey)" : "var(--white)" : ink,
        fontFamily: "var(--font-sans)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        transition: "background var(--dur-base), color var(--dur-base)"
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start"
      }
    }, /*#__PURE__*/React.createElement(Label, {
      size: "s",
      variant: i % 3 === 1 ? "closed" : "open",
      dot: true
    }, i % 3 === 1 ? "Closed now" : "On air"), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 10
      }
    }, String(i + 1).padStart(2, "0"))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: "var(--h5-size)",
        fontWeight: 600,
        letterSpacing: "-0.02em",
        lineHeight: 1
      }
    }, s.name), /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 6,
        fontSize: 12,
        fontWeight: 500,
        letterSpacing: "0.02em",
        textTransform: "uppercase"
      }
    }, s.tag), /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 4,
        fontSize: 12,
        fontWeight: 500,
        letterSpacing: "0.02em",
        textTransform: "uppercase",
        opacity: .5
      }
    }, s.city, " \xB7 ", window.WR_localTime(s.tz))));
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "32px 16px 0"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "baseline",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 10
    }
  }, "01"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "var(--h5-size)",
      fontWeight: 500,
      letterSpacing: "-0.02em"
    }
  }, "Era")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginTop: 12,
      flexWrap: "wrap"
    }
  }, D.eras.map(e => /*#__PURE__*/React.createElement(Chip, {
    key: e,
    size: "m",
    inverted: dark,
    active: e === era,
    onClick: () => setEra(e === era ? null : e)
  }, e))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "baseline",
      gap: 8,
      marginTop: 28,
      paddingTop: 20,
      borderTop: "1px solid " + (dark ? "var(--white-20)" : "var(--brown-100-20)")
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 10
    }
  }, "02"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "var(--h5-size)",
      fontWeight: 500,
      letterSpacing: "-0.02em"
    }
  }, "Mood")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 8,
      marginTop: 12
    }
  }, D.moods.map(([n, s], i) => /*#__PURE__*/React.createElement(ContactCard, {
    key: n,
    size: "s",
    index: i + 1,
    title: n,
    descriptor: s,
    selected: mood === n,
    onClick: () => setMood(mood === n ? null : n),
    style: {
      minHeight: 120,
      background: mood === n ? dark ? "var(--white)" : "var(--grey)" : dark ? "var(--white-10)" : "var(--brown-100-5)",
      color: mood === n ? dark ? "var(--grey)" : "var(--white)" : ink,
      border: "1px solid " + (dark ? "var(--white-20)" : "var(--brown-100-20)")
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "baseline",
      gap: 8,
      marginTop: 28,
      paddingTop: 20,
      borderTop: "1px solid " + (dark ? "var(--white-20)" : "var(--brown-100-20)")
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 10
    }
  }, "03"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "var(--h5-size)",
      fontWeight: 500,
      letterSpacing: "-0.02em"
    }
  }, "Tempo")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginTop: 12
    }
  }, D.tempos.map(t => /*#__PURE__*/React.createElement(Button, {
    key: t,
    size: "m",
    variant: t === tempo ? "filled" : "outline",
    inverted: dark,
    icon: null,
    onClick: () => setTempo(t),
    style: {
      flex: 1
    }
  }, t))))), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      padding: "40px 16px 24px",
      background: dark ? "linear-gradient(to bottom, rgba(43,43,43,0), var(--grey) 45%)" : "linear-gradient(to bottom, rgba(255,255,255,0), #fff 45%)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      ...cap,
      textAlign: "center",
      marginBottom: 12,
      color: sel ? ink : dim
    }
  }, sel ? [sel.name, era, mood, tempo].filter(Boolean).join(" | ") : "Choose a world above"), /*#__PURE__*/React.createElement(Button, {
    fullWidth: true,
    inverted: dark,
    disabled: !sel,
    onClick: () => onEnter({
      station: sel,
      era,
      mood,
      tempo
    })
  }, "Enter the sound")));
}
window.ChooseWorld = ChooseWorld;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/app/ChooseWorld.jsx", error: String((e && e.message) || e) }); }

// ui_kits/app/NowPlaying.jsx
try { (() => {
const {
  Button,
  IconButton,
  Label,
  Link,
  Toggle,
  Icon
} = window.WorldsRadioDesignSystem_574ca7;
/* Extrapolated screen (not in either source). Dark-mode catalog rules from the kit: grey page, white outlines, cream accents. */
function NowPlaying({
  pick,
  onBack
}) {
  const D = window.WR_DATA;
  const [playing, setPlaying] = React.useState(true);
  const [idx, setIdx] = React.useState(D.stations.findIndex(s => s.id === pick.station.id));
  const [now, setNow] = React.useState(0);
  const [sound, setSound] = React.useState(true);
  const s = D.stations[idx];
  React.useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setNow(n => (n + 1) % D.queue.length), 7000);
    return () => clearInterval(t);
  }, [playing]);
  const step = d => setIdx(i => (i + d + D.stations.length) % D.stations.length);
  const item = D.queue[now];
  const cap = {
    fontSize: "var(--body4-size)",
    fontWeight: 500,
    letterSpacing: "var(--body4-ls)",
    textTransform: "uppercase"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      height: "100%",
      display: "flex",
      flexDirection: "column",
      background: "var(--grey)",
      color: "var(--white)",
      fontFamily: "var(--font-sans)",
      padding: "16px 16px 24px",
      boxSizing: "border-box"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between"
    }
  }, /*#__PURE__*/React.createElement(Link, {
    size: "s",
    icon: "corner-down-left",
    inverted: true,
    onClick: e => {
      e.preventDefault();
      onBack();
    }
  }, "Back"), /*#__PURE__*/React.createElement(Label, {
    variant: "open",
    dot: true
  }, "On air \xB7 ", window.WR_localTime(s.tz))), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      marginTop: 36
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      ...cap,
      color: "var(--white-50)"
    }
  }, s.city, " \xB7 ", s.tag), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 8,
      fontSize: "var(--h2-size-sm)",
      lineHeight: "var(--h2-lh-sm)",
      fontWeight: 500,
      letterSpacing: "-0.02em",
      textDecoration: "underline",
      textDecorationThickness: 1,
      textUnderlineOffset: 6
    }
  }, s.name), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      gap: 8,
      marginTop: 16,
      flexWrap: "wrap"
    }
  }, [pick.era, pick.mood, pick.tempo].filter(Boolean).map(t => /*#__PURE__*/React.createElement(Label, {
    key: t,
    inverted: true
  }, t)))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      borderRadius: 16,
      overflow: "hidden",
      background: "var(--white)",
      color: "var(--grey)",
      padding: 16,
      minHeight: 200,
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between"
    }
  }, s.img && /*#__PURE__*/React.createElement("img", {
    src: s.img,
    alt: "",
    style: {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      objectFit: "cover",
      filter: "var(--card-blur)",
      transform: "scale(1.2)",
      opacity: .35
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start"
    }
  }, /*#__PURE__*/React.createElement(Label, {
    size: "s"
  }, item.kind), /*#__PURE__*/React.createElement(Icon, {
    name: "arrow-up-right",
    size: 16
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "var(--h4-size)",
      fontWeight: 600,
      letterSpacing: "-0.02em",
      lineHeight: 1
    }
  }, item.title), /*#__PURE__*/React.createElement("div", {
    style: {
      ...cap,
      marginTop: 8,
      color: "var(--brown-100-50)"
    }
  }, item.by, " | ", String(now + 1).padStart(2, "0"), " / ", String(D.queue.length).padStart(2, "0")))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8
    }
  }, D.queue.map((q, i) => /*#__PURE__*/React.createElement("button", {
    key: i,
    type: "button",
    onClick: () => setNow(i),
    style: {
      flex: 1,
      height: 2,
      border: 0,
      padding: 0,
      background: i === now ? "var(--white)" : "var(--white-20)",
      cursor: "pointer"
    }
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 16
    }
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: "arrow-left",
    label: "Previous station",
    variant: "outline",
    inverted: true,
    onClick: () => step(-1)
  }), /*#__PURE__*/React.createElement(Button, {
    inverted: true,
    icon: playing ? "minus" : "arrow-right",
    hoverIcon: playing ? "minus" : "arrow-right",
    onClick: () => setPlaying(p => !p),
    style: {
      minWidth: 150
    }
  }, playing ? "Pause" : "Play"), /*#__PURE__*/React.createElement(IconButton, {
    icon: "arrow-right",
    label: "Next station",
    variant: "outline",
    inverted: true,
    onClick: () => step(1)
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      marginTop: 24
    }
  }, /*#__PURE__*/React.createElement(Toggle, {
    label: "Sound",
    value: sound,
    onChange: setSound,
    inverted: true
  })));
}
window.NowPlaying = NowPlaying;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/app/NowPlaying.jsx", error: String((e && e.message) || e) }); }

// ui_kits/app/data.js
try { (() => {
window.WR_DATA = {
  regions: ["All", "Europe", "Americas", "Asia", "Africa"],
  stations: [{
    id: "it",
    region: "Europe",
    name: "Italy",
    city: "Rome",
    tag: "La dolce vita",
    tz: 1,
    img: "../../assets/photo-cafe.png"
  }, {
    id: "fr",
    region: "Europe",
    name: "France",
    city: "Paris",
    tag: "Nouvelle vague",
    tz: 1
  }, {
    id: "de",
    region: "Europe",
    name: "Germany",
    city: "Berlin",
    tag: "Kraut & tech",
    tz: 1
  }, {
    id: "us",
    region: "Americas",
    name: "United States",
    city: "New York",
    tag: "Jazz & soul",
    tz: -5
  }, {
    id: "br",
    region: "Americas",
    name: "Brazil",
    city: "Rio",
    tag: "Bossa & samba",
    tz: -4
  }, {
    id: "cu",
    region: "Americas",
    name: "Cuba",
    city: "Havana",
    tag: "Son & salsa",
    tz: -5
  }, {
    id: "jp",
    region: "Asia",
    name: "Japan",
    city: "Tokyo",
    tag: "City pop",
    tz: 9
  }, {
    id: "ng",
    region: "Africa",
    name: "Nigeria",
    city: "Lagos",
    tag: "Afrobeat",
    tz: 1
  }],
  eras: ["50s", "60s", "70s", "80s"],
  moods: [["Light", "Effortless"], ["Focus", "Work mode"], ["Evening", "Wind down"], ["Energy", "Drive"]],
  tempos: ["Slow", "Medium", "Fast"],
  queue: [{
    kind: "Music",
    title: "Estate",
    by: "Bruno Martino",
    len: "3:12"
  }, {
    kind: "News",
    title: "Evening bulletin",
    by: "3 min",
    len: "3:00"
  }, {
    kind: "Podcast",
    title: "Songs the city hums",
    by: "Ep. 12 · 18 min",
    len: "18:00"
  }]
};
window.WR_localTime = tz => {
  const d = new Date();
  const m = d.getUTCHours() * 60 + d.getUTCMinutes() + tz * 60;
  const h = (Math.floor(m / 60) % 24 + 24) % 24;
  return String(h).padStart(2, "0") + ":" + String((m % 60 + 60) % 60).padStart(2, "0");
};
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/app/data.js", error: String((e && e.message) || e) }); }

__ds_ns.Banner = __ds_scope.Banner;

__ds_ns.CatalogCard = __ds_scope.CatalogCard;

__ds_ns.ContactCard = __ds_scope.ContactCard;

__ds_ns.NewsCard = __ds_scope.NewsCard;

__ds_ns.Popup = __ds_scope.Popup;

__ds_ns.Button = __ds_scope.Button;

__ds_ns.Chip = __ds_scope.Chip;

__ds_ns.Icon = __ds_scope.Icon;

__ds_ns.IconButton = __ds_scope.IconButton;

__ds_ns.Label = __ds_scope.Label;

__ds_ns.Link = __ds_scope.Link;

__ds_ns.Tabs = __ds_scope.Tabs;

__ds_ns.Toggle = __ds_scope.Toggle;

__ds_ns.SearchField = __ds_scope.SearchField;

__ds_ns.TextField = __ds_scope.TextField;

__ds_ns.Accordion = __ds_scope.Accordion;

__ds_ns.Footer = __ds_scope.Footer;

__ds_ns.Header = __ds_scope.Header;

__ds_ns.ListItem = __ds_scope.ListItem;

__ds_ns.CareerCard = __ds_scope.CareerCard;

__ds_ns.CityList = __ds_scope.CityList;

__ds_ns.FaqBlock = __ds_scope.FaqBlock;

__ds_ns.Hero = __ds_scope.Hero;

__ds_ns.LeadText = __ds_scope.LeadText;

__ds_ns.LogoGrid = __ds_scope.LogoGrid;

__ds_ns.PartnerList = __ds_scope.PartnerList;

__ds_ns.PromoWord = __ds_scope.PromoWord;

__ds_ns.SectionHead = __ds_scope.SectionHead;

__ds_ns.SplitBanner = __ds_scope.SplitBanner;

__ds_ns.TestimonialCard = __ds_scope.TestimonialCard;

})();
