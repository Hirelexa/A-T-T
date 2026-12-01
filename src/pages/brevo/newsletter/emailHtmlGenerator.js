/**
 * Email HTML Generator & Parser
 * Produces clean, responsive, email-safe HTML compatible with Gmail, Outlook, Apple Mail, etc.
 * Preserves structured state in an embedded comment for lossless round-trip editing.
 */

import { DEFAULT_GLOBAL_STYLES } from "./newsletterTemplates"

const SERIALIZATION_TAG = "NEWSLETTER_BLOCKS_JSON"

// High-fidelity social icons (PNG / CDN badges for reliable email rendering across all desktop & web clients)
const SOCIAL_ICONS = {
  instagram: {
    color: "https://cdn-icons-png.flaticon.com/512/3955/3955024.png",
    black: "https://cdn-icons-png.flaticon.com/512/717/717392.png",
    white: "https://cdn-icons-png.flaticon.com/512/717/717392.png",
    gray: "https://cdn-icons-png.flaticon.com/512/717/717392.png"
  },
  facebook: {
    color: "https://cdn-icons-png.flaticon.com/512/5968/5968764.png",
    black: "https://cdn-icons-png.flaticon.com/512/733/733547.png",
    white: "https://cdn-icons-png.flaticon.com/512/733/733547.png",
    gray: "https://cdn-icons-png.flaticon.com/512/733/733547.png"
  },
  linkedin: {
    color: "https://cdn-icons-png.flaticon.com/512/3536/3536505.png",
    black: "https://cdn-icons-png.flaticon.com/512/145/145807.png",
    white: "https://cdn-icons-png.flaticon.com/512/145/145807.png",
    gray: "https://cdn-icons-png.flaticon.com/512/145/145807.png"
  },
  twitter: {
    color: "https://cdn-icons-png.flaticon.com/512/5968/5968830.png",
    black: "https://cdn-icons-png.flaticon.com/512/5968/5968830.png",
    white: "https://cdn-icons-png.flaticon.com/512/5968/5968830.png",
    gray: "https://cdn-icons-png.flaticon.com/512/5968/5968830.png"
  },
  youtube: {
    color: "https://cdn-icons-png.flaticon.com/512/1384/1384060.png",
    black: "https://cdn-icons-png.flaticon.com/512/1384/1384060.png",
    white: "https://cdn-icons-png.flaticon.com/512/1384/1384060.png",
    gray: "https://cdn-icons-png.flaticon.com/512/1384/1384060.png"
  },
  website: {
    color: "https://cdn-icons-png.flaticon.com/512/1006/1006771.png",
    black: "https://cdn-icons-png.flaticon.com/512/1006/1006771.png",
    white: "https://cdn-icons-png.flaticon.com/512/1006/1006771.png",
    gray: "https://cdn-icons-png.flaticon.com/512/1006/1006771.png"
  }
}

