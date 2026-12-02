"use client";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

export function QrCode({ value, label }: { value: string; label: string }) {
  const [svg, set_svg] = useState("");
  useEffect(() => {
    let active = true;
    QRCode.toString(value, { type: "svg", margin: 1, errorCorrectionLevel: "M" })
      .then((text) => { if (active) set_svg(text.replace(/fill="#ffffff"/g, 'class="qr_light"').replace(/stroke="#000000"/g, 'class="qr_dark"')); })
      .catch(() => { if (active) set_svg(""); });
    return () => { active = false; };
  }, [value]);
  return <div className="qr_box" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: svg }} />;
}
