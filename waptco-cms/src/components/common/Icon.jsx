"use client";

import React from "react";
import * as LucideIcons from "lucide-react";

/**
 * Common Icon component supporting Lucide React SVG icons and FontAwesome class names.
 * Ensures consistent sizing, alignment, accessibility, and visual style across all 13 modules.
 *
 * @param {Object} props
 * @param {string} props.name - Lucide icon name (e.g., "LayoutDashboard", "Mail", "Search") or FA class string (e.g., "fal fa-envelope")
 * @param {number|string} [props.size=16] - Size in pixels, or preset 'sm' (14), 'md' (18), 'lg' (24)
 * @param {string} [props.className=""] - Additional CSS classes
 * @param {string} [props.title] - Accessible tooltip / title
 * @param {string} [props.ariaLabel] - Accessibility label
 * @param {Object} [props.style] - Inline styles
 */
export default function Icon({
  name,
  size = 16,
  className = "",
  title,
  ariaLabel,
  style = {},
  ...rest
}) {
  if (!name) return null;

  // Resolve numerical size
  let resolvedSize = size;
  if (size === "xs") resolvedSize = 12;
  else if (size === "sm") resolvedSize = 14;
  else if (size === "md") resolvedSize = 18;
  else if (size === "lg") resolvedSize = 24;
  else if (size === "xl") resolvedSize = 32;

  // Check if name is a FontAwesome class string (e.g., "fal fa-chart-simple")
  const isFa =
    typeof name === "string" &&
    (name.includes("fa-") || name.startsWith("fa ") || name.startsWith("fal ") || name.startsWith("fas ") || name.startsWith("far ") || name.startsWith("fab "));

  if (isFa) {
    const isSpin = name.includes("fa-spin");
    return (
      <i
        className={`${name} ${className}`.trim()}
        style={{
          fontSize: typeof resolvedSize === "number" ? `${resolvedSize}px` : resolvedSize,
          verticalAlign: "-0.125em",
          display: "inline-block",
          lineHeight: 1,
          ...style,
        }}
        title={title}
        aria-label={ariaLabel || title}
        aria-hidden={!ariaLabel && !title}
        role={ariaLabel || title ? "img" : undefined}
        {...rest}
      />
    );
  }

  // Look for Lucide icon component
  const LucideComponent = LucideIcons[name];
  if (LucideComponent) {
    return (
      <LucideComponent
        size={resolvedSize}
        className={`lucide-icon ${className}`.trim()}
        style={{
          display: "inline-block",
          verticalAlign: "-0.125em",
          strokeWidth: 2,
          ...style,
        }}
        title={title}
        aria-label={ariaLabel || title}
        aria-hidden={!ariaLabel && !title}
        role={ariaLabel || title ? "img" : undefined}
        {...rest}
      />
    );
  }

  // Fallback: render as FA icon with fa-{name}
  return (
    <i
      className={`fal fa-${name} ${className}`.trim()}
      style={{
        fontSize: typeof resolvedSize === "number" ? `${resolvedSize}px` : resolvedSize,
        verticalAlign: "-0.125em",
        display: "inline-block",
        lineHeight: 1,
        ...style,
      }}
      title={title}
      aria-label={ariaLabel || title}
      aria-hidden={!ariaLabel && !title}
      role={ariaLabel || title ? "img" : undefined}
      {...rest}
    />
  );
}

export { Icon };