function renderBlock(block, globalStyles) {
  if (!block) return ""

  switch (block.type) {
    case "header": {
      const padding = block.padding || "24px 20px 16px 20px"
      const align = block.alignment || "center"
      const bg = block.backgroundColor || "transparent"
      const height = block.logoHeight || 40
      const link = block.linkUrl || "https://artchitectourstravel.com"

      return `
        <tr>
          <td align="${align}" style="background-color: ${bg}; padding: ${padding};">
            <a href="${link}" target="_blank" style="text-decoration: none; display: inline-block;">
              <img src="${block.logoUrl || "https://res.cloudinary.com/dxr2sv2qp/image/upload/v1785489674/artchitectours/email-logo-blue.png"}" 
                   alt="Artchitectours" 
                   height="${height}" 
                   style="height: ${height}px; max-height: ${height}px; width: auto; border: 0; display: block; outline: none;" />
            </a>
          </td>
        </tr>
      `
    }

    case "heading": {
      const tag = block.level || "h1"
      const align = block.alignment || "left"
      const color = block.color || globalStyles.headingColor || "#111827"
      const fontSize = block.fontSize || (tag === "h1" ? 26 : tag === "h2" ? 22 : 18)
      const padding = block.padding || "12px 20px 6px 20px"

      return `
        <tr>
          <td align="${align}" style="padding: ${padding};">
            <${tag} style="margin: 0; padding: 0; font-family: ${globalStyles.fontFamily}; font-size: ${fontSize}px; line-height: 1.3; font-weight: 700; color: ${color}; text-align: ${align};">
              ${block.text || ""}
            </${tag}>
          </td>
        </tr>
      `
    }

    case "text": {
      const align = block.alignment || "left"
      const color = block.color || globalStyles.textColor || "#374151"
      const fontSize = block.fontSize || 15
      const lineHeight = block.lineHeight || 1.6
      const padding = block.padding || "8px 20px 16px 20px"

      return `
        <tr>
          <td align="${align}" style="padding: ${padding}; font-family: ${globalStyles.fontFamily}; font-size: ${fontSize}px; line-height: ${lineHeight}; color: ${color}; text-align: ${align};">
            ${block.content || ""}
          </td>
        </tr>
      `
    }

    case "image": {
      const align = block.alignment || "center"
      const width = block.width || 100
      const borderRadius = block.borderRadius || 0
      const padding = block.padding || "8px 20px 16px 20px"
      const alt = block.alt || ""
      const link = block.linkUrl

      const imgHtml = `
        <img src="${block.imageUrl || "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&auto=format&fit=crop&q=80"}" 
             alt="${alt}" 
             style="display: block; width: 100%; max-width: 100%; border: 0; border-radius: ${borderRadius}px; outline: none; text-decoration: none;" />
      `

      return `
        <tr>
          <td align="${align}" style="padding: ${padding};">
            <div style="max-width: ${width}%; margin: 0 ${align === "center" ? "auto" : align === "right" ? "0 0 auto" : "0"};">
              ${link ? `<a href="${link}" target="_blank" style="text-decoration: none; display: block;">${imgHtml}</a>` : imgHtml}
              ${block.caption ? `<div style="font-family: ${globalStyles.fontFamily}; font-size: 12px; color: #6B7280; text-align: ${align}; margin-top: 6px;">${block.caption}</div>` : ""}
            </div>
          </td>
        </tr>
      `
    }

    case "button": {
      const align = block.alignment || "center"
      const bg = block.backgroundColor || globalStyles.primaryColor || "#2563EB"
      const textColor = block.textColor || "#FFFFFF"
      const borderRadius = block.borderRadius !== undefined ? block.borderRadius : 8
      const padding = block.padding || "16px 20px"
      const text = block.text || "Click Here"
      const url = block.url || "https://artchitectourstravel.com"
      const fullWidth = block.fullWidth || false

      return `
        <tr>
          <td align="${align}" style="padding: ${padding};">
            <table border="0" cellpadding="0" cellspacing="0" role="presentation" style="margin: 0 ${align === "center" ? "auto" : align === "right" ? "0 0 auto" : "0"}; ${fullWidth ? "width: 100%;" : ""}">
              <tr>
                <td align="center" bgcolor="${bg}" style="border-radius: ${borderRadius}px; background-color: ${bg};">
                  <a href="${url}" target="_blank" style="font-family: ${globalStyles.fontFamily}; font-size: 15px; font-weight: 700; color: ${textColor}; text-decoration: none; display: inline-block; padding: 12px 28px; border-radius: ${borderRadius}px; background-color: ${bg}; border: 1px solid ${bg};">
                    ${text}
                  </a>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      `
    }

    case "divider": {
      const style = block.style || "solid"
      const color = block.color || "#E5E7EB"
      const thickness = block.thickness || 1
      const width = block.width || 100
      const padding = block.padding || "12px 20px"

      return `
        <tr>
          <td align="center" style="padding: ${padding};">
            <div style="border-top: ${thickness}px ${style} ${color}; width: ${width}%; max-width: 100%; margin: 0 auto; line-height: 0; font-size: 0;">&nbsp;</div>
          </td>
        </tr>
      `
    }

    case "spacer": {
      const height = block.height || 24
      return `
        <tr>
          <td height="${height}" style="font-size: 0; line-height: 0; height: ${height}px;">&nbsp;</td>
        </tr>
      `
    }

    case "columns_2": {
      const padding = block.padding || "16px 20px"
      const ratio = block.ratio || "50-50"
      const col1Width = ratio === "60-40" ? "58%" : ratio === "40-60" ? "38%" : "48%"
      const col2Width = ratio === "60-40" ? "38%" : ratio === "40-60" ? "58%" : "48%"

      const col1Html = (block.col1 || []).map(b => renderBlock(b, globalStyles)).join("")
      const col2Html = (block.col2 || []).map(b => renderBlock(b, globalStyles)).join("")

      const colBg = block.columnBackgroundColor ? `background-color: ${block.columnBackgroundColor}; border-radius: 8px; border: 1px solid #E2E8F0; padding: 12px;` : ""

      return `
        <tr>
          <td style="padding: ${padding};">
            <!--[if mso]>
            <table border="0" cellpadding="0" cellspacing="0" width="100%"><tr><td width="${col1Width}" valign="top">
            <![endif]-->
            <div class="stack-column" style="display: inline-block; width: 100%; max-width: ${col1Width}; vertical-align: top; margin-bottom: 12px; box-sizing: border-box; ${colBg}">
              <table border="0" cellpadding="0" cellspacing="0" width="100%" role="presentation">
                ${col1Html}
              </table>
            </div>
            <!--[if mso]>
            </td><td width="4%" style="font-size:0;">&nbsp;</td><td width="${col2Width}" valign="top">
            <![endif]-->
            <div class="stack-column" style="display: inline-block; width: 100%; max-width: ${col2Width}; vertical-align: top; margin-bottom: 12px; box-sizing: border-box; ${colBg}">
              <table border="0" cellpadding="0" cellspacing="0" width="100%" role="presentation">
                ${col2Html}
              </table>
            </div>
            <!--[if mso]>
            </td></tr></table>
            <![endif]-->
          </td>
        </tr>
      `
    }

    case "social": {
      const align = block.alignment || "center"
      const padding = block.padding || "20px"
      const iconSize = block.iconSize || 24
      const iconStyle = block.iconStyle || "color"
      const platforms = (block.platforms || []).filter(p => p.enabled)

      if (platforms.length === 0) return ""

      const iconsHtml = platforms.map(p => {
        const iconSrc = SOCIAL_ICONS[p.name]?.[iconStyle] || SOCIAL_ICONS[p.name]?.color || SOCIAL_ICONS.website.color
        return `
          <td style="padding: 0 8px;">
            <a href="${p.url || "#"}" target="_blank" style="text-decoration: none; display: inline-block;">
              <img src="${iconSrc}" alt="${p.name}" width="${iconSize}" height="${iconSize}" style="display: block; width: ${iconSize}px; height: ${iconSize}px; border: 0; outline: none;" />
            </a>
          </td>
        `
      }).join("")

      return `
        <tr>
          <td align="${align}" style="padding: ${padding};">
            <table border="0" cellpadding="0" cellspacing="0" role="presentation" style="margin: 0 ${align === "center" ? "auto" : align === "right" ? "0 0 auto" : "0"};">
              <tr>
                ${iconsHtml}
              </tr>
            </table>
          </td>
        </tr>
      `
    }

    case "footer": {
      const align = block.alignment || "center"
      const padding = block.padding || "20px"
      const fontColor = block.fontColor || "#9CA3AF"
      const company = block.companyName || "Artchitectours Travel Services"
      const address = block.address || "Barcelona · Paris · New York · London"
      const year = block.copyrightYear || new Date().getFullYear()
      const unsubText = block.unsubscribeText || "Unsubscribe from this list"
      const unsubUrl = block.unsubscribeUrl || "{{unsubscribe}}"

      return `
        <tr>
          <td align="${align}" style="padding: ${padding}; font-family: ${globalStyles.fontFamily}; font-size: 12px; line-height: 1.6; color: ${fontColor}; text-align: ${align};">
            <p style="margin: 0 0 6px 0; font-weight: 600;">${company}</p>
            <p style="margin: 0 0 6px 0;">${address}</p>
            <p style="margin: 0 0 10px 0;">© ${year} ${company}. All rights reserved.</p>
            <p style="margin: 0;">
              <a href="${unsubUrl}" style="color: ${fontColor}; text-decoration: underline;">
                ${unsubText}
              </a>
            </p>
          </td>
        </tr>
      `
    }

    default:
      return ""
  }
}

