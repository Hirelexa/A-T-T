// src/utils/itineraryPdfGenerator.js
// High-fidelity dynamic PDF Brochure Generator for Artchitectours Itineraries
// Matches the reference brochure design with exact multi-page layout, company logo on every page,
// correct page numbering ("Page X of Y"), day hero banners, item cards, add-ons, QR code, and About Us.

import { ARCHITECTURAL_IMAGE_PALETTE, resolveDestinationPhoto } from "../components/ItineraryEditor"
import { formatDate, formatDateRange, isoDateOnly, addDaysISO } from "./dates"
import {
  getTransportMode,
  formatItemDateTime,
  formattedTextToHtml,
  normalizeExternalUrl,
  getAttachmentSizeLabel,
  resolveUploadUrl,
} from "../features/itineraries/itineraryUtils"
import { itineraryIconSvg } from "../features/itineraries/itineraryIcons"
import { Check, MapPin, Printer, Star, X } from "lucide-react"
import { collectMapPoints, resolveMapSectionsPoints, buildStaticMapHtml, buildStopsListHtml } from "../features/itineraries/pdfMap"

/**
 * Returns the exact inline SVG string for the Artchitectours logo.
 */
export function getLogoSvg(inverted = true, height = 26) {
  const fg = inverted ? "#ffffff" : "#111827"
  const uid = "artch_pdf_logo"
  return `<svg viewBox="1.25 106.25 596 190.5" height="${height}" style="display: block;" fill="${fg}" aria-label="Artchitectours">
    <defs>
      <path id="${uid}-font_2_68" d="M.24121094 .35058595 .05126953 .37109376C.05843099 .40419517 .06876627 .43023683 .08227539 .44921876 .09578451 .46821086 .115234378 .48468019 .140625 .4986267 .15885417 .5086873 .18391927 .5164744 .21582031 .5219879 .24772136 .5275116 .28222657 .53027346 .31933595 .53027346 .37890626 .53027346 .4267578 .5269368 .46289063 .5202637 .49902345 .5135905 .5291341 .49967448 .55322268 .47851563 .5701497 .4638672 .5834961 .44311524 .5932617 .41625978 .60302737 .3894043 .60791018 .36376954 .60791018 .33935548V.11035156C.60791018 .0859375 .60945639 .06681315 .6125488 .052978517 .6156413 .03914388 .6223958 .021484375 .6328125 0H.44628907C.4388021 .0133463549 .43391929 .02351888 .43164063 .030517579 .42936198 .037516279 .42708335 .048502607 .4248047 .06347656 .39876304 .038411458 .37288413 .020507813 .34716798 .009765625 .31201173-.0045572917 .27115885-.01171875 .22460938-.01171875 .16276042-.01171875 .11580404 .0026245118 .083740238 .031311037 .051676435 .05999756 .03564453 .09536234 .03564453 .1374054 .03564453 .17685445 .04720052 .20928955 .0703125 .2347107 .09342448 .26013185 .1360677 .27903749 .19824219 .2914276 .27278648 .3064219 .3211263 .3169352 .34326173 .32296754 .36539714 .32899986 .38883464 .3369039 .41357423 .3466797 .41357423 .37091065 .40852867 .38787333 .3984375 .39756776 .38834635 .40726219 .37060548 .41210938 .34521485 .41210938 .31266276 .41210938 .2882487 .40690104 .27197267 .39648438 .25927735 .38834635 .24902344 .37304688 .24121094 .35058595M.41357423 .24609375C.38623048 .23632813 .3577474 .22770183 .328125 .22021485 .2877604 .20947266 .26220704 .19889324 .25146485 .18847656 .24039714 .17773438 .23486328 .16552735 .23486328 .15185547 .23486328 .13623047 .24031575 .12345377 .2512207 .11352539 .26212565 .10359701 .27815757 .09863281 .2993164 .09863281 .3214518 .09863281 .34204103 .104003909 .36108399 .114746097 .38012696 .12548828 .39363609 .1385905 .40161134 .15405274 .40958659 .16951497 .41357423 .18961589 .41357423 .21435547V.24609375Z" />
      <path id="${uid}-font_2_85" d="M.06201172 .5185547H.24804688V.43359376C.26595054 .4703776 .28442384 .49568687 .3034668 .5095215 .32250978 .52335616 .34602867 .53027346 .37402345 .53027346 .4033203 .53027346 .43538413 .5211589 .47021485 .5029297L.4086914 .36132813C.3852539 .37109376 .36669923 .37597657 .35302735 .37597657 .3269857 .37597657 .30680339 .36523438 .29248048 .34375 .27197267 .31347657 .26171876 .25683595 .26171876 .17382813V0H.06201172V.5185547Z" />
      <path id="${uid}-font_2_87" d="M.2998047 .7158203V.5185547H.4091797V.37304688H.2998047V.18933106C.2998047 .16723633 .30192057 .15261841 .30615235 .1454773 .31266276 .13442993 .324056 .12890625 .34033204 .12890625 .35498048 .12890625 .37548829 .13312786 .40185548 .14157105L.4165039 .0043945314C.36735026-.0063476564 .3214518-.01171875 .2788086-.01171875 .22932942-.01171875 .1928711-.005381266 .1694336 .007293701 .1459961 .019978842 .12866211 .03924052 .11743164 .065078739 .10620117 .090927127 .10058594 .13278707 .10058594 .19065857V.37304688H.02734375V.5185547H.10058594V.61376956L.2998047 .7158203Z" />
      <path id="${uid}-font_2_70" d="M.44677735 .203125 .6357422 .18164063C.6253255 .14225261 .60823568 .1081543 .58447268 .0793457 .56070968 .05053711 .5303548 .028157553 .4934082 .012207031 .45646159-.0037434896 .40950523-.01171875 .35253907-.01171875 .29752604-.01171875 .25170899-.0065968835 .21508789 .0036468507 .1784668 .013890584 .14697266 .030476889 .12060547 .05340576 .09423828 .07633463 .07356771 .103246059 .05859375 .13414002 .043619794 .16504415 .036132814 .20602417 .036132814 .25708009 .036132814 .31041465 .045247396 .35480754 .06347656 .3902588 .076822917 .41628013 .095052089 .43961589 .11816406 .4602661 .14127605 .48091636 .16503906 .49628196 .18945313 .5063629 .22819011 .5223033 .27783204 .53027346 .3383789 .53027346 .4230143 .53027346 .48754884 .515096 .5319824 .4847412 .576416 .45438639 .60758468 .4099935 .6254883 .3515625L.43847657 .32714845C.4326172 .3491211 .4219564 .36568199 .40649415 .37683106 .3910319 .38798014 .37027995 .3935547 .34423829 .3935547 .3113607 .3935547 .28474937 .38186137 .2644043 .35847474 .24405925 .3350881 .23388672 .29968263 .23388672 .2522583 .23388672 .20999146 .24397786 .17788697 .26416017 .15594483 .28434245 .13401287 .3100586 .123046878 .3413086 .123046878 .36735026 .123046878 .38924156 .12959798 .40698243 .1427002 .4247233 .15581258 .43798829 .17595418 .44677735 .203125Z" />
      <path id="${uid}-font_2_75" d="M.060058595 .7158203H.25878907V.45176698C.28580729 .479894 .31266276 .5000102 .33935548 .5121155 .3660482 .52422079 .3976237 .53027346 .43408204 .53027346 .4881185 .53027346 .53068038 .51383468 .5617676 .48095704 .5928548 .44807945 .60839846 .3976237 .60839846 .32958985V0H.4086914V.28479005C.4086914 .31729127 .40266929 .34028626 .390625 .35377503 .37858073 .36727397 .36165367 .37402345 .33984376 .37402345 .31575523 .37402345 .29622398 .36491905 .28125 .3467102 .26627604 .32851158 .25878907 .2958425 .25878907 .248703V0H.060058595V.7158203Z" />
      <path id="${uid}-font_2_76" d="M.06738281 .7158203H.26611329V.5810547H.06738281V.7158203M.06738281 .5185547H.26611329V0H.06738281V.5185547Z" />
      <path id="${uid}-font_2_72" d="M.6357422 .20996094H.23730469C.24088542 .17821248 .24951172 .15456136 .2631836 .13900757 .2823893 .11664835 .30745445 .10546875 .3383789 .10546875 .35791017 .10546875 .37646485 .1103007 .39404298 .1199646 .40478517 .12608846 .41634117 .13688152 .42871095 .15234375L.6245117 .13476563C.5945638 .08250936 .55843099 .045028688 .5161133 .022323609 .47379557-.0003712972 .41308595-.01171875 .33398438-.01171875 .26529948-.01171875 .21126302-.0020345052 .171875 .017333985 .13248699 .036702474 .099853519 .067464198 .07397461 .10961914 .048095704 .1517741 .03515625 .20133464 .03515625 .25830079 .03515625 .33935548 .061116537 .4049479 .11303711 .45507813 .16495769 .5052083 .23665364 .53027346 .328125 .53027346 .40234376 .53027346 .4609375 .51904299 .50390627 .49658204 .546875 .4741211 .57958987 .441569 .6020508 .39892579 .6245117 .35628257 .6357422 .30078126 .6357422 .23242188V.20996094M.43359376 .30566407C.4296875 .34372965 .4193522 .37098695 .4025879 .3874359 .38582359 .4038849 .36376954 .41210938 .33642579 .41210938 .30485026 .41210938 .2796224 .39968873 .2607422 .3748474 .24869792 .35936485 .24104817 .3363037 .23779297 .30566407H.43359376Z" />
      <path id="${uid}-font_2_82" d="M.03564453 .2578125C.03564453 .33691407 .06233724 .4020996 .115722659 .45336915 .16910808 .5046387 .24121094 .53027346 .33203126 .53027346 .4358724 .53027346 .51432296 .5001628 .5673828 .4399414 .61002609 .3914388 .63134768 .33170573 .63134768 .2607422 .63134768 .18098958 .6048991 .11564127 .55200198 .064697269 .49910484 .013753255 .425944-.01171875 .33251954-.01171875 .2491862-.01171875 .18180339 .0094401049 .1303711 .051757814 .067220058 .104166667 .03564453 .17285156 .03564453 .2578125M.23486328 .25854493C.23486328 .21240235 .244222 .17828369 .26293946 .15618897 .2816569 .13409424 .30517579 .123046878 .3334961 .123046878 .36214195 .123046878 .3856608 .13393148 .40405274 .15570069 .42244468 .1774699 .43164063 .21240235 .43164063 .26049806 .43164063 .30533854 .42236329 .33872477 .4038086 .36065675 .3852539 .3825887 .3623047 .3935547 .33496095 .3935547 .3059896 .3935547 .2820638 .38242594 .2631836 .36016847 .24430339 .33791099 .23486328 .30403648 .23486328 .25854493Z" />
      <path id="${uid}-font_2_88" d="M.6064453 0H.42089845V.083984378C.39322917 .049479169 .36531578 .024902344 .3371582 .010253906 .30900065-.0043945314 .27441407-.01171875 .23339844-.01171875 .17871094-.01171875 .13582357 .004638672 .10473633 .037353517 .073649089 .07006836 .05810547 .12044271 .05810547 .18847656V.5185547H.2578125V.23339844C.2578125 .20084636 .26383464 .17773438 .2758789 .1640625 .2879232 .15039063 .30485026 .14355469 .32666017 .14355469 .3504232 .14355469 .36987306 .15266927 .38500978 .17089844 .40014649 .18912761 .40771485 .22184246 .40771485 .26904298V.5185547H.6064453V0Z" />
      <path id="${uid}-font_2_86" d="M.024902344 .14453125 .22216797 .16308594C.23030599 .13964844 .24169922 .12288412 .25634767 .11279297 .2709961 .10270182 .29052735 .09765625 .3149414 .09765625 .34163413 .09765625 .3623047 .10332743 .37695313 .1146698 .38834635 .12309265 .39404298 .1336263 .39404298 .14627075 .39404298 .16053264 .386556 .17154949 .37158204 .17932129 .36083985 .1848348 .33235679 .19164022 .2861328 .19973755 .21712239 .21173096 .16918946 .22284444 .14233399 .233078 .115478519 .24332173 .09285482 .26063029 .07446289 .28500367 .056070966 .3093872 .046875 .33718363 .046875 .36839295 .046875 .40252177 .056803388 .43193565 .076660159 .45663453 .09651693 .4813436 .12386068 .49979148 .1586914 .51197817 .19352214 .524175 .24023438 .53027346 .29882813 .53027346 .3606771 .53027346 .4063314 .5255534 .43579103 .5161133 .46525065 .50667318 .48982749 .49202476 .5095215 .47216798 .5292155 .4523112 .54557296 .42545573 .55859377 .39160157L.3701172 .37304688C.36523438 .38949586 .35709635 .40159098 .34570313 .40933229 .33007813 .41964723 .3111979 .4248047 .2890625 .4248047 .26660157 .4248047 .25024415 .4208323 .23999024 .41288758 .22973633 .404953 .22460938 .39531455 .22460938 .38397218 .22460938 .37132774 .2311198 .36176554 .24414063 .35528565 .25716148 .34880577 .28548179 .3429718 .32910157 .3377838 .39518229 .33033753 .44433595 .3199514 .4765625 .30662538 .50878909 .29329936 .53344729 .2742869 .5505371 .24958802 .56762698 .22488912 .5761719 .19774883 .5761719 .16816712 .5761719 .13827007 .5671387 .109181728 .54907229 .0809021 .53100588 .05263265 .50252279 .030125937 .46362306 .013381958 .4247233-.0033518475 .37174479-.01171875 .3046875-.01171875 .20996094-.01171875 .14249675 .0018310547 .10229492 .028930664 .062093099 .056040449 .036295576 .094573978 .024902344 .14453125Z" />
    </defs>
    <path
      transform="matrix(1,0,0,-1,179.1284,266.6406)"
      d="M0 0C0-11.36-9.039-20.567-20.189-20.567H-148.05C-159.2-20.567-168.239-11.36-168.239 0V130.258C-168.239 141.617-159.2 150.827-148.05 150.827H-20.189C-9.039 150.827 0 141.617 0 130.258V0Z"
      fill="none"
      stroke="${fg}"
      strokeWidth="7"
      strokeLinecap="butt"
      strokeMiterlimit="10"
      strokeLinejoin="miter"
    />
    <use href="#${uid}-font_2_68" transform="matrix(155.4644,0,0,-155.4644,19.5684,273.3018)" />
    <g>
      <use href="#${uid}-font_2_68" transform="matrix(51.6477,0,0,-51.6477,185.2651,271.4365)" />
      <use href="#${uid}-font_2_85" transform="matrix(51.6477,0,0,-51.6477,219.71413,271.4365)" />
      <use href="#${uid}-font_2_87" transform="matrix(51.6477,0,0,-51.6477,245.22809,271.4365)" />
      <use href="#${uid}-font_2_70" transform="matrix(51.6477,0,0,-51.6477,268.15968,271.4365)" />
      <use href="#${uid}-font_2_75" transform="matrix(51.6477,0,0,-51.6477,301.73069,271.4365)" />
      <use href="#${uid}-font_2_76" transform="matrix(51.6477,0,0,-51.6477,336.1797,271.4365)" />
      <use href="#${uid}-font_2_87" transform="matrix(51.6477,0,0,-51.6477,353.37837,271.4365)" />
      <use href="#${uid}-font_2_72" transform="matrix(51.6477,0,0,-51.6477,376.30995,271.4365)" />
      <use href="#${uid}-font_2_70" transform="matrix(51.6477,0,0,-51.6477,410.75898,271.4365)" />
      <use href="#${uid}-font_2_87" transform="matrix(51.6477,0,0,-51.6477,445.208,271.4365)" />
      <use href="#${uid}-font_2_82" transform="matrix(51.6477,0,0,-51.6477,468.1396,271.4365)" />
      <use href="#${uid}-font_2_88" transform="matrix(51.6477,0,0,-51.6477,502.58863,271.4365)" />
      <use href="#${uid}-font_2_85" transform="matrix(51.6477,0,0,-51.6477,537.03768,271.4365)" />
      <use href="#${uid}-font_2_86" transform="matrix(51.6477,0,0,-51.6477,561.26046,271.4365)" />
    </g>
  </svg>`
}

