/**
 * Generates a realistic, local-only sample billing screenshot (1280x760 PNG Blob)
 * so first-time Webflow designers and marketplace reviewers can test every markup and redaction tool in one click.
 */
export async function createSampleScreenshot(): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 760;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 1280, 760);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1280, 62);
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, 62, 1280, 1);

  const dots = ["#ef4444", "#f59e0b", "#22c55e"];
  dots.forEach((c, i) => {
    ctx.beginPath();
    ctx.arc(28 + i * 20, 31, 6, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  });

  ctx.fillStyle = "#f1f5f9";
  ctx.beginPath();
  ctx.roundRect(110, 16, 460, 30, 8);
  ctx.fill();
  ctx.fillStyle = "#475569";
  ctx.font = "500 14px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("app.example-billing.test/settings/invoices", 128, 36);

  ctx.fillStyle = "#146ef5";
  ctx.beginPath();
  ctx.roundRect(1080, 14, 164, 34, 8);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 14px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Download Invoice", 1102, 36);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 63, 240, 697);
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(240, 63, 1, 697);

  const navItems = ["Overview", "Team Members", "Billing & Cards", "API Keys", "Audit Log"];
  navItems.forEach((item, i) => {
    const y = 104 + i * 48;
    if (i === 2) {
      ctx.fillStyle = "#eff6ff";
      ctx.beginPath();
      ctx.roundRect(18, y - 24, 204, 38, 8);
      ctx.fill();
      ctx.fillStyle = "#1d4ed8";
      ctx.font = "600 15px -apple-system, BlinkMacSystemFont, sans-serif";
    } else {
      ctx.fillStyle = "#475569";
      ctx.font = "500 15px -apple-system, BlinkMacSystemFont, sans-serif";
    }
    ctx.fillText(item, 34, y);
  });

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(284, 96, 952, 270, 14);
  ctx.fill();
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.font = "700 24px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Payment Method & Renewal", 316, 144);

  ctx.fillStyle = "#475569";
  ctx.font = "400 15px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Review billing details before publishing this product screenshot.", 316, 174);

  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.roundRect(316, 202, 540, 126, 10);
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.stroke();

  ctx.fillStyle = "#64748b";
  ctx.font = "600 12px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("DEMO ACCOUNT DETAILS (HIDE BEFORE PUBLISHING)", 336, 230);

  ctx.fillStyle = "#0f172a";
  ctx.font = "600 17px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("Card:  4242 4242 4242 0194", 336, 264);
  ctx.fillText("Email: alex.morgan@example.test", 336, 294);
  ctx.fillText("Token: sk_test_sample_99184720", 336, 320);

  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(910, 240, 286, 46, 10);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 15px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Retry Payment Authorization", 948, 269);

  ctx.fillStyle = "#fef2f2";
  ctx.beginPath();
  ctx.roundRect(284, 404, 952, 118, 14);
  ctx.fill();
  ctx.strokeStyle = "#fecaca";
  ctx.stroke();

  ctx.fillStyle = "#991b1b";
  ctx.font = "700 18px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Invoice #INV-2027-0418 requires 3DS confirmation", 316, 446);
  ctx.fillStyle = "#7f1d1d";
  ctx.font = "400 15px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Tip: Drop numbered steps 1, 2, 3 on the buttons above and hide the demo card details with Safe Redact.", 316, 480);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not build sample image."))), "image/png");
  });
}
