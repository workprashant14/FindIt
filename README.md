# FindIt: College Lost & Found Management System

**Course:** B.Tech 1st Year — Computer Science & Engineering (Section B2)  
**Lab:** Innovation & Design Thinking Lab (AID151) | **Session:** 2026–2027  
**Institution:** Greater Noida Institute of Technology (GNIOT), Greater Noida (Affiliated to AKTU, Lucknow)  
**Project Mentor:** Mr. Shashikant Shukla (Department of Applied Sciences)

---

## Live Website
- **Deployed Application:** https://find-it-five-nu.vercel.app/

---

## Project Overview
Every day students lose and find ID cards, calculators, bottles, keys and earphones on campus. These items are usually reported on notice boards, in messaging groups or at the security desk, which means the information is scattered, cannot be searched, leaves no permanent record, and gives no reliable way to confirm that the person collecting an item is its real owner.

**FindIt** is a web-based Lost & Found system built for a college campus. Students register, report lost or found items (with an optional photograph and a unique ID or model number), browse verified reports using search and filters, view **possible matches** with a similarity score, and submit **ownership claims**. An **administrator** reviews every new report and every claim before an item is returned, so belongings reach only their real owners.

---

## Key Features
- **Registration & Login** for students and the administrator
- **Report Lost / Report Found** forms with optional photo upload and unique report ID (e.g. `LF-2026-00004`)
- **Browse Items** page with search box and type / category / location filters
- **Possible Matches** page showing a similarity score between lost and found reports (a suggestion only, never final proof of ownership)
- **Claim workflow** with proof of ownership and a status shown in *My Claims* (e.g. *Under Review*)
- **Admin Dashboard** with counts, review of new reports, and claim decisions (*Approve / Request info / Reject*)
- **Privacy rule:** unique ID or serial number is hidden from claimants; resolved reports stay admin-only

---

## Technology Stack
This is a pure software project, so no hardware or pin wiring is required. The table below replaces the hardware pin mapping.

| Layer | Technology | Function |
| :--- | :--- | :--- |
| **Frontend + Server Pages** | `Next.js` | Pages, forms, navigation and admin screens |
| **Authentication & Database** | `Firebase` | User login, reports, claims and notifications |
| **Image Storage** | `Cloudinary` | Hosting of optional item photographs |
| **Hosting / Deployment** | `Vercel` | Builds and serves the Next.js application |
| **Client Device** | Any modern web browser | Used by students, visitors and the administrator |

---

## System Workflow
1. **Register & Report:** user logs in and files a lost or found report.
2. **Admin Review:** administrator verifies the report; it then appears in *Browse Items*.
3. **Match & Claim:** a similarity score is shown and the user submits a claim.
4. **Decision:** administrator approves, requests more information, or rejects; the claim stays *Under Review* until then.

---

## Testing Summary
Seven functional test cases (T1–T7) were run manually on the deployed website using a small set of sample data (login, report listing, browse cards and filters, no-photo placeholder, similarity score, claim status, admin actions). All seven matched the expected result.

---

## Limitations & Future Scope
- Testing was manual and on a small sample; no automated tests yet.
- Similarity matching is basic (a pair with different categories still scored 70%), so every match needs human review.
- Future scope: automated tests, tuned matching, pagination in *Browse Items*, and dated admin decisions.

---

## Team Members (CSE Section B2)
1. **Prashant Pratyush** (B2-39, `2601479`)
2. **Shreyansh Tripathi** (B2-69, `2601981`)
3. **Krishnesh Yadav** (B2-72, `2602092`)
4. **Prakhar Kumar Singh** (B2-37, `2602532`)
5. **Niket Singh** (B2-67, `2602525`)
6. **Rishi Yadav** (B2-06, `2601751`)
7. **Pankaj Chaudhary** (B2-36, `2601433`)

