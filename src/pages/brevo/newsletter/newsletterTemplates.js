/**
 * Predefined newsletter templates for Artchitectours email campaigns.
 * Each template contains a structured array of blocks and global styling parameters.
 */

export const DEFAULT_GLOBAL_STYLES = {
  backgroundColor: "#F3F4F6",
  contentBackgroundColor: "#FFFFFF",
  contentWidth: 600,
  fontFamily: "Helvetica, Arial, sans-serif",
  textColor: "#1F2937",
  headingColor: "#111827",
  linkColor: "#2563EB",
  primaryColor: "#2563EB"
}

export const PREDEFINED_TEMPLATES = [
  {
    id: "luxury_architecture_expedition",
    name: "Luxury Architectural Expedition",
    category: "Tours & Travel",
    description: "High-end editorial aesthetic featuring curated imagery, trip highlights, architect quote, and booking CTA.",
    thumbnail: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=700&auto=format&fit=crop&q=80",
    subject: "Japan Architectural Journey: Tadao Ando, SANAA & Modern Heritage",
    previewText: "Private architect-led access to Tokyo, Naoshima, and Kyoto this October.",
    globalStyles: { 
      ...DEFAULT_GLOBAL_STYLES,
      backgroundColor: "#F1F5F9",
      contentBackgroundColor: "#FFFFFF",
      fontFamily: "'Times New Roman', serif",
      primaryColor: "#0F172A",
      headingColor: "#0F172A",
      textColor: "#334155"
    },
    blocks: [
      {
        id: "lux_header",
        type: "header",
        logoUrl: "https://res.cloudinary.com/dxr2sv2qp/image/upload/v1785489674/artchitectours/email-logo-blue.png",
        logoHeight: 38,
        alignment: "center",
        backgroundColor: "#FFFFFF",
        padding: "28px 24px 16px 24px"
      },
      {
        id: "lux_tagline",
        type: "text",
        content: "<p style='margin:0; text-align:center; font-size:11px; letter-spacing:3px; text-transform:uppercase; color:#64748B; font-weight:700; font-family:Helvetica, Arial, sans-serif;'>Curated Travel for Architects & Connoisseurs</p>",
        alignment: "center",
        padding: "0 24px 12px 24px"
      },
      {
        id: "lux_hero_img",
        type: "image",
        imageUrl: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&auto=format&fit=crop&q=80",
        alt: "Contemporary Tokyo Architecture",
        width: 100,
        alignment: "center",
        borderRadius: 12,
        padding: "0 24px 20px 24px",
        caption: "Tokyo International Forum & Omotesando architectural walking series"
      },
      {
        id: "lux_heading",
        type: "heading",
        text: "The Contemporary Architecture of Japan",
        level: "h1",
        alignment: "center",
        color: "#0F172A",
        fontSize: 28,
        padding: "12px 28px 8px 28px"
      },
      {
        id: "lux_intro",
        type: "text",
        content: "<p style='font-size:16px; line-height:1.7;'>Dear {{first_name}},</p><p style='font-size:15px; line-height:1.7; color:#475569;'>We are thrilled to unveil our flagship autumn journey exploring the dialogue between visionary modernism and centuries of traditional Japanese carpentry. Accompanied by practicing architects and architectural historians, our intimate group of 14 travelers gains rare private access to private residences, Pritzker-winning studios, and closed museum galleries.</p>",
        alignment: "left",
        color: "#334155",
        fontSize: 15,
        lineHeight: 1.7,
        padding: "8px 28px 16px 28px"
      },
      {
        id: "lux_quote",
        type: "text",
        content: "<div style='border-left: 3px solid #0F172A; padding-left: 16px; margin: 8px 0;'><p style='font-style: italic; font-size: 15px; color: #1E293B; margin: 0 0 6px 0;'>\"Architecture is not simply about building walls. It is about crafting experiences and illuminating memories through space.\"</p><span style='font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #64748B; font-weight: 700; font-family: Helvetica, Arial, sans-serif;'>— Tadao Ando, Pritzker Prize Laureate</span></div>",
        alignment: "left",
        padding: "10px 28px 16px 28px"
      },
      {
        id: "lux_divider_1",
        type: "divider",
        style: "solid",
        color: "#E2E8F0",
        thickness: 1,
        width: 90,
        padding: "12px 24px"
      },
      {
        id: "lux_columns_features",
        type: "columns_2",
        padding: "16px 24px",
        ratio: "50-50",
        columnBackgroundColor: "#F8FAFC",
        col1: [
          {
            id: "col1_lux_img",
            type: "image",
            imageUrl: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&auto=format&fit=crop&q=80",
            alt: "Tokyo Metropolitan Architecture",
            width: 100,
            borderRadius: 8,
            padding: "0 0 10px 0"
          },
          {
            id: "col1_lux_title",
            type: "heading",
            text: "Tokyo Metropolises",
            level: "h3",
            alignment: "left",
            fontSize: 18,
            color: "#0F172A",
            padding: "0 0 6px 0"
          },
          {
            id: "col1_lux_desc",
            type: "text",
            content: "<p style='margin:0; font-size:13px; color:#64748B; line-height:1.5;'>Discover Kengo Kuma's Olympic Stadium, SANAA's translucent civic landmarks, and hidden residential marvels in Aoyama.</p>",
            alignment: "left",
            fontSize: 13,
            padding: "0 0 4px 0"
          }
        ],
        col2: [
          {
            id: "col2_lux_img",
            type: "image",
            imageUrl: "https://images.unsplash.com/photo-1493780474015-ba834fd0ce2f?w=600&auto=format&fit=crop&q=80",
            alt: "Naoshima Art Island",
            width: 100,
            borderRadius: 8,
            padding: "0 0 10px 0"
          },
          {
            id: "col2_lux_title",
            type: "heading",
            text: "Naoshima Art Island",
            level: "h3",
            alignment: "left",
            fontSize: 18,
            color: "#0F172A",
            padding: "0 0 6px 0"
          },
          {
            id: "col2_lux_desc",
            type: "text",
            content: "<p style='margin:0; font-size:13px; color:#64748B; line-height:1.5;'>Sleep inside Benesse House Museum and enjoy private twilight access to the underground galleries of Chichu Art Museum.</p>",
            alignment: "left",
            fontSize: 13,
            padding: "0 0 4px 0"
          }
        ]
      },
      {
        id: "lux_btn_cta",
        type: "button",
        text: "Download Full Itinerary & Register →",
        url: "https://artchitectourstravel.com",
        backgroundColor: "#0F172A",
        textColor: "#FFFFFF",
        borderRadius: 8,
        alignment: "center",
        fullWidth: false,
        padding: "20px 24px"
      },
      {
        id: "lux_social",
        type: "social",
        iconStyle: "black",
        iconSize: 24,
        alignment: "center",
        padding: "20px 24px 12px 24px",
        platforms: [
          { name: "instagram", url: "https://instagram.com/artchitectours", enabled: true },
          { name: "linkedin", url: "https://linkedin.com/company/artchitectours", enabled: true },
          { name: "website", url: "https://artchitectourstravel.com", enabled: true }
        ]
      },
      {
        id: "lux_footer",
        type: "footer",
        companyName: "Artchitectours Travel Services",
        address: "Barcelona · Paris · New York · Tokyo",
        copyrightYear: new Date().getFullYear(),
        unsubscribeText: "Unsubscribe from architectural updates",
        unsubscribeUrl: "{{unsubscribe}}",
        alignment: "center",
        fontColor: "#94A3B8",
        padding: "16px 24px 32px 24px"
      }
    ]
  },
  {
    id: "scandinavian_modernism",
    name: "Nordic Minimalist & Architecture",
    category: "Editorial",
    description: "Sleek Nordic aesthetic with generous white space, clean Helvetica typography, and architectural spotlights.",
    thumbnail: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=700&auto=format&fit=crop&q=80",
    subject: "Nordic Perspectives: Copenhagen, Helsinki & The Timber Revolution",
    previewText: "Exploring Scandinavian human-centric civic architecture with Artchitectours.",
    globalStyles: {
      ...DEFAULT_GLOBAL_STYLES,
      backgroundColor: "#F8FAFC",
      contentBackgroundColor: "#FFFFFF",
      fontFamily: "Helvetica, Arial, sans-serif",
      primaryColor: "#2563EB",
      headingColor: "#0F172A",
      textColor: "#334155"
    },
    blocks: [
      {
        id: "nordic_header",
        type: "header",
        logoUrl: "https://res.cloudinary.com/dxr2sv2qp/image/upload/v1785489674/artchitectours/email-logo-blue.png",
        logoHeight: 38,
        alignment: "center",
        backgroundColor: "#FFFFFF",
        padding: "24px 20px 16px 20px"
      },
      {
        id: "nordic_badge",
        type: "text",
        content: "<div style='text-align:center;'><span style='background-color:#EFF6FF; color:#2563EB; padding:4px 12px; border-radius:9999px; font-weight:700; font-size:11px; letter-spacing:1px; text-transform:uppercase;'>Volume 12 · Sustainable Cities</span></div>",
        alignment: "center",
        padding: "4px 20px 8px 20px"
      },
      {
        id: "nordic_h1",
        type: "heading",
        text: "Human-Centric Design in the Nordic Capitals",
        level: "h1",
        alignment: "center",
        fontSize: 26,
        color: "#0F172A",
        padding: "8px 24px 14px 24px"
      },
      {
        id: "nordic_hero",
        type: "image",
        imageUrl: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&auto=format&fit=crop&q=80",
        alt: "Copenhagen Architectural Waterfront",
        width: 100,
        alignment: "center",
        borderRadius: 10,
        padding: "0 24px 16px 24px"
      },
      {
        id: "nordic_text1",
        type: "text",
        content: "<p>Hello {{first_name}},</p><p>From Copenhagen's bicycle-first urban planning to Helsinki's world-renowned Oodi Central Library, Scandinavia continues to set global benchmarks for public architecture that fosters well-being and environmental stewardship.</p><p>Our 2026 Nordic expedition visits cutting-edge projects by BIG, 3XN, Henning Larsen, and Alvar Aalto's timeless studio.</p>",
        alignment: "left",
        fontSize: 15,
        lineHeight: 1.65,
        color: "#334155",
        padding: "8px 24px 16px 24px"
      },
      {
        id: "nordic_cta",
        type: "button",
        text: "Explore the Nordic Itinerary →",
        url: "https://artchitectourstravel.com",
        backgroundColor: "#2563EB",
        textColor: "#FFFFFF",
        borderRadius: 8,
        alignment: "center",
        padding: "14px 24px 24px 24px"
      },
      {
        id: "nordic_social",
        type: "social",
        iconStyle: "color",
        iconSize: 24,
        alignment: "center",
        padding: "16px 20px",
        platforms: [
          { name: "instagram", url: "https://instagram.com/artchitectours", enabled: true },
          { name: "linkedin", url: "https://linkedin.com/company/artchitectours", enabled: true },
          { name: "website", url: "https://artchitectourstravel.com", enabled: true }
        ]
      },
      {
        id: "nordic_footer",
        type: "footer",
        companyName: "Artchitectours Travel Services",
        address: "Design & Architectural Travel",
        copyrightYear: new Date().getFullYear(),
        unsubscribeText: "Unsubscribe",
        unsubscribeUrl: "{{unsubscribe}}",
        alignment: "center",
        padding: "12px 20px 32px 20px"
      }
    ]
  },
  {
    id: "architecture_showcase",
    name: "Classic Tour Showcase",
    category: "Tours & Travel",
    description: "Balanced multi-column layout with hero image, itinerary feature cards, and direct booking CTA.",
    thumbnail: "https://images.unsplash.com/photo-1541971875076-8f970d573be6?w=700&auto=format&fit=crop&q=80",
    subject: "Discover the Architectural Wonders of Japan – Special Group Tour",
    previewText: "Join our expert architect-guided journey this autumn. Limited spaces available.",
    globalStyles: { ...DEFAULT_GLOBAL_STYLES },
    blocks: [
      {
        id: "block_header_1",
        type: "header",
        logoUrl: "https://res.cloudinary.com/dxr2sv2qp/image/upload/v1785489674/artchitectours/email-logo-blue.png",
        logoHeight: 42,
        alignment: "center",
        backgroundColor: "#FFFFFF",
        padding: "24px 20px 16px 20px"
      },
      {
        id: "block_hero_img",
        type: "image",
        imageUrl: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&auto=format&fit=crop&q=80",
        alt: "Tokyo Architecture and Culture",
        width: 100,
        alignment: "center",
        borderRadius: 8,
        linkUrl: "https://artchitectourstravel.com",
        padding: "8px 20px 16px 20px"
      },
      {
        id: "block_heading_1",
        type: "heading",
        text: "Contemporary & Historic Architecture of Japan",
        level: "h1",
        alignment: "center",
        color: "#111827",
        fontSize: 26,
        padding: "12px 20px 8px 20px"
      },
      {
        id: "block_text_intro",
        type: "text",
        content: "<p>Dear {{first_name}},</p><p>We are delighted to announce our flagship architectural voyage across <strong>Tokyo, Kyoto, and Naoshima</strong>. Guided by renowned architects and historians, this curated expedition immerses you in the breathtaking dialogues between contemporary masters like Tadao Ando and Kengo Kuma alongside centuries of sublime woodcraft.</p>",
        alignment: "left",
        color: "#4B5563",
        fontSize: 15,
        lineHeight: 1.6,
        padding: "8px 24px 16px 24px"
      },
      {
        id: "block_divider_1",
        type: "divider",
        style: "solid",
        color: "#E5E7EB",
        thickness: 1,
        width: 90,
        padding: "12px 20px"
      },
      {
        id: "block_columns_highlights",
        type: "columns_2",
        padding: "16px 20px",
        ratio: "50-50",
        columnBackgroundColor: "#F8FAFC",
        col1: [
          {
            id: "col1_img",
            type: "image",
            imageUrl: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&auto=format&fit=crop&q=80",
            alt: "Tokyo Urban Design",
            width: 100,
            borderRadius: 6,
            padding: "0 0 10px 0"
          },
          {
            id: "col1_title",
            type: "heading",
            text: "Tokyo Metropolises",
            level: "h3",
            alignment: "left",
            fontSize: 18,
            color: "#1F2937",
            padding: "0 0 6px 0"
          },
          {
            id: "col1_text",
            type: "text",
            content: "Private visits to private residential projects, Pritzker-winning institutional marvels, and urban renewal masterplans.",
            alignment: "left",
            fontSize: 13,
            color: "#6B7280",
            padding: "0 0 8px 0"
          }
        ],
        col2: [
          {
            id: "col2_img",
            type: "image",
            imageUrl: "https://images.unsplash.com/photo-1493780474015-ba834fd0ce2f?w=600&auto=format&fit=crop&q=80",
            alt: "Naoshima Art Island",
            width: 100,
            borderRadius: 6,
            padding: "0 0 10px 0"
          },
          {
            id: "col2_title",
            type: "heading",
            text: "Naoshima Art Island",
            level: "h3",
            alignment: "left",
            fontSize: 18,
            color: "#1F2937",
            padding: "0 0 6px 0"
          },
          {
            id: "col2_text",
            type: "text",
            content: "Exclusive access to the Chichu Art Museum, Benesse House, and site-specific installations harmonized with the Seto Inland Sea.",
            alignment: "left",
            fontSize: 13,
            color: "#6B7280",
            padding: "0 0 8px 0"
          }
        ]
      },
      {
        id: "block_btn_cta",
        type: "button",
        text: "View Full Itinerary & Register →",
        url: "https://artchitectourstravel.com",
        backgroundColor: "#2563EB",
        textColor: "#FFFFFF",
        borderRadius: 8,
        alignment: "center",
        fullWidth: false,
        padding: "20px 20px"
      },
      {
        id: "block_social_1",
        type: "social",
        iconStyle: "color",
        iconSize: 26,
        alignment: "center",
        padding: "24px 20px 12px 20px",
        platforms: [
          { name: "instagram", url: "https://instagram.com/artchitectours", enabled: true },
          { name: "facebook", url: "https://facebook.com/artchitectours", enabled: true },
          { name: "linkedin", url: "https://linkedin.com/company/artchitectours", enabled: true },
          { name: "website", url: "https://artchitectourstravel.com", enabled: true }
        ]
      },
      {
        id: "block_footer_1",
        type: "footer",
        companyName: "Artchitectours Travel Services",
        address: "Barcelona · Paris · New York · London",
        copyrightYear: new Date().getFullYear(),
        unsubscribeText: "Unsubscribe from this newsletter",
        unsubscribeUrl: "{{unsubscribe}}",
        alignment: "center",
        fontColor: "#9CA3AF",
        padding: "16px 20px 32px 20px"
      }
    ]
  },
  {
    id: "monthly_digest",
    name: "Architecture Monthly Digest",
    category: "Editorial",
    description: "Curated architectural news, featured building analysis, and recent blog dispatches.",
    thumbnail: "https://images.unsplash.com/photo-1577495508048-b635879837f1?w=700&auto=format&fit=crop&q=80",
    subject: "The Architectural Review: Innovation in Timber & Urban Density",
    previewText: "Your monthly curation of cutting-edge architecture and global design insights.",
    globalStyles: { ...DEFAULT_GLOBAL_STYLES, backgroundColor: "#EBF0F5" },
    blocks: [
      {
        id: "digest_header",
        type: "header",
        logoUrl: "https://res.cloudinary.com/dxr2sv2qp/image/upload/v1785489674/artchitectours/email-logo-blue.png",
        logoHeight: 40,
        alignment: "center",
        backgroundColor: "#FFFFFF",
        padding: "20px"
      },
      {
        id: "digest_meta",
        type: "text",
        content: "<p style='margin:0; text-align:center; font-size:11px; letter-spacing:2px; text-transform:uppercase; color:#2563EB; font-weight:700;'>Monthly Dispatch · Issue No. 48</p>",
        alignment: "center",
        padding: "10px 20px 0 20px"
      },
      {
        id: "digest_heading",
        type: "heading",
        text: "The Architecture of Tomorrow",
        level: "h1",
        alignment: "center",
        fontSize: 28,
        color: "#111827",
        padding: "8px 20px 14px 20px"
      },
      {
        id: "digest_main_img",
        type: "image",
        imageUrl: "https://images.unsplash.com/photo-1577495508048-b635879837f1?w=1200&auto=format&fit=crop&q=80",
        alt: "Modern Sustainable Architecture",
        width: 100,
        alignment: "center",
        borderRadius: 8,
        padding: "0 20px 16px 20px"
      },
      {
        id: "digest_body",
        type: "text",
        content: "<p>Hello {{first_name}},</p><p>As cities navigate the dual imperatives of decarbonization and population density, mass-timber construction has evolved from an experimental curiosity to a foundational building method across Scandinavia and Central Europe.</p><p>This month, our curatorial team breaks down 5 remarkable structures reshaping civic identity.</p>",
        alignment: "left",
        fontSize: 15,
        color: "#4B5563",
        lineHeight: 1.6,
        padding: "8px 24px 16px 24px"
      },
      {
        id: "digest_btn",
        type: "button",
        text: "Read the Full Feature Article",
        url: "https://artchitectourstravel.com/blog",
        backgroundColor: "#0F172A",
        textColor: "#FFFFFF",
        borderRadius: 6,
        alignment: "center",
        padding: "12px 20px 24px 20px"
      },
      {
        id: "digest_social",
        type: "social",
        iconStyle: "black",
        iconSize: 24,
        alignment: "center",
        padding: "20px",
        platforms: [
          { name: "instagram", url: "https://instagram.com/artchitectours", enabled: true },
          { name: "linkedin", url: "https://linkedin.com/company/artchitectours", enabled: true },
          { name: "website", url: "https://artchitectourstravel.com", enabled: true }
        ]
      },
      {
        id: "digest_footer",
        type: "footer",
        companyName: "Artchitectours Travel Services",
        address: "Travel for Architecture Enthusiasts & Professionals",
        copyrightYear: new Date().getFullYear(),
        unsubscribeText: "Manage email preferences or unsubscribe",
        unsubscribeUrl: "{{unsubscribe}}",
        alignment: "center",
        padding: "16px 20px 32px 20px"
      }
    ]
  },
  {
    id: "special_offer",
    name: "Special Promotion / Early Bird",
    category: "Promotional",
    description: "High-conversion promotional template with discount badge, urgency banner, and clear call-to-action.",
    thumbnail: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=700&auto=format&fit=crop&q=80",
    subject: "Exclusive Offer: Save 15% on Spring 2026 Architectural Expeditions",
    previewText: "Book early for our European Masterclasses and secure preferred rates.",
    globalStyles: { ...DEFAULT_GLOBAL_STYLES, primaryColor: "#DC2626" },
    blocks: [
      {
        id: "promo_header",
        type: "header",
        logoUrl: "https://res.cloudinary.com/dxr2sv2qp/image/upload/v1785489674/artchitectours/email-logo-blue.png",
        logoHeight: 42,
        alignment: "center",
        backgroundColor: "#FFFFFF",
        padding: "20px"
      },
      {
        id: "promo_badge",
        type: "text",
        content: "<div style='text-align:center;'><span style='background-color:#FEE2E2; color:#DC2626; padding:6px 14px; border-radius:9999px; font-weight:700; font-size:12px; letter-spacing:1px; text-transform:uppercase;'>Limited Time Invitation</span></div>",
        alignment: "center",
        padding: "12px 20px 0 20px"
      },
      {
        id: "promo_heading",
        type: "heading",
        text: "Special Early Bird Savings",
        level: "h1",
        alignment: "center",
        fontSize: 30,
        color: "#111827",
        padding: "8px 20px 8px 20px"
      },
      {
        id: "promo_banner_img",
        type: "image",
        imageUrl: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&auto=format&fit=crop&q=80",
        alt: "Paris Architecture",
        width: 100,
        borderRadius: 8,
        padding: "0 20px 16px 20px"
      },
      {
        id: "promo_text",
        type: "text",
        content: "<p>Hi {{first_name}},</p><p>Reserve your spot on any of our upcoming architectural tours to <strong>Paris, Rotterdam, or Barcelona</strong> before the end of the month and receive an exclusive <strong>15% Early Bird discount</strong> with code: <code style='background:#F3F4F6; padding:3px 8px; border-radius:4px; font-weight:bold; color:#DC2626;'>ARCH2026</code>.</p>",
        alignment: "center",
        fontSize: 15,
        color: "#4B5563",
        lineHeight: 1.6,
        padding: "8px 24px 16px 24px"
      },
      {
        id: "promo_btn",
        type: "button",
        text: "Claim Your 15% Discount Now",
        url: "https://artchitectourstravel.com/tours",
        backgroundColor: "#DC2626",
        textColor: "#FFFFFF",
        borderRadius: 8,
        alignment: "center",
        padding: "12px 20px 24px 20px"
      },
      {
        id: "promo_divider",
        type: "divider",
        style: "dashed",
        color: "#E5E7EB",
        thickness: 1,
        width: 90,
        padding: "10px 20px"
      },
      {
        id: "promo_social",
        type: "social",
        iconStyle: "color",
        iconSize: 24,
        alignment: "center",
        padding: "16px 20px",
        platforms: [
          { name: "instagram", url: "https://instagram.com/artchitectours", enabled: true },
          { name: "facebook", url: "https://facebook.com/artchitectours", enabled: true },
          { name: "website", url: "https://artchitectourstravel.com", enabled: true }
        ]
      },
      {
        id: "promo_footer",
        type: "footer",
        companyName: "Artchitectours Travel Services",
        address: "Offer valid for registered subscribers. Terms apply.",
        copyrightYear: new Date().getFullYear(),
        unsubscribeText: "Unsubscribe from promotions",
        unsubscribeUrl: "{{unsubscribe}}",
        alignment: "center",
        padding: "12px 20px 32px 20px"
      }
    ]
  },
  {
    id: "welcome_newsletter",
    name: "Subscriber Welcome Note",
    category: "Welcome",
    description: "Friendly introduction letter welcoming new newsletter subscribers with core links and brand intro.",
    thumbnail: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=700&auto=format&fit=crop&q=80",
    subject: "Welcome to the Artchitectours Travel Community!",
    previewText: "A warm welcome from our team of architects and travel specialists.",
    globalStyles: { ...DEFAULT_GLOBAL_STYLES },
    blocks: [
      {
        id: "welcome_header",
        type: "header",
        logoUrl: "https://res.cloudinary.com/dxr2sv2qp/image/upload/v1785489674/artchitectours/email-logo-blue.png",
        logoHeight: 42,
        alignment: "center",
        backgroundColor: "#FFFFFF",
        padding: "24px 20px 16px 20px"
      },
      {
        id: "welcome_heading",
        type: "heading",
        text: "Welcome to Artchitectours!",
        level: "h1",
        alignment: "center",
        fontSize: 26,
        color: "#111827",
        padding: "8px 20px"
      },
      {
        id: "welcome_body",
        type: "text",
        content: "<p>Hello {{first_name}},</p><p>Thank you for subscribing to our newsletter! As architects and passionate travel organizers, our mission is to reveal the built environment through the eyes of its creators.</p><p>Every month, you'll receive handpicked itineraries, insightful articles on iconic buildings, and priority announcements for our small-group architectural expeditions.</p>",
        alignment: "left",
        fontSize: 15,
        color: "#4B5563",
        lineHeight: 1.6,
        padding: "8px 24px 16px 24px"
      },
      {
        id: "welcome_btn",
        type: "button",
        text: "Explore Our Architecture Catalog",
        url: "https://artchitectourstravel.com",
        backgroundColor: "#2563EB",
        textColor: "#FFFFFF",
        borderRadius: 8,
        alignment: "center",
        padding: "16px 20px 24px 20px"
      },
      {
        id: "welcome_social",
        type: "social",
        iconStyle: "color",
        iconSize: 26,
        alignment: "center",
        padding: "16px 20px",
        platforms: [
          { name: "instagram", url: "https://instagram.com/artchitectours", enabled: true },
          { name: "linkedin", url: "https://linkedin.com/company/artchitectours", enabled: true },
          { name: "facebook", url: "https://facebook.com/artchitectours", enabled: true },
          { name: "website", url: "https://artchitectourstravel.com", enabled: true }
        ]
      },
      {
        id: "welcome_footer",
        type: "footer",
        companyName: "Artchitectours Travel Services",
        address: "Curated architectural travel worldwide",
        copyrightYear: new Date().getFullYear(),
        unsubscribeText: "Unsubscribe from this newsletter",
        unsubscribeUrl: "{{unsubscribe}}",
        alignment: "center",
        padding: "12px 20px 32px 20px"
      }
    ]
  },
  {
    id: "blank_canvas",
    name: "Blank Canvas",
    category: "Custom",
    description: "A minimal starting structure with standard header and footer, ready for your custom blocks.",
    thumbnail: "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=700&auto=format&fit=crop&q=80",
    subject: "Newsletter from Artchitectours",
    previewText: "Your update from Artchitectours Travel",
    globalStyles: { ...DEFAULT_GLOBAL_STYLES },
    blocks: [
      {
        id: "blank_header",
        type: "header",
        logoUrl: "https://res.cloudinary.com/dxr2sv2qp/image/upload/v1785489674/artchitectours/email-logo-blue.png",
        logoHeight: 40,
        alignment: "center",
        backgroundColor: "#FFFFFF",
        padding: "24px 20px 16px 20px"
      },
      {
        id: "blank_heading",
        type: "heading",
        text: "Your Newsletter Title Here",
        level: "h1",
        alignment: "center",
        fontSize: 26,
        color: "#111827",
        padding: "12px 20px"
      },
      {
        id: "blank_text",
        type: "text",
        content: "<p>Hi {{first_name}},</p><p>Start designing your newsletter by adding blocks from the left sidebar or editing this block.</p>",
        alignment: "left",
        fontSize: 15,
        color: "#4B5563",
        lineHeight: 1.6,
        padding: "8px 24px 16px 24px"
      },
      {
        id: "blank_btn",
        type: "button",
        text: "Call To Action Button",
        url: "https://artchitectourstravel.com",
        backgroundColor: "#2563EB",
        textColor: "#FFFFFF",
        borderRadius: 8,
        alignment: "center",
        padding: "16px 20px 24px 20px"
      },
      {
        id: "blank_social",
        type: "social",
        iconStyle: "color",
        iconSize: 26,
        alignment: "center",
        padding: "16px 20px",
        platforms: [
          { name: "instagram", url: "https://instagram.com/artchitectours", enabled: true },
          { name: "facebook", url: "https://facebook.com/artchitectours", enabled: true },
          { name: "linkedin", url: "https://linkedin.com/company/artchitectours", enabled: true },
          { name: "website", url: "https://artchitectourstravel.com", enabled: true }
        ]
      },
      {
        id: "blank_footer",
        type: "footer",
        companyName: "Artchitectours Travel Services",
        address: "Curated architectural journeys",
        copyrightYear: new Date().getFullYear(),
        unsubscribeText: "Unsubscribe from this newsletter",
        unsubscribeUrl: "{{unsubscribe}}",
        alignment: "center",
        padding: "12px 20px 32px 20px"
      }
    ]
  }
]
