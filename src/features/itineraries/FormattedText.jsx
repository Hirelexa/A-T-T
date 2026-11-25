import React from "react"
import { tokenizeFormattedText } from "./itineraryUtils"

const DEFAULT_LINK_STYLE = { color: "#2563EB", textDecoration: "underline", wordBreak: "break-word" }

/**
 * Render description text with the builder's inline formatting (**bold**,
 * *italic*, ~~strike~~, <u>underline</u>, [label](url), bare URLs). Links are
 * real anchors that open the normalised external URL in a new tab.
 */
export function renderFormattedText(content, { linkStyle = DEFAULT_LINK_STYLE, onLinkClick } = {}) {
  if (content === null || content === undefined || content === "") return null
  return tokenizeFormattedText(content).map((tok, i) => {
    switch (tok.type) {
      case "bold": return <strong key={i}>{tok.text}</strong>
      case "italic": return <em key={i}>{tok.text}</em>
      case "strike": return <del key={i}>{tok.text}</del>
      case "underline": return <u key={i}>{tok.text}</u>
      case "link":
        return (
          <a
            key={i}
            href={tok.url}
            target="_blank"
            rel="noopener noreferrer"
            style={linkStyle}
            onClick={(e) => { e.stopPropagation(); if (onLinkClick) onLinkClick(e, tok.url) }}
          >
            {tok.text}
          </a>
        )
      default: return <React.Fragment key={i}>{tok.text}</React.Fragment>
    }
  })
}

export default function FormattedText({ text, linkStyle, onLinkClick }) {
  return <>{renderFormattedText(text, { linkStyle, onLinkClick })}</>
}
