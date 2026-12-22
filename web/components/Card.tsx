import type { HTMLAttributes, ReactNode } from "react";

/**
 * Anna's one card (design system check 11, "one card style"; docs/design/system.md). Every
 * surface that groups content is this component, in one of two sizes: "md" for a section or a
 * stack, "sm" for a stat tile. Both take the look's surface, edge, shadow and radius from the
 * tokens, so a card looks the same on every page and in every look. A tile's label goes in a
 * <div className="label"> as its first child.
 */
type Tag = "div" | "section" | "article" | "li" | "aside";

export function Card({ as = "div", size = "md", className, children, ...rest }: { as?: Tag; size?: "md" | "sm"; children?: ReactNode } & HTMLAttributes<HTMLElement>) {
  const Tag = as;
  const cls = ["card", size === "sm" ? "card-sm" : "", className ?? ""].filter(Boolean).join(" ");
  return (
    <Tag className={cls} {...rest}>
      {children}
    </Tag>
  );
}
