"use client";

import { createElement } from "react";
import { useInView } from "../../hooks/useInView";
import { cn } from "../../utils";

type Tag = "div" | "p" | "ul" | "li" | "section" | "span" | "blockquote";

/** Blok muncul dengan fade + naik + blur-lepas saat masuk viewport. */
export function Reveal({
  as = "div",
  delay = 0,
  y = 28,
  scale = 1,
  threshold = 0.15,
  className,
  children,
  ...rest
}: {
  as?: Tag;
  delay?: number;
  y?: number;
  scale?: number;
  threshold?: number;
  className?: string;
  children: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLElement>, "className">) {
  const [ref, inView] = useInView<HTMLElement>(threshold);
  return createElement(
    as,
    {
      ref,
      "data-in": inView,
      className: cn("reveal", className),
      style: {
        ["--rd" as string]: `${delay}ms`,
        ["--ry" as string]: `${y}px`,
        ["--rs" as string]: scale,
      } as React.CSSProperties,
      ...rest,
    },
    children,
  );
}

/** Judul: tiap kata naik dari balik topeng, bertahap. Pisah baris dengan "\n". */
export function SplitHeading({
  as: Tag = "h2",
  text,
  className,
  id,
  delay = 0,
  step = 70,
}: {
  as?: "h1" | "h2" | "h3";
  text: string;
  className?: string;
  id?: string;
  delay?: number;
  step?: number;
}) {
  const [ref, inView] = useInView<HTMLHeadingElement>(0.35);
  let n = 0;
  return (
    <Tag
      ref={ref}
      id={id}
      data-in={inView}
      className={className}
      aria-label={text.replace(/\n/g, " ")}>
      {text.split("\n").map((line, li) => (
        <span key={li} className="block" aria-hidden>
          {line.split(" ").map((w, wi, arr) => (
            <span key={wi}>
              <span className="split-w">
                <span
                  className="split-i"
                  style={{ transitionDelay: `${delay + step * n++}ms` }}>
                  {w}
                </span>
              </span>
              {wi < arr.length - 1 ? " " : null}
            </span>
          ))}
        </span>
      ))}
    </Tag>
  );
}
