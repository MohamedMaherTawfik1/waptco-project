"use client";

import React from "react";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useI18n } from "@/hooks/useI18n";

export default function SectionCard({
  id,
  num,
  title,
  note,
  missingArCount = 0,
  extraHeader,
  children,
  className = "",
}) {
  const { locale } = useI18n();

  return (
    <section className={`card sec ${className}`} id={id}>
      <div className="card-h">
        {num != null && <span className="num">{num}</span>}
        <div>
          <h2>{title}</h2>
          {note && <div className="sec-note">{note}</div>}
        </div>

        <div className="sp" />

        {missingArCount > 0 && (
          <span className="badge warn" title="Missing Arabic translation">
            <ProtoIcon name="alert" size={13} />
            <span>
              {missingArCount}{" "}
              {locale === "ar" ? "بحاجة للتعريب" : "missing AR"}
            </span>
          </span>
        )}

        {extraHeader}
      </div>

      <div className="card-b">{children}</div>
    </section>
  );
}
