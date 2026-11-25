import ItinerariesPage from "./ItinerariesPage"

// The Library (block list + block editor at /i/editor/library/:id) is the
// "library" category of ItinerariesPage. This file used to be a full copy of
// ItinerariesPage, so every fix had to be made twice and the copies had drifted
// apart; it now renders the same page, which picks the library category from
// the URL (/itineraries/library, /i/editor/library/:id).
export default function LibraryPage(props) {
  return <ItinerariesPage {...props} />
}