/**
 * Generates email-ready HTML containing the responsive table layout
 * and embeds the serialised block data for future round-trip editing.
 */
export function generateEmailHtml(blocks = [], globalStyles = DEFAULT_GLOBAL_STYLES) {
  const styles = { ...DEFAULT_GLOBAL_STYLES, ...globalStyles }
  const serializedState = encodeURIComponent(JSON.stringify({ blocks, globalStyles: styles }))
  const blocksHtml = blocks.map(b => renderBlock(b, styles)).join("\n")

  return `<!-- ${SERIALIZATION_TAG}: ${serializedState} -->
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <title>Artchitectours Newsletter</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    table { border-collapse: collapse !important; }
    body { height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: ${styles.backgroundColor}; }
    a[x-apple-data-detectors] {
      color: inherit !important;
      text-decoration: none !important;
      font-size: inherit !important;
      font-family: inherit !important;
      font-weight: inherit !important;
      line-height: inherit !important;
    }
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; max-width: 100% !important; }
      .fluid-img { width: 100% !important; max-width: 100% !important; height: auto !important; }
      .stack-column { display: block !important; width: 100% !important; max-width: 100% !important; direction: ltr !important; }
      .center-on-mobile { text-align: center !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${styles.backgroundColor}; font-family: ${styles.fontFamily}; color: ${styles.textColor};">
  <center style="width: 100%; background-color: ${styles.backgroundColor};">
    <!-- Outer Container -->
    <div style="max-width: ${styles.contentWidth || 600}px; margin: 0 auto; padding: 24px 12px;">
      <!-- Main Content Card -->
      <table border="0" cellpadding="0" cellspacing="0" width="100%" class="email-container" style="max-width: ${styles.contentWidth || 600}px; background-color: ${styles.contentBackgroundColor}; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); margin: 0 auto;" role="presentation">
        ${blocksHtml}
      </table>
    </div>
  </center>
</body>
</html>`
}

