import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "58px 66px",
          background: "linear-gradient(125deg, #0D5E4D 0%, #093E34 55%, #5E0F35 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif"
        }}
      >
        {/* Top Brand Row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "18px",
                background: "rgba(255,255,255,0.16)",
                border: "2px solid rgba(255,255,255,0.28)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "34px",
                fontWeight: 800
              }}
            >
              +
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "34px", fontWeight: 800, letterSpacing: "-0.02em" }}>
                HealthShield AI
              </span>
              <span style={{ fontSize: "17px", color: "rgba(255,255,255,0.78)" }}>
                Dedicated Indian Health Insurance Advisor
              </span>
            </div>
          </div>

          <div
            style={{
              padding: "10px 22px",
              borderRadius: "999px",
              background: "rgba(243,200,107,0.18)",
              border: "1.5px solid #F3C86B",
              color: "#F3C86B",
              fontSize: "17px",
              fontWeight: 700,
              letterSpacing: "0.06em"
            }}
          >
            GEMINI 2.5 FLASH · LIVE
          </div>
        </div>

        {/* Main Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "980px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em"
            }}
          >
            Compare 10 Top Health Plans. Spot Every Hidden Claim Trap.
          </div>
          <div style={{ fontSize: "24px", color: "rgba(255,255,255,0.86)", lineHeight: 1.4 }}>
            AI Policy PDF X-Ray · Hospital Bill Payout Simulator · Parents Split Optimizer · PIN Cashless Finder · Sec 80D Calculator
          </div>
        </div>

        {/* Bottom Stats Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "24px",
            borderTop: "1px solid rgba(255,255,255,0.22)"
          }}
        >
          <div style={{ display: "flex", gap: "42px" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "30px", fontWeight: 800, color: "#F3C86B" }}>10 Insurers</span>
              <span style={{ fontSize: "15px", color: "rgba(255,255,255,0.72)" }}>Zero-hallucination scoring</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "30px", fontWeight: 800, color: "#FFFFFF" }}>PDF X-Ray</span>
              <span style={{ fontSize: "15px", color: "rgba(255,255,255,0.72)" }}>Room-rent &amp; co-pay audit</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "30px", fontWeight: 800, color: "#FFFFFF" }}>EN / Hinglish / हिंदी</span>
              <span style={{ fontSize: "15px", color: "rgba(255,255,255,0.72)" }}>Voice auto-fill assistant</span>
            </div>
          </div>

          <div style={{ fontSize: "18px", color: "rgba(255,255,255,0.82)", fontWeight: 600 }}>
            health-shield-ai-eight.vercel.app
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