/**
 * Returns the company logo enclosed in the official black rectangular badge.
 */
export function getLogoBadgeHtml({ height = 24, padding = "6px 12px" } = {}) {
  return `<div style="background: #111827; padding: ${padding}; border-radius: 4px; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 1px 2px rgba(0,0,0,0.15);">
    ${getLogoSvg(true, height)}
  </div>`
}

/**
 * Brochure dates are DD/MM/YYYY (client request), timezone-safe: date-only
 * values are never parsed as UTC midnight (see utils/dates.js).
 */
function formatBrochureDate(dateStr) {
  if (!dateStr) return ""
  return formatDate(dateStr, String(dateStr))
}

function formatBrochureShortDate(dateStr) {
  if (!dateStr) return ""
  return formatDate(dateStr, String(dateStr))
}

/**
 * Formats a date range "12/09/2026 – 16/09/2026"
 */
function formatBrochureDateRange(startStr, endStr) {
  if (!startStr && !endStr) return ""
  return formatDateRange(startStr, endStr, String(startStr || endStr || ""))
}

/** Description text with the builder's inline formatting and clickable links. */
function formatDescriptionHtml(text) {
  if (!text) return ""
  return formattedTextToHtml(text).replace(/\n/g, "<br/>")
}

/** "Label: 25/12/2026 • 10:00" line for item dates (empty when there is nothing to show). */
function renderWhenLine(label, date, time, hidden, color = "#2563EB") {
  const when = formatItemDateTime(hidden ? "" : date, time)
  if (!when) return ""
  return `<div class="pdf-item-when" style="font-size: 11.5px; font-weight: 600; color: ${color}; margin-top: 4px;">${label ? `${escapeHtml(label)}: ` : ""}${escapeHtml(when)}</div>`
}