/**
 * Parses raw HTML string and extracts block data if created with this builder.
 * If raw/legacy HTML, wraps it inside a single editable text block.
 */
export function parseEmailHtml(htmlString) {
  if (!htmlString || typeof htmlString !== "string") {
    return { blocks: [], globalStyles: { ...DEFAULT_GLOBAL_STYLES } }
  }

  // Look for serialized comment
  const match = htmlString.match(new RegExp(`<!--\\s*${SERIALIZATION_TAG}:\\s*(.+?)\\s*-->`))
  if (match && match[1]) {
    try {
      const decoded = decodeURIComponent(match[1])
      const data = JSON.parse(decoded)
      if (Array.isArray(data.blocks)) {
        return {
          blocks: data.blocks,
          globalStyles: { ...DEFAULT_GLOBAL_STYLES, ...(data.globalStyles || {}) }
        }
      }
    } catch (e) {
      console.warn("Failed to parse serialized newsletter state:", e)
    }
  }

  // Fallback: Legacy or imported HTML
  return {
    blocks: [
      {
        id: "block_legacy_header",
        type: "header",
        logoUrl: "https://res.cloudinary.com/dxr2sv2qp/image/upload/v1785489674/artchitectours/email-logo-blue.png",
        logoHeight: 40,
        alignment: "center",
        backgroundColor: "#FFFFFF",
        padding: "20px"
      },
      {
        id: "block_legacy_content",
        type: "text",
        content: htmlString,
        alignment: "left",
        fontSize: 15,
        color: "#1F2937",
        lineHeight: 1.6,
        padding: "16px 20px"
      },
      {
        id: "block_legacy_footer",
        type: "footer",
        companyName: "Artchitectours Travel Services",
        address: "Architecture Travel Services",
        copyrightYear: new Date().getFullYear(),
        unsubscribeText: "Unsubscribe",
        unsubscribeUrl: "{{unsubscribe}}",
        alignment: "center",
        padding: "20px"
      }
    ],
    globalStyles: { ...DEFAULT_GLOBAL_STYLES }
  }
}
