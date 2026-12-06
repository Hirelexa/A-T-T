// "How it works" for Opportunities (Agathe feedback 05/12: "explain to us what
// this tool is and how it works" + "how can we be sure sales and booking
// work?"). Describes what the CRM does today — keep it in step with
// crm_links.py (automatic booking → opportunity), PipelineSettings and CrmTasks
// when those change. Gmail / Outlook is left out on purpose (not set up yet).
import { Modal, s as ui, C } from "../adminUi"

const h3 = { margin: "20px 0 6px", fontSize: "0.9rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }
const p = { margin: "0 0 8px", fontSize: "0.84rem", lineHeight: 1.55, color: "#374151" }
// The admin's CSS reset removes list markers: set them back explicitly.
const ul = { margin: "0 0 8px", paddingLeft: 20, fontSize: "0.84rem", lineHeight: 1.55, color: "#374151", listStyleType: "disc", display: "grid", gap: 4 }
const ol = { ...ul, listStyleType: "decimal" }
const where = { fontWeight: 600, color: C.dark }

function Where({ children }) {
  return <span style={where}>{children}</span>
}

export default function OpportunitiesGuide({ show, onClose }) {
  return (
    <Modal
      show={show}
      onClose={onClose}
      title="How Opportunities work"
      width={720}
      footer={<button type="button" onClick={onClose} style={ui.btnPrimary}>Got it</button>}
    >
      <div data-testid="opportunities-guide">
        <p style={p}>
          An <strong>opportunity</strong> is a possible sale: one contact who may travel with you. It has a stage in
          the pipeline, an owner (the colleague in charge), an estimated value, the trips the person is interested in,
          and its own history.
        </p>

        <h3 style={{ ...h3, marginTop: 4 }}>1. How opportunities are created</h3>
        <ul style={ul}>
          <li><strong>By you:</strong> <Where>Create Opportunity</Where> (top right). Choose an existing contact or type a new one, a title and a stage. From a trip: <Where>Manage trip → Opportunities</Where>.</li>
          <li><strong>From a website enquiry:</strong> the person is always saved as a contact (status Lead). To follow the enquiry as a sale, open it in <Where>Database → Inquiries</Where> and click <Where>Create opportunity</Where>.</li>
          <li><strong>Automatically from bookings:</strong> every booking, from the website or from the admin, is attached to the contact’s open opportunity for that trip, or creates one called “Trip – Name”. When the booking is confirmed or a payment arrives, the opportunity moves to <Where>Booked</Where> by itself.</li>
        </ul>

        <h3 style={h3}>2. The pipeline (stages)</h3>
        <p style={p}>
          The default stages are <strong>New → Itinerary Shared → Booked → Lost</strong>. To move an opportunity, drag
          its card to another column on the <Where>Board</Where>, or open it and change the stage. Only “Booked” changes
          automatically (see above).
        </p>
        <p style={p}>
          <Where>Settings</Where> lets you add, rename, recolour, reorder and delete stages. A stage that still holds
          opportunities can be deleted once you choose the stage they move to.
        </p>

        <h3 style={h3}>3. Working on an opportunity</h3>
        <p style={p}>Click a card to open it. On the left: stage, owner, source, value and the trips of interest. Three tabs:</p>
        <ul style={ul}>
          <li><strong>Activity</strong>: the history, notes and tasks. They belong to the contact, so two opportunities of the same person show the same notes.</li>
          <li><strong>Messages</strong>: the emails exchanged with the contact.</li>
          <li><strong>Trips</strong>: <Where>Add Existing Trip</Where> links the trips the person is interested in. You can also link a trip from the contact page or from <Where>Manage trip → Opportunities</Where>.</li>
        </ul>

        <h3 style={h3}>4. Tasks</h3>
        <p style={p}>
          In the Activity tab, add a task with a due date and the colleague who should do it. The <Where>Tasks</Where>{" "}
          button lists every task (its badge counts the overdue ones and those due today), with filters by person, status
          and date. Tasks can be marked done, edited and deleted. A daily reminder email to the person in charge exists but
          is switched off: ask us if you want it on.
        </p>

        <h3 style={h3}>5. Finding opportunities</h3>
        <p style={p}>
          Search by name, email or phone; sort by date; filter by <Where>Trips</Where>, <Where>Assigned To</Where> and{" "}
          <Where>More Filters</Where> (stage, source, creation and last-activity dates). Switch between Board and List.{" "}
          <Where>More Actions</Where> exports opportunities or contacts as a spreadsheet (CSV).
        </p>

        <h3 style={h3}>6. Not to be confused with participant tasks</h3>
        <p style={p}>
          Participant tasks (passport details, health form, flight tickets…) are for travellers <em>after</em> they book.
          They are set up per trip in the trip wizard (step 3) and followed in <Where>Manage trip → Participant tasks</Where>.
        </p>

        <h3 style={h3}>How to check that sales and bookings work</h3>
        <ol style={ol}>
          <li>On a test trip, make a booking on the website with your own email (bank transfer). Check that a contact and an opportunity “Trip – your name” appear, and that you receive the booking email (plus the “My trip tasks” email if the trip has participant tasks).</li>
          <li>Confirm the booking in <Where>Manage trip → Bookings</Where>: the opportunity moves to <Where>Booked</Where>. Then record the deposit (<Where>Manage trip → Participant tasks → Record payment</Where>): the after-deposit and health tasks unlock and their email arrives.</li>
          <li>Send an enquiry from the website contact form: it appears in <Where>Database → Inquiries</Where>. Click Create opportunity, then reply from the enquiry.</li>
          <li>Add a task due today for a colleague: it shows in their Tasks list and in the badge.</li>
        </ol>
        <p style={{ ...p, marginBottom: 0 }}>Cancel the test booking and delete the test contact afterwards.</p>
      </div>
    </Modal>
  )
}