/** Short "when" text of an item for the compact brochure. */
function itemWhenText(item) {
  if (!item) return ""
  if (item.type === "transport" || item.type === "flight") {
    const dep = formatItemDateTime(item.depHideDate ? "" : item.depDate, item.depTime)
    const arr = formatItemDateTime(item.arrHideDate ? "" : item.arrDate, item.arrTime)
    return [dep, arr].filter(Boolean).join(" → ")
  }
  if (item.type === "accommodation" || item.type === "lodging" || item.type === "hotel") {
    const inn = formatItemDateTime(item.checkInHideDate ? "" : item.checkInDate, item.checkInTime)
    const out = formatItemDateTime(item.checkOutHideDate ? "" : item.checkOutDate, item.checkOutTime)
    return [inn && `In ${inn}`, out && `Out ${out}`].filter(Boolean).join(" · ")
  }
  const when = formatItemDateTime(item.hideDate ? "" : item.date, item.time)
  return [when, item.duration].filter(Boolean).join(" · ")
}

/**
 * Escape HTML special characters
 */
function escapeHtml(str) {
  if (!str) return ""
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
}

/**
 * Render Header appearing on top of inner pages
 */
function renderPageHeaderHtml(pageNumber, totalPages) {
  return `
    <header class="pdf-inner-header" style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 12px; margin-bottom: 18px; border-bottom: 1px solid #E5E7EB; width: 100%;">
      <div style="display: flex; align-items: center; gap: 8px;">
        ${getLogoBadgeHtml({ height: 22, padding: "5px 11px" })}
      </div>
      <div style="font-size: 11px; font-weight: 600; color: #6B7280; letter-spacing: 0.04em;">
        Page ${pageNumber} of ${totalPages}
      </div>
    </header>
  `
}

/**
 * Render Footer appearing on bottom of inner pages
 */
function renderPageFooterHtml(pageNumber, totalPages) {
  return `
    <footer class="pdf-inner-footer" style="display: flex; align-items: center; justify-content: space-between; padding-top: 10px; margin-top: auto; border-top: 1px solid #E5E7EB; width: 100%;">
      <div style="display: flex; align-items: center; gap: 8px;">
        ${getLogoBadgeHtml({ height: 18, padding: "4px 8px" })}
      </div>
      <div style="font-size: 10px; font-weight: 500; color: #9CA3AF; letter-spacing: 0.04em;">
        Page ${pageNumber} of ${totalPages}
      </div>
    </footer>
  `
}

/**
 * Main Brochure HTML Builder
 */
