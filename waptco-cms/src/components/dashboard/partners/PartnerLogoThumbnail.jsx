"use client";

import { useEffect, useRef, useState } from "react";

export default function PartnerLogo({ src, name, initials }) {
  const [failed, setFailed] = useState(false);
  const imageRef = useRef(null);
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth === 0) setFailed(true);
  }, []);
  return (
    <span
      className="logo-chip"
      style={{ display: "inline-flex", width: 48, height: 48, minWidth: 48, maxWidth: 48, minHeight: 48, maxHeight: 48, alignItems: "center", justifyContent: "center", overflow: "hidden", verticalAlign: "middle" }}
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={imageRef} src={src} alt={name} onError={() => setFailed(true)} style={{ display: "block", width: "100%", height: "100%", maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
      ) : initials}
    </span>
  );
}