export function buildItineraryBrochureHtml({
  itinerary = {},
  sections = [],
  version = "full", // "full" or "compact"
  shareUrl = "",
  customerEmail = "",
  currentUser = null,
  connectedTrip = null,
  mapPoints = null // { [mapSectionId]: points } from resolveMapSectionsPoints (geocoded); stored coords only when absent
}) {
  const isCompact = version === "compact"
  const cleanTitle = (itinerary.name && itinerary.name.trim()) || "Custom Architectural Itinerary"
  const destination = itinerary.destination || (sections[0]?.locations?.[0]?.text) || ""
  
  // Find dates
  let dateRangeStr = ""
  if (itinerary.start_date || itinerary.end_date) {
    dateRangeStr = formatBrochureDateRange(itinerary.start_date, itinerary.end_date)
  } else if (itinerary.dates) {
    dateRangeStr = itinerary.dates
  }

  // Cover Image
  const coverSection = sections.find(s => s.type === "title" || s.id === "sec-title") || sections[0]
  const coverImage = coverSection?.image || 
                     resolveDestinationPhoto(cleanTitle) || 
                     resolveDestinationPhoto(destination) || 
                     connectedTrip?.cover_image || 
                     ARCHITECTURAL_IMAGE_PALETTE[0]

  // Filter sections by type
  const daySections = sections.filter(s => s.type === "content" || (s.id && s.id.startsWith("sec-day")))
  const introSection = sections.find(s => s.type === "overview" || (s.type !== "title" && s.id !== "sec-title" && !s.id?.startsWith("sec-day") && s.type !== "whatsIncluded" && s.type !== "pricing" && s.type !== "aboutUs" && s.type !== "map"))
  const mapSections = sections.filter(s => s.type === "map")
  const whatsIncludedSection = sections.find(s => s.type === "whatsIncluded")
  const pricingSection = sections.find(s => s.type === "pricing")
  const aboutUsSection = sections.find(s => s.type === "aboutUs")

  // Generate logical pages array
  const pages = []

  // PAGE 1: Cover Page
  pages.push({
    type: "cover",
    title: cleanTitle,
    subtitle: coverSection?.subtitle || "Introduction",
    coverImage: coverImage,
    destination: destination,
    dates: dateRangeStr
  })

  // PAGE 2: Introduction / Route Overview (if present)
  if (introSection && (introSection.headline || (introSection.locations && introSection.locations.length > 0))) {
    pages.push({
      type: "intro",
      section: introSection,
      destination: destination
    })
  }

  // ROUTE MAP PAGES (client 2.10): title, subtitle, headline, static map and stops
  mapSections.forEach(mapSec => {
    const points = (mapPoints && mapPoints[mapSec.id]) || collectMapPoints(mapSec.locations)
    if (points.length === 0 && !mapSec.headline) return
    pages.push({
      type: "map",
      section: mapSec,
      points
    })
  })

  // DAY PAGES
  if (isCompact) {
    // In compact mode: group 2 days per page for a concise overview
    for (let i = 0; i < daySections.length; i += 2) {
      pages.push({
        type: "compact_days",
        days: daySections.slice(i, i + 2),
        startIndex: i
      })
    }
  } else {
    // In full mode: render days with hero banner and structured cards
    daySections.forEach((daySec, dayIdx) => {
      const items = daySec.items || []
      // If a day has more than 3 comprehensive items, paginate cleanly across 2 pages
      if (items.length > 3) {
        pages.push({
          type: "day",
          section: daySec,
          dayIndex: dayIdx,
          items: items.slice(0, 3),
          part: 1,
          totalParts: 2
        })
        pages.push({
          type: "day",
          section: daySec,
          dayIndex: dayIdx,
          items: items.slice(3),
          part: 2,
          totalParts: 2
        })
      } else {
        pages.push({
          type: "day",
          section: daySec,
          dayIndex: dayIdx,
          items: items,
          part: 1,
          totalParts: 1
        })
      }
    })
  }

  // WHAT'S INCLUDED / EXCLUDED PAGE
  if (whatsIncludedSection) {
    pages.push({
      type: "whats_included",
      section: whatsIncludedSection
    })
  }

  // ADD-ONS & BOOK NOW PAGE
  pages.push({
    type: "addons",
    pricingSection: pricingSection,
    currency: itinerary.currency || connectedTrip?.currency || "EUR",
    shareUrl: shareUrl || window.location.href,
    connectedTrip: connectedTrip
  })

  // ABOUT US PAGE
  pages.push({
    type: "about_us",
    section: aboutUsSection,
    currentUser: currentUser
  })

  const totalPages = pages.length

  // Build HTML for each page
  const pagesHtml = pages.map((page, index) => {
    const pageNum = index + 1

    // ──────────────── PAGE 1: COVER PAGE ────────────────
    if (page.type === "cover") {
      const destDateText = [page.destination, page.dates].filter(Boolean).join(" / ")
      return `
        <div class="pdf-page pdf-cover-page">
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: flex-start; width: 100%;">
            <!-- Centered Artchitectours Logo Badge -->
            <div style="margin-top: 15px; margin-bottom: 24px; text-align: center;">
              ${getLogoBadgeHtml({ height: 42, padding: "10px 24px" })}
            </div>

            <!-- Title & Subtitle -->
            <div style="text-align: center; margin-bottom: 22px; width: 100%; max-width: 90%;">
              <h1 style="font-size: 26px; font-weight: 800; color: #111827; margin: 0 0 8px; line-height: 1.25; letter-spacing: -0.02em;">
                ${escapeHtml(page.title)}
              </h1>
              <div style="font-size: 14px; font-weight: 600; color: #4B5563; text-transform: none; letter-spacing: 0.02em;">
                ${escapeHtml(page.subtitle)}
              </div>
            </div>

            <!-- Hero Image with rounded corners -->
            <div style="width: 100%; height: 440px; border-radius: 16px; overflow: hidden; box-shadow: 0 6px 18px rgba(0,0,0,0.08); background: #E5E7EB; margin-bottom: 24px;">
              <img 
                src="${escapeHtml(page.coverImage)}" 
                alt="${escapeHtml(page.title)}" 
                style="width: 100%; height: 100%; object-fit: cover; display: block;"
              />
            </div>
          </div>

          <!-- Cover Page Bottom Info -->
          <div style="width: 100%; margin-top: auto; padding-top: 16px; border-top: 1px solid #E5E7EB; display: flex; justify-content: space-between; align-items: flex-end;">
            <div>
              <div style="font-size: 14px; font-weight: 700; color: #1F2937; margin-bottom: 3px;">
                ${escapeHtml(page.title)}
              </div>
              <div style="font-size: 12px; color: #6B7280; margin-bottom: 3px;">
                ${escapeHtml(page.subtitle)}
              </div>
              ${destDateText ? `<div style="font-size: 12px; color: #9CA3AF; font-weight: 500;">${escapeHtml(destDateText)}</div>` : ""}
            </div>
            <div style="text-align: right; font-size: 11px; font-weight: 600; color: #9CA3AF;">
              Page ${pageNum} of ${totalPages}
            </div>
          </div>
        </div>
      `
    }

    // ──────────────── INTRO / ROUTE PAGE ────────────────
    if (page.type === "intro") {
      const sec = page.section
      const introImg = sec.image || ARCHITECTURAL_IMAGE_PALETTE[1]
      return `
        <div class="pdf-page">
          ${renderPageHeaderHtml(pageNum, totalPages)}
          <div class="pdf-page-body" style="flex: 1; display: flex; flex-direction: column; width: 100%;">
            <div style="width: 100%; height: 260px; border-radius: 14px; overflow: hidden; margin-bottom: 20px; background: #E5E7EB; box-shadow: 0 4px 12px rgba(0,0,0,0.06);">
              <img src="${escapeHtml(introImg)}" alt="Introduction" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
            </div>
            <h2 style="font-size: 20px; font-weight: 700; color: #111827; margin: 0 0 10px;">
              ${escapeHtml(sec.title || "Trip Introduction & Architectural Concept")}
            </h2>
            ${sec.subtitle ? `<h3 style="font-size: 14px; font-weight: 600; color: #2563EB; margin: 0 0 14px;">${escapeHtml(sec.subtitle)}</h3>` : ""}
            <p style="font-size: 13px; line-height: 1.65; color: #374151; margin: 0 0 18px;">
              ${formatDescriptionHtml(sec.headline || sec.description || "Welcome to an exclusive curated architectural seminar and cultural journey designed and guided by professional architects.")}
            </p>
            ${sec.locations && sec.locations.length > 0 ? `
              <div style="margin-top: 14px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 16px;">
                <div style="font-size: 12px; font-weight: 700; color: #0F172A; text-transform: uppercase; margin-bottom: 8px;">Curated Route & Key Sites</div>
                <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                  ${sec.locations.map(loc => `<span style="font-size: 11px; font-weight: 600; background: #EFF6FF; color: #2563EB; padding: 4px 10px; border-radius: 6px; border: 1px solid #DBEAFE; display: inline-flex; align-items: center; gap: 4px;">${itineraryIconSvg("location", { size: 11 })} ${escapeHtml(typeof loc === 'string' ? loc : loc.text)}</span>`).join("")}
                </div>
              </div>
            ` : ""}
          </div>
          ${renderPageFooterHtml(pageNum, totalPages)}
        </div>
      `
    }

    // ──────────────── ROUTE MAP PAGE ────────────────
    if (page.type === "map") {
      const sec = page.section
      const mapHtml = buildStaticMapHtml(page.points, { width: 680, height: 360, maxZoom: sec.mapZoom || 13 })
      return `
        <div class="pdf-page pdf-map-page">
          ${renderPageHeaderHtml(pageNum, totalPages)}
          <div class="pdf-page-body" style="flex: 1; display: flex; flex-direction: column; width: 100%;">
            ${sec.subtitle ? `<div style="font-size: 12px; font-weight: 700; color: #2563EB; text-transform: uppercase; letter-spacing: 0.06em; margin: 0 0 6px;">${escapeHtml(sec.subtitle)}</div>` : ""}
            <h2 style="font-size: 20px; font-weight: 800; color: #111827; margin: 0 0 8px;">
              ${escapeHtml(sec.title || "Route Map")}
            </h2>
            ${sec.headline ? `<p style="font-size: 13px; line-height: 1.6; color: #374151; margin: 0 0 16px;">${formatDescriptionHtml(sec.headline)}</p>` : ""}
            ${mapHtml ? `<div style="margin-bottom: 18px; display: flex; justify-content: center;">${mapHtml}</div>` : ""}
            ${page.points.length > 0 ? `
              <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 14px 16px;">
                <div style="font-size: 12px; font-weight: 700; color: #0F172A; text-transform: uppercase; margin-bottom: 10px;">Route stops</div>
                ${buildStopsListHtml(page.points)}
              </div>
            ` : ""}
          </div>
          ${renderPageFooterHtml(pageNum, totalPages)}
        </div>
      `
    }

    // ──────────────── DAY PAGE (FULL VERSION) ────────────────
    if (page.type === "day") {
      const sec = page.section
      const dayNum = page.dayIndex + 1
      const isContinuation = page.part > 1
      const dayImg = sec.image || resolveDestinationPhoto(sec.title) || ARCHITECTURAL_IMAGE_PALETTE[(page.dayIndex + 2) % ARCHITECTURAL_IMAGE_PALETTE.length]

      // Day date (ISO) = itinerary start + day index, without timezone drift
      let dayDateIso = ""
      if (itinerary.start_date) {
        dayDateIso = addDaysISO(isoDateOnly(itinerary.start_date), page.dayIndex)
      } else if (sec.date) {
        dayDateIso = isoDateOnly(sec.date)
      }
      const dayDateStr = dayDateIso ? formatBrochureDate(dayDateIso) : ""

      return `
        <div class="pdf-page">
          ${renderPageHeaderHtml(pageNum, totalPages)}
          <div class="pdf-page-body" style="flex: 1; display: flex; flex-direction: column; width: 100%;">
            
            ${!isContinuation ? `
              <!-- Day Hero Banner with rounded corners and translucent bottom overlay -->
              <div style="width: 100%; height: 210px; border-radius: 12px; position: relative; overflow: hidden; margin-bottom: 14px; background: #1F2937; box-shadow: 0 4px 14px rgba(0,0,0,0.08);">
                <img src="${escapeHtml(dayImg)}" alt="Day ${dayNum}" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
                
                <!-- Dark Translucent Pill at bottom-left -->
                <div style="position: absolute; bottom: 14px; left: 14px; background: rgba(17, 24, 39, 0.78); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); padding: 8px 16px; border-radius: 8px; color: #fff; max-width: 80%;">
                  <div style="font-size: 14px; font-weight: 700; color: #FFFFFF; line-height: 1.3;">
                    ${escapeHtml(sec.title || `Day ${dayNum} - Architectural Tour`)}
                  </div>
                  ${dayDateStr ? `<div style="font-size: 11px; color: #E5E7EB; font-weight: 500; margin-top: 2px;">${escapeHtml(dayDateStr)}</div>` : ""}
                </div>
              </div>

              <!-- Day Subtitle -->
              ${sec.subtitle ? `
                <div style="font-size: 14px; font-weight: 700; color: #1E293B; margin-bottom: 12px; line-height: 1.4;">
                  ${escapeHtml(sec.subtitle)}
                </div>
              ` : ""}
            ` : `
              <!-- Continuation Header -->
              <div style="margin-bottom: 14px; padding-bottom: 8px; border-bottom: 2px solid #E2E8F0;">
                <span style="font-size: 11px; font-weight: 700; background: #EFF6FF; color: #2563EB; padding: 3px 8px; border-radius: 4px; text-transform: uppercase;">Continued</span>
                <h3 style="font-size: 16px; font-weight: 800; color: #0F172A; margin: 4px 0 0;">
                  ${escapeHtml(sec.title)} (Part 2)
                </h3>
              </div>
            `}

            <!-- Day Items Cards -->
            <div style="display: flex; flex-direction: column; gap: 14px; width: 100%;">
              ${page.items.map(item => renderBrochureItemCard(item, dayDateIso)).join("")}
            </div>

          </div>
          ${renderPageFooterHtml(pageNum, totalPages)}
        </div>
      `
    }

    // ──────────────── COMPACT DAYS PAGE (COMPACT VERSION) ────────────────
    if (page.type === "compact_days") {
      return `
        <div class="pdf-page">
          ${renderPageHeaderHtml(pageNum, totalPages)}
          <div class="pdf-page-body" style="flex: 1; display: flex; flex-direction: column; width: 100%; gap: 20px;">
            <div style="padding-bottom: 8px; border-bottom: 1px solid #E5E7EB;">
              <span style="font-size: 11px; font-weight: 700; color: #2563EB; text-transform: uppercase; letter-spacing: 0.05em;">Concise Summary Itinerary</span>
              <h2 style="font-size: 18px; font-weight: 800; color: #111827; margin: 4px 0 0;">Daily Schedule & Landmarks</h2>
            </div>
            
            ${page.days.map((daySec, dSubIdx) => {
              const currentDayNum = page.startIndex + dSubIdx + 1
              return `
                <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 16px;">
                  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; border-bottom: 1px solid #CBD5E1; padding-bottom: 8px;">
                    <div>
                      <span style="font-size: 11px; font-weight: 700; background: #1E293B; color: #fff; padding: 2px 7px; border-radius: 4px;">DAY ${currentDayNum}</span>
                      <strong style="margin-left: 8px; font-size: 14px; color: #0F172A;">${escapeHtml(daySec.title)}</strong>
                    </div>
                    ${daySec.subtitle ? `<span style="font-size: 12px; color: #64748B;">${escapeHtml(daySec.subtitle)}</span>` : ""}
                  </div>
                  <div style="display: flex; flex-direction: column; gap: 8px;">
                    ${(daySec.items || []).filter(item => !(item.type === "link" && !normalizeExternalUrl(item.linkUrl || item.url) && !item.description)).map(item => {
                      const when = itemWhenText(item)
                      const mode = item.type === "transport" ? getTransportMode(item) : null
                      return `
                      <div style="background: #fff; border: 1px solid #E2E8F0; border-radius: 6px; padding: 10px 14px; display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;">
                        <div>
                          <div style="font-size: 13px; font-weight: 600; color: #1E293B;">
                            ${getItemIconSvg(mode ? mode.icon : item.type, { size: 13, color: "#2563EB" })} ${escapeHtml(item.title)}${mode ? ` <span style="font-size: 11px; font-weight: 600; color: #475569;">(${escapeHtml(mode.label)})</span>` : ""}
                          </div>
                          ${when ? `<div class="pdf-item-when" style="margin: 2px 0 0; font-size: 11px; font-weight: 600; color: #2563EB;">${escapeHtml(when)}</div>` : ""}
                          ${item.description ? `<p style="margin: 3px 0 0; font-size: 11px; color: #64748B; line-height: 1.4;">${formatDescriptionHtml(item.description)}</p>` : ""}
                          ${renderAttachmentOrLinkHtml(item)}
                        </div>
                      </div>
                    `}).join("")}
                  </div>
                </div>
              `
            }).join("")}
          </div>
          ${renderPageFooterHtml(pageNum, totalPages)}
        </div>
      `
    }

    // ──────────────── WHAT'S INCLUDED / EXCLUDED PAGE ────────────────
    if (page.type === "whats_included") {
      const sec = page.section
      const incList = sec.inclusions && sec.inclusions.length > 0 ? sec.inclusions : [
        { text: "Expert architect tour leaders and curated private site visits" },
        { text: "All museum and monument admission tickets in program" },
        { text: "Boutique 4-star accommodation on Bed & Breakfast basis" },
        { text: "Private coach transit and guided architectural routes as scheduled" }
      ]
      const excList = sec.exclusions && sec.exclusions.length > 0 ? sec.exclusions : [
        { text: "International airfares to/from country of origin" },
        { text: "Personal travel & luggage insurance (available as optional add-on)" },
        { text: "Discretionary tips, private meals, and alcoholic beverages" }
      ]

      return `
        <div class="pdf-page">
          ${renderPageHeaderHtml(pageNum, totalPages)}
          <div class="pdf-page-body" style="flex: 1; display: flex; flex-direction: column; width: 100%;">
            <div style="margin-bottom: 22px;">
              <h2 style="font-size: 20px; font-weight: 800; color: #111827; margin: 0 0 6px;">
                ${escapeHtml(sec.title || "WHAT'S INCLUDED")}
              </h2>
              <div style="font-size: 13px; color: #4B5563; font-weight: 500;">
                ${escapeHtml(sec.subtitle || "Costs, Inclusions & Exclusions")}
              </div>
            </div>

            <!-- Inclusions Block -->
            <div style="background: #F0FDF4; border: 1.5px solid #BBF7D0; border-radius: 12px; padding: 20px; margin-bottom: 20px;">
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
                <span style="display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border-radius: 50%; background: #16A34A; color: #fff; font-weight: 700; font-size: 13px;">${itineraryIconSvg(Check, { size: 14, style: "vertical-align: middle" })}</span>
                <h3 style="margin: 0; font-size: 15px; font-weight: 700; color: #166534;">Included in Tour Package</h3>
              </div>
              <ul style="margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; color: #14532D; font-size: 12.5px; line-height: 1.5;">
                ${incList.map(item => `<li><strong>${escapeHtml(item.text || item)}</strong></li>`).join("")}
              </ul>
            </div>

            <!-- Exclusions Block -->
            <div style="background: #FEF2F2; border: 1.5px solid #FECACA; border-radius: 12px; padding: 20px;">
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
                <span style="display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border-radius: 50%; background: #DC2626; color: #fff; font-weight: 700; font-size: 13px;">${itineraryIconSvg(X, { size: 14, style: "vertical-align: middle" })}</span>
                <h3 style="margin: 0; font-size: 15px; font-weight: 700; color: #991B1B;">Excluded from Package</h3>
              </div>
              <ul style="margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; color: #7F1D1D; font-size: 12.5px; line-height: 1.5;">
                ${excList.map(item => `<li>${escapeHtml(item.text || item)}</li>`).join("")}
              </ul>
            </div>
          </div>
          ${renderPageFooterHtml(pageNum, totalPages)}
        </div>
      `
    }

    // ──────────────── ADD-ONS & BOOK NOW PAGE ────────────────
    if (page.type === "addons") {
      const curSymbol = page.currency === "USD" ? "$" : (page.currency === "GBP" ? "£" : (page.currency === "CHF" ? "CHF " : "€"))
      
      // Determine add-on options from connected trip or standard architectural catalog
      const standardAddons = (page.connectedTrip?.addons && page.connectedTrip.addons.length > 0)
        ? page.connectedTrip.addons.map(a => ({
            title: a.title,
            description: a.description || a.title,
            price: `${curSymbol}${a.price}`
          }))
        : [
            {
              title: "Single room supplement",
              description: "Single room supplement for the entire duration of the hotel stay.",
              price: `${curSymbol}425`
            },
            {
              title: "Insurance",
              description: "Comprehensive cancellation, medical assistance, and luggage travel insurance.",
              price: `${curSymbol}90`
            },
            {
              title: "eSIM",
              description: "High-speed e-SIM unlimited internet roaming data for Europe / destination.",
              price: `${curSymbol}65`
            },
            {
              title: "Individual Airport Transfer - ONE WAY",
              description: "Private chauffeur transfer between airport and hotel. The price shown is for one person, one way.",
              price: `${curSymbol}100`
            }
          ]

      // QR Code URL (points directly to public share link)
      const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(page.shareUrl)}`

      return `
        <div class="pdf-page">
          ${renderPageHeaderHtml(pageNum, totalPages)}
          <div class="pdf-page-body" style="flex: 1; display: flex; flex-direction: column; width: 100%;">
            
            <h2 style="font-size: 20px; font-weight: 800; color: #111827; margin: 0 0 16px;">
              Add-ons
            </h2>

            <!-- Add-on Items List -->
            <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px;">
              ${standardAddons.map(addon => `
                <div style="background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 8px; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
                  <div style="max-width: 75%;">
                    <div style="font-size: 13.5px; font-weight: 700; color: #111827;">
                      ${escapeHtml(addon.title)}
                    </div>
                    <div style="font-size: 11.5px; color: #6B7280; margin-top: 3px; line-height: 1.4;">
                      ${escapeHtml(addon.description)}
                    </div>
                  </div>
                  <div style="font-size: 16px; font-weight: 800; color: #111827; text-align: right; white-space: nowrap;">
                    ${escapeHtml(addon.price)}
                  </div>
                </div>
              `).join("")}
            </div>

            <!-- Book Now Box with Scannable QR Code -->
            <div style="background: #F8FAFC; border: 1.5px solid #CBD5E1; border-radius: 12px; padding: 20px; display: flex; align-items: center; gap: 24px; margin-top: auto; box-shadow: 0 2px 6px rgba(0,0,0,0.04);">
              <div style="background: #fff; padding: 6px; border-radius: 8px; border: 1px solid #E2E8F0; flex-shrink: 0; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
                <img 
                  src="${qrCodeUrl}" 
                  alt="Scan to Book" 
                  style="width: 86px; height: 86px; display: block;"
                />
              </div>
              <div style="flex: 1;">
                <h3 style="font-size: 16px; font-weight: 800; color: #0F172A; margin: 0 0 6px;">
                  Book Now
                </h3>
                <p style="font-size: 12px; color: #475569; margin: 0; line-height: 1.55;">
                  Package and add-on availability may change at any time. Scan the QR code or 
                  <a href="${escapeHtml(page.shareUrl)}" style="color: #2563EB; font-weight: 600; text-decoration: underline;" target="_blank">click here</a> 
                  to see real-time availability and confirm your booking.
                </p>
              </div>
            </div>

          </div>
          ${renderPageFooterHtml(pageNum, totalPages)}
        </div>
      `
    }

    // ──────────────── ABOUT US PAGE ────────────────
    if (page.type === "about_us") {
      const heroAboutImg = "/rotterdam-cube-houses.jpg"
      return `
        <div class="pdf-page">
          ${renderPageHeaderHtml(pageNum, totalPages)}
          <div class="pdf-page-body" style="flex: 1; display: flex; flex-direction: column; width: 100%;">
            
            <!-- About Us Banner with overlay -->
            <div style="width: 100%; height: 220px; border-radius: 14px; position: relative; overflow: hidden; margin-bottom: 22px; background: #1E293B; box-shadow: 0 4px 14px rgba(0,0,0,0.08);">
              <img src="${heroAboutImg}" alt="About Artchitectours" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
              <div style="position: absolute; bottom: 16px; left: 16px; background: rgba(17, 24, 39, 0.85); backdrop-filter: blur(4px); padding: 8px 18px; border-radius: 8px; color: #fff;">
                <span style="font-size: 15px; font-weight: 700; letter-spacing: 0.02em;">About Us</span>
              </div>
            </div>

            <!-- Agency Profile Card -->
            <div style="background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 12px; padding: 22px; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
              <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 14px;">
                <div style="width: 44px; height: 44px; border-radius: 50%; background: #111827; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 800; font-size: 18px; flex-shrink: 0;">
                  a
                </div>
                <div>
                  <div style="font-size: 15px; font-weight: 800; color: #111827;">Artchitectours</div>
                  <div style="font-size: 12px; color: #F59E0B; font-weight: 600; display: flex; align-items: center; gap: 4px; margin-top: 2px;">
                    <span style="display: inline-flex; align-items: center; gap: 3px;">${itineraryIconSvg(Star, { size: 12, style: "fill: currentColor" })} 4.6</span>
                    <span style="color: #6B7280; font-weight: 400;">(31 verified reviews)</span>
                  </div>
                </div>
              </div>

              <p style="font-size: 12.5px; color: #4B5563; line-height: 1.6; margin: 0 0 16px;">
                Travel agency specialized in architecture and urban planning. Founded and directed by architects, Artchitectours has curated educational architectural travel, continuous training seminars, and cultural expeditions across 5 continents since 2004.
              </p>

              <!-- Agency Contact Details Grid -->
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding-top: 14px; border-top: 1px solid #F3F4F6;">
                <div style="font-size: 11.5px; color: #374151;">
                  <strong style="color: #111827; display: block; margin-bottom: 2px;">Headquarters</strong>
                  Rambla de Catalunya, 66, Barcelona, Spain
                </div>
                <div style="font-size: 11.5px; color: #374151;">
                  <strong style="color: #111827; display: block; margin-bottom: 2px;">Direct Contact</strong>
                  +34 93 415 67 17 • info@artchitectours.com
                </div>
                <div style="font-size: 11.5px; color: #374151;">
                  <strong style="color: #111827; display: block; margin-bottom: 2px;">Website</strong>
                  <a href="https://artchitectours.com" style="color: #2563EB; text-decoration: underline;" target="_blank">www.artchitectours.com</a>
                </div>
                <div style="font-size: 11.5px; color: #374151;">
                  <strong style="color: #111827; display: block; margin-bottom: 2px;">Accreditation</strong>
                  Licensed Tour Operator (GC-1644)
                </div>
              </div>
            </div>

          </div>
          ${renderPageFooterHtml(pageNum, totalPages)}
        </div>
      `
    }

    return ""
  }).join("\n")

  // Return full HTML Document with pristine print CSS
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(cleanTitle)}.pdf</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 0mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #475569;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #1F2937;
      line-height: 1.45;
    }

    /* Screen preview styling (dark viewer background with centered white pages) */
    .pdf-viewer-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 24px 0 60px;
      gap: 24px;
    }

    .pdf-page {
      width: 210mm;
      height: 297mm;
      max-height: 297mm;
      padding: 14mm 16mm 14mm 16mm;
      background: #FFFFFF;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      position: relative;
      page-break-after: always;
      break-after: page;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .pdf-cover-page {
      padding: 16mm 16mm 14mm 16mm;
    }

    /* Print media rules */
    @media print {
      html, body {
        background: #FFFFFF !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      .no-print, .pdf-toolbar {
        display: none !important;
      }
      .pdf-viewer-wrap {
        padding: 0 !important;
        gap: 0 !important;
      }
      .pdf-page {
        width: 210mm !important;
        height: 297mm !important;
        max-height: 297mm !important;
        margin: 0 !important;
        padding: 14mm 16mm 14mm 16mm !important;
        box-shadow: none !important;
        border: none !important;
        page-break-after: always !important;
        break-after: page !important;
      }
    }

    /* Toolbar for interactive viewing */
    .pdf-toolbar {
      position: sticky;
      top: 0;
      z-index: 1000;
      width: 100%;
      background: #111827;
      color: #fff;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3);
    }
  </style>
</head>
<body>
  <!-- Print & View Toolbar -->
  <div class="pdf-toolbar no-print">
    <div style="display: flex; align-items: center; gap: 12px;">
      ${getLogoBadgeHtml({ height: 20, padding: "4px 8px" })}
      <span style="font-weight: 700; font-size: 14px;">${escapeHtml(cleanTitle)}</span>
      <span style="background: #374151; font-size: 11px; padding: 2px 8px; border-radius: 4px; font-weight: 600;">${totalPages} Pages</span>
    </div>
    <div style="display: flex; align-items: center; gap: 12px;">
      <button 
        onclick="window.print()" 
        style="height: 36px; padding: 0 18px; background: #2563EB; color: #fff; border: none; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer; display: flex; align-items: center; gap: 6px;"
      >
        ${itineraryIconSvg(Printer, { size: 15 })} Save as PDF / Print
      </button>
      <button 
        onclick="window.close()" 
        style="height: 36px; padding: 0 14px; background: transparent; color: #D1D5DB; border: 1px solid #4B5563; border-radius: 6px; font-weight: 600; font-size: 13px; cursor: pointer; display: flex; align-items: center; gap: 6px;"
      >
        ${itineraryIconSvg(X, { size: 14 })} Close
      </button>
    </div>
  </div>

  <div class="pdf-viewer-wrap">
    ${pagesHtml}
  </div>

  <script>
    // Automatically trigger print once images load
    window.addEventListener('load', () => {
      // Give browser 400ms to render fonts and layout
      setTimeout(() => {
        if (window.location.search.includes('autoprint=true')) {
          window.print();
        }
      }, 400);
    });
  </script>
</body>
</html>`
}

/**
 * Item type (or transport-mode icon name) → inline SVG icon for the brochure.
 */
const ITEM_TYPE_ICON = {
  flight: "airplane",
  transport: "bus", car: "bus", bus: "bus",
  accommodation: "building", lodging: "building", hotel: "building",
  activity: "camera", tour: "camera",
  meal: "utensils", restaurant: "utensils",
}

function getItemIconSvg(typeOrIcon, opts = {}) {
  return itineraryIconSvg(ITEM_TYPE_ICON[typeOrIcon] || typeOrIcon, { fallback: MapPin, ...opts })
}

/**
 * Attachment (name + size + clickable link) or resource link of an item, for the
 * brochure (client 2.8 / 2.9). Nothing is printed for a link without a valid URL;
 * an attachment without a reachable file shows its name only.
 */
function renderAttachmentOrLinkHtml(item) {
  if (!item) return ""
  if (item.type === "attachment") {
    const url = resolveUploadUrl(item.attachmentUrl || item.fileUrl || item.url)
    const name = item.attachmentName || item.fileName || item.title || "Document"
    const size = getAttachmentSizeLabel(item)
    return `
      <div class="pdf-attachment" style="margin-top: 6px; display: flex; align-items: center; gap: 8px; font-size: 11.5px; color: #1E293B; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 6px 10px;">
        ${itineraryIconSvg("attachment", { size: 13, color: "#64748B" })}
        ${url
          ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="color: #2563EB; font-weight: 600; text-decoration: underline; word-break: break-all;">${escapeHtml(name)}</a>`
          : `<strong>${escapeHtml(name)}</strong>`}
        ${size ? `<span style="color: #64748B;">(${escapeHtml(size)})</span>` : ""}
      </div>
    `
  }
  if (item.type === "link") {
    const url = normalizeExternalUrl(item.linkUrl || item.url)
    if (!url) return ""
    const label = item.linkTitle || item.linkText || item.title || url
    return `
      <div class="pdf-link" style="margin-top: 6px; font-size: 11.5px;">
        ${itineraryIconSvg("link", { size: 12, color: "#2563EB" })} <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="color: #2563EB; font-weight: 600; text-decoration: underline;">${escapeHtml(label)}</a>
        <span style="color: #64748B; word-break: break-all;"> — ${escapeHtml(url)}</span>
      </div>
    `
  }
  return ""
}

function renderItemImageHtml(item, maxHeight = 140) {
  const img = item.image || (item.images && item.images[0])
  if (!img) return ""
  return `
    <div style="margin-top: 8px; border-radius: 6px; overflow: hidden; max-height: ${maxHeight}px;">
      <img src="${escapeHtml(img)}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
    </div>
  `
}

/**
 * Render individual Item Card in Day section (matches screenshot 3 & 4).
 * Dates/times are printed BEFORE the description (client 2.5) and respect the
 * builder's "Hide date" flags. `defaultDate` is the day's ISO date (or "").
 */
function renderBrochureItemCard(item, defaultDate) {
  if (!item) return ""
  const description = item.description || (item.type === "highlight" ? item.highlightText : "")
  const descHtml = description ? `<p style="font-size: 11.5px; color: #374151; line-height: 1.5; margin: 6px 0 0;">${formatDescriptionHtml(description)}</p>` : ""

  // FLIGHT CARD
  if (item.type === "flight") {
    const depDate = item.depHideDate ? "" : (item.depDate || defaultDate || "")
    const arrDate = item.arrHideDate ? "" : (item.arrDate || item.depDate || "")
    const dep = formatItemDateTime(depDate, item.depTime) || "Departure"
    const arr = formatItemDateTime(arrDate, item.arrTime)
    return `
      <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
        <div style="font-size: 13px; font-weight: 700; color: #1E293B; display: flex; align-items: center; gap: 6px;">
          <span style="color: #2563EB; display: inline-flex;">${itineraryIconSvg("airplane", { size: 14 })}</span> ${escapeHtml(item.title || "Flight from your city of origin")}
        </div>
        <!-- Pill card with airplane flight line -->
        <div class="pdf-item-when" style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 8px 14px; margin-top: 8px; display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; color: #475569; font-weight: 500;">
          <span>${escapeHtml([item.depAirportCode, dep].filter(Boolean).join(" · "))}</span>
          <span style="display: flex; align-items: center; gap: 8px; color: #94A3B8;">
            <span style="width: 40px; height: 1px; background: #CBD5E1;"></span>
            <span style="color: #2563EB; display: inline-flex;">${itineraryIconSvg("airplane", { size: 13 })}</span>
            <span style="width: 40px; height: 1px; background: #CBD5E1;"></span>
          </span>
          <span>${escapeHtml([item.arrAirportCode, arr].filter(Boolean).join(" · "))}</span>
        </div>
        ${(item.airline || item.flightNumber) ? `
          <div style="font-size: 11px; color: #64748B; margin-top: 6px;">
            Airline: <strong>${escapeHtml(item.airline || "")} ${escapeHtml(item.flightNumber || "")}</strong>
          </div>
        ` : ""}
        ${descHtml}
      </div>
    `
  }

  // TRANSPORT CARD (mode label + icon, client 2.16)
  if (item.type === "transport" || item.type === "car" || item.type === "bus") {
    const mode = getTransportMode(item)
    const depPlace = item.depAddress || item.depLocation || item.depTitle || ""
    const arrPlace = item.arrAddress || item.arrLocation || item.arrTitle || ""
    return `
      <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
        <div style="font-size: 13px; font-weight: 700; color: #1E293B; display: flex; align-items: center; gap: 6px;">
          <span style="color: #2563EB; display: inline-flex;">${itineraryIconSvg(mode ? mode.icon : "bus", { size: 14 })}</span> ${escapeHtml(item.title || "Private Transfer")}
        </div>
        ${mode ? `<div class="pdf-transport-mode" style="display: inline-block; margin-top: 4px; font-size: 10.5px; font-weight: 700; color: #334155; background: #F1F5F9; border: 1px solid #E2E8F0; border-radius: 999px; padding: 1px 8px;">${itineraryIconSvg(mode.icon, { size: 10 })} ${escapeHtml(mode.label)}</div>` : ""}
        ${(depPlace || arrPlace) ? `
          <div style="font-size: 11.5px; color: #475569; margin-top: 6px;">
            ${depPlace ? `<strong>Departure:</strong> ${escapeHtml(depPlace)}` : ""}
            ${arrPlace ? `${depPlace ? "&nbsp;•&nbsp;" : ""}<strong>Arrival:</strong> ${escapeHtml(arrPlace)}` : ""}
          </div>
        ` : ""}
        ${renderWhenLine("Departure", item.depDate, item.depTime, item.depHideDate)}
        ${renderWhenLine("Arrival", item.arrDate, item.arrTime, item.arrHideDate)}
        <div style="font-size: 11px; color: #64748B; margin-top: 4px;">
          ${item.isIncluded ? `<span style="color: #16A34A; font-weight: 600;">Included in package</span>` : "Not Included, Upon request"}
        </div>
        ${descHtml}
        ${renderItemImageHtml(item)}
      </div>
    `
  }

  // ACCOMMODATION / HOTEL CARD
  if (item.type === "accommodation" || item.type === "lodging" || item.type === "hotel") {
    const checkInDate = item.checkInDate || defaultDate || ""
    const websiteUrl = normalizeExternalUrl(item.website || item.url)
    return `
      <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
        <div style="font-size: 13px; font-weight: 800; color: #1E293B; display: flex; align-items: center; gap: 6px;">
          <span style="color: #2563EB; display: inline-flex;">${itineraryIconSvg("building", { size: 14 })}</span> ${escapeHtml(item.title || "Selected Hotel")}
        </div>
        ${renderWhenLine("Check in", checkInDate, item.checkInTime, item.checkInHideDate)}
        ${renderWhenLine("Check out", item.checkOutDate, item.checkOutTime, item.checkOutHideDate)}
        ${descHtml}
        ${item.address ? `
          <div style="font-size: 11px; color: #64748B; margin-top: 6px;">
            ${itineraryIconSvg("location", { size: 11 })} ${escapeHtml(item.address)}
          </div>
        ` : ""}
        ${(item.phone || item.email) ? `
          <div style="font-size: 11px; color: #64748B; margin-top: 3px;">
            ${item.phone ? `Phone: ${escapeHtml(item.phone)}` : ""}
            ${item.email ? ` • Email: ${escapeHtml(item.email)}` : ""}
          </div>
        ` : ""}
        ${websiteUrl ? `
          <div style="margin-top: 6px;">
            <a href="${escapeHtml(websiteUrl)}" style="font-size: 11px; color: #2563EB; font-weight: 600; text-decoration: underline;" target="_blank">Hotel Website</a>
          </div>
        ` : ""}
        ${renderItemImageHtml(item)}
      </div>
    `
  }

  // ACTIVITY CARD
  if (item.type === "activity" || item.type === "tour") {
    const when = formatItemDateTime(item.hideDate ? "" : item.date, item.time)
    return `
      <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
        <div style="font-size: 13px; font-weight: 700; color: #1E293B; display: flex; align-items: center; gap: 6px;">
          <span style="color: #2563EB; display: inline-flex;">${itineraryIconSvg("camera", { size: 14 })}</span> ${escapeHtml(item.title || "Architectural Site Visit")}
        </div>
        ${(when || item.duration) ? `
          <div class="pdf-item-when" style="font-size: 11.5px; font-weight: 600; color: #2563EB; margin-top: 4px;">
            ${escapeHtml(when)}${item.duration ? `<span style="color: #64748B;">${when ? " · " : ""}Duration: ${escapeHtml(item.duration)}</span>` : ""}
          </div>
        ` : ""}
        ${descHtml}
        ${renderItemImageHtml(item)}
      </div>
    `
  }

  // MEAL CARD
  if (item.type === "meal" || item.type === "restaurant") {
    return `
      <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
        <div style="font-size: 13px; font-weight: 700; color: #1E293B; display: flex; align-items: center; gap: 6px;">
          <span style="color: #D97706; display: inline-flex;">${itineraryIconSvg("utensils", { size: 14 })}</span> ${escapeHtml(item.title || "Dining Suggestions")}
        </div>
        ${renderWhenLine("", item.date, item.time, item.hideDate, "#B45309")}
        ${descHtml}
        ${renderItemImageHtml(item)}
      </div>
    `
  }

  // IMAGE ITEM
  if (item.type === "image") {
    const imgUrl = item.image || (item.images && item.images[0])
    if (!imgUrl) return ""
    return `
      <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
        <div style="border-radius: 6px; overflow: hidden; max-height: 220px;">
          <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(item.title || "Photo")}" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
        </div>
        ${item.title ? `<div style="font-size: 11.5px; font-weight: 600; color: #475569; margin-top: 6px; text-align: center;">${escapeHtml(item.title)}</div>` : ""}
      </div>
    `
  }

  // RESOURCE LINK without a valid URL: only its text, never a dead link
  if (item.type === "link" && !normalizeExternalUrl(item.linkUrl || item.url) && !description) return ""

  // DEFAULT / OTHER ITEM (text, information, highlight, attachment, link, …)
  const when = formatItemDateTime(item.hideDate ? "" : item.date, item.time)
  return `
    <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
      <div style="font-size: 13px; font-weight: 700; color: #1E293B; display: flex; align-items: center; gap: 6px;">
        <span style="color: #2563EB; display: inline-flex;">${getItemIconSvg(item.type, { size: 14 })}</span> ${escapeHtml(item.title || item.attachmentName || "Itinerary Highlight")}
      </div>
      ${when ? `<div class="pdf-item-when" style="font-size: 11.5px; font-weight: 600; color: #2563EB; margin-top: 4px;">${escapeHtml(when)}</div>` : ""}
      ${descHtml}
      ${renderAttachmentOrLinkHtml(item)}
      ${renderItemImageHtml(item)}
    </div>
  `
}

/** Resolve when every <img> of a document has loaded or failed, or after `timeoutMs`. */
function waitForImages(doc, timeoutMs = 8000) {
  return new Promise(resolve => {
    const start = Date.now()
    const check = () => {
      let pending = 0
      try {
        Array.from(doc.images || []).forEach(img => { if (!img.complete) pending += 1 })
      } catch {
        pending = 0
      }
      if (pending === 0 || Date.now() - start > timeoutMs) resolve()
      else setTimeout(check, 150)
    }
    check()
  })
}

const PREPARING_HTML = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Preparing brochure…</title></head>
<body style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;background:#475569;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;">
<div style="text-align:center;"><div style="font-size:16px;font-weight:700;">Preparing your brochure…</div>
<div style="font-size:13px;opacity:0.8;margin-top:6px;">Locating the route map points</div></div></body></html>`

/**
 * Triggers the PDF brochure generation & print dialog in a new printable window or iframe.
 *
 * The window is opened synchronously (inside the click, so pop-up blockers allow
 * it), then the route-map points without stored coordinates are geocoded, the
 * brochure is written, and printing starts once the images (map tiles included)
 * have loaded. Returns the file name synchronously, as before.
 */
export function generateAndDownloadBrochurePdf(options) {
  const cleanTitle = (options.itinerary?.name && options.itinerary.name.trim()) || "Itinerary_Brochure"
  const safeFilename = cleanTitle.replace(/[^a-zA-Z0-9_\-\.]/g, "_")
  const autoPrint = options.autoPrint !== false

  // Open pop-up window or fallback iframe
  const printWindow = window.open("", "_blank", "width=1000,height=900,menubar=no,toolbar=no,status=no")
  let iframe = null
  if (printWindow) {
    try {
      printWindow.document.open()
      printWindow.document.write(PREPARING_HTML)
      printWindow.document.close()
    } catch {
      // ignore: the brochure replaces it below
    }
  } else {
    // If popups blocked, use hidden iframe
    iframe = document.createElement("iframe")
    iframe.style.position = "fixed"
    iframe.style.right = "0"
    iframe.style.bottom = "0"
    iframe.style.width = "0"
    iframe.style.height = "0"
    iframe.style.border = "0"
    document.body.appendChild(iframe)
  }

  const hasMap = (options.sections || []).some(s => s && s.type === "map")
  const pointsPromise = hasMap
    ? resolveMapSectionsPoints(options.sections).catch(() => null)
    : Promise.resolve(null)

  pointsPromise.then(async (mapPoints) => {
    const htmlContent = buildItineraryBrochureHtml({ ...options, mapPoints })
    const targetWin = printWindow || iframe?.contentWindow
    if (!targetWin) return
    const doc = targetWin.document
    doc.open()
    doc.write(htmlContent)
    doc.title = `${safeFilename}.pdf`
    doc.close()

    await waitForImages(doc, 8000)
    if (!autoPrint) return
    setTimeout(() => {
      try {
        targetWin.focus()
        targetWin.print()
      } catch (e) {
        console.warn("Auto-print triggered from popup:", e)
      }
      if (iframe) setTimeout(() => iframe.remove(), 60000)
    }, 300)
  })

  return `${safeFilename}.pdf`
}
