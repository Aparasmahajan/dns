# Project Context – SBI DNS Front-End Portal

Last updated: 02-Dec-2026 (02-Dec: MoM wording approved by seniors — LDAP + MFA only (how still to decide, LDAP response awaited), DC/DR manual switch-over not entirely dependent on GSLB; 01-Dec: LDAP + MFA sign-in for everyone, DC/DR equal without LB, LLD issued as SBI-DNS_FMS_LLD_1.0, F5 API reference; full refresh 06-Nov; decisions to 09-Nov; 13-Nov mail pack; 19–20 Nov lab findings, F5 collections, F5 simulator and end-to-end test)

## 1. What this project is

- **Client:** SBI (State Bank of India).
- **OEM / bidder:** F5. SBI is buying F5 BIG-IP DNS (GTM) on VELOS CX410 across DC, DR and AZ.
- **Starlight Data Solutions (us):** builds, delivers and supports the custom **DNS Management Portal** ("front-end solution") required by RFP **Section J (J1–J5)**, as a supplier under F5.
  - The older source docs (proposal v2.0, compliance sheet, email thread) were made under the Azalio name.
  - **Anything we send out goes as Starlight Data Solutions, with no mention of Azalio**, including hidden places such as docx style names and document properties.
- **LB team:** maintains the Bank's load balancers (portal VIPs, GSLB, health checks, TLS, WAF). Outgoing docs call them "LB team". On 27-Oct the user said Starlight maintains the LB.
- **Network Integrator (NI):** the Bank's network partner; receives knowledge transfer along with the Bank.
- The bid went to a reverse auction, and F5 has pushed hard on cost.
- **Current phase (01-Dec-2026): development.** The LLD was issued to Starlight as `docs/old/SBI-DNS_FMS_LLD_1.0.pdf`
  (30-Nov-2026). **Meeting of 01-Dec-2026 (MoM, see §11a)** changed five things: sign-in = Bank LDAP + MFA for every
  user (how MFA works still to decide), DC/DR equal sites with one serving, an F5 API document, and **all DNS record
  types in scope**, and asked for a **portal user guide**. **02-Dec: the seniors approved the MoM wording (§11a).** Sign-in work is **LDAP + MFA only**; *how* is still to decide and the Bank's LDAP response is awaited. The code on `addn` still has the as-built login in the working tree; the 01-Dec LDAP + MFA build is saved as a patch and is the starting point (§7, §9). DC/DR wording is on branch `addn`; all record types are on branch `all` (§8a).
- **Earlier phase (20-Nov-2026):**
  - Requirements are at internal v1.2, issued externally on 13-Nov as **v1.0** (see §4).
  - The first build increment of the portal runs locally in Docker, with **F5 mocked**. The Auditor level was added on 09-Nov.
    On 20-Nov it was rebuilt on the Linux laptop and passed a **55-check end-to-end test** (see §9).
  - A status mail with the requirements, proposal, development timeline and SBOM was drafted on 13-Nov (`mail 13 Nov 2026/`).
  - F5 preparation is ready: Postman collections and curl scripts for BIG-IP and BIG-IQ (with a "Q Questions" folder for the
    lab team), and an **F5 API simulator** (`f5-simulator/`) that the BIG-IP collection passes against.
  - A lab BIG-IP VE exists (see §10a). Next is the real F5 API integration. It waits for the answers to the 4 deciding
    questions (§12), the F5 API documentation, and the lab DNS module being switched on (needed by 2-Dec per the timeline).

## 2. Key people (from email thread)

| Org | Name | Role |
|---|---|---|
| (Azalio in the thread) | Navjeet Singh | Lead on solution / clarifications |
| (Azalio in the thread) | Nitin | – |
| F5 | Abhishek Atkari | Solutions Engineer (current SE for SBI) |
| F5 | Ganesh Borhade | Principal Account Executive |
| F5 | Tanmay Phadke | Manager, Solutions Engineering |
| F5 | Nishant Agnihotri, Harneet Singh Kalra, Shital Gandhi, Bhavya Upadhyay | F5 account team |

The last email in the thread is dated 29-Jul-2026; there has been nothing newer since.

## 3. Folder layout (as on disk, 14-Nov-2026)

The whole `F5/` folder is a **git repo** (4 commits, 05-Nov; everything added since 05-Nov is **not committed** yet, in this repo and in `portal/`). `.gitignore` keeps out secrets (`.env`), `node_modules`, build output and Office lock files.

```
F5/
├── context.md                ← this file (master project notes)
├── requiments.md             Draft request to F5 for API documentation (items A–G, 28 points).
│                             Stack corrected to Java 21 + Spring Boot on 20-Nov-2026.
├── docs/                     Source documents
│   ├── Portal specification.pdf                   RFP extract p.73–76 (H20–H24, I1–I7, J1–J5)
│   ├── SBI-DNS-Revised-Azalio-updated.xlsx        Compliance sheet, whole F5 bid (A–J)
│   ├── RE_ Portal requirement for F5 DNS.eml      Email thread Nov-2025 → 29-Jul-2026
│   │       (attachment: SBI_DNS_Portal_RFP_Queries_and_F5_Confirmations.xlsx)
│   ├── SBI_F5 DNS Project Plan Gantt Chart.png    20-week plan
│   ├── F5-DNS-Portal-Solution-Proposal-v2.0.docx  17-Aug-2026 (Azalio-branded original)
│   ├── …-v2.1(.docx/.pdf, + changes-highlighted)  03-Nov-2026 (files regenerated 04-Nov 11:28)
│   │       ("- Copy.docx" files = older 03-Nov drafts)
│   ├── …-v2.2(.docx/.pdf, + changes-highlighted)  04-Nov-2026 ← AGREED BASELINE (internal number; still has Azalio)
│   ├── F5-DNS-Portal-Requirements-v1.2(.docx/.pdf) 09-Nov-2026 ← CURRENT REQUIREMENTS (internal number): v1.1 +
│   │       Auditor level and the 09-Nov decisions, open point B15
│   ├── F5-DNS-Portal-Requirements-v1.1(.docx/.pdf) 06-Nov-2026: v1.0 + new §14 UAT requirements; Decision log → §15,
│   │       Open points → §16 (new B11–B14)
│   ├── F5-DNS-Portal-Requirements-v1.0(.docx/.pdf) 05-Nov-2026 (old internal v1.0; NOT the v1.0 issued on 13-Nov)
│   └── F5-DNS-Portal-Requirements-v0.1 / v0.2     INTERNAL drafts that show build status: do NOT share
├── mail 13 Nov 2026/         OUTGOING PACK of 13-Nov (Azalio-free, externally numbered, see §4):
│   ├── F5-DNS-Portal-Solution-Proposal-v2.1(.docx/.pdf)   = internal v2.2, de-branded, dated 13-Nov-2026
│   ├── F5-DNS-Portal-Requirements-v1.0(.docx/.pdf)        = internal v1.2, dated 13-Nov-2026
│   ├── F5-DNS-Portal-Development-Timeline-v1.0(.docx/.pdf) 16-Nov → 31-Dec plan, F5-dependent steps in red
│   ├── SBI_SBOM_DNS_Portal(.docx/.pdf)                    SBOM rebuilt with the real dev-build versions (21 pages)
│   └── mail-13-Nov-2026.html                              status mail (copy into Outlook to keep the red highlights)
├── portal/                   The working portal (git submodule, Docker). Remote: github.com/paras-azalio/dns.git
│                             ⚠ the GitHub account name contains "azalio". Code guide in portal/arch/ (16 docs, 10-Nov)
├── static-portal/            Browser-only copy of the portal (React + localStorage); dist/index.html runs offline
├── f5_api/                   F5 API prep (not committed yet)
│   ├── F5-API-Checks.md                       curl checks with expected output (BIG-IP DNS 16.1)
│   ├── f5-api-check.sh                        read-only check script (GET only + token login/logout)
│   ├── api_links.txt                          iControl REST, GTM API, BIG-IQ API, AS3 GSLB, VELOS API, K-articles
│   ├── icontrol-rest-api-user-guide-16-1-0_8528.pdf
│   ├── F5-API-Sequence.md                     step-by-step API guide (login → token → checks → all data → change → clean up)
│   ├── F5-BIGIP-DNS-Lab.postman_collection.json       88 BIG-IP requests by topic (token auto-login)
│   ├── F5-BIGIP-DNS-Sequence.postman_collection.json  BIG-IP sequence for the Runner + "Q Questions" (16 API + 13 by hand)
│   ├── f5-api-sequence.sh                     the same BIG-IP sequence as curl (needs jq)
│   ├── F5-BIGIQ-DNS-Sequence.postman_collection.json  BIG-IQ version (working-config + deploy task) + "Q Questions"
│   │                                         (10 API + 9 by hand); 10 steps marked [verify], no BIG-IQ to test on
│   ├── f5-bigiq-sequence.sh                   the same BIG-IQ sequence as curl
│   └── SBI-api.txt                            lab BIG-IP output (19-Nov). ⚠ Contains the lab admin password: never commit
├── f5-simulator/             F5 BIG-IP DNS API simulator (own git repo, local only; Python stdlib + Docker), 20-Nov:
│                             DC/DR/AZ on https://localhost:8443-8445, sync group on/off, per-site failure injection,
│                             transactions, paging. 13 tests pass; the BIG-IP sequence collection passes (82 requests)
├── dns-portal/docs/          empty now (the old engineering pack lives in the snapshot below)
└── analysis/
    ├── 06-api-integration-handover.md   Handover for the F5 API integration: where things are, decisions,
    │                                    the code seam (DnsProvisioner), 7 design problems, first steps
    ├── 07-portal-security-review.md     Security review of portal/ (06-Nov): 22 findings SEC-01…22. INTERNAL only
    ├── sbom/SBI_SBOM_DNS_Portal.docx     Requirements-stage DRAFT SBOM (versions "to be updated"). The real-version
    │                                    SBOM is in `mail 13 Nov 2026/` (the 06-Nov real-version file was never saved here)
    └── starlight/F5/                     SNAPSHOT of the whole project folder taken 04-Nov 19:18. Holds:
        ├── analysis/01…05-*.md          document review, open questions + sources, UI screen inventory,
        │                                client questionnaire, 05-integration-flow-lld-gaps.md
        ├── analysis/starlight/          LB prerequisites .xlsx + queries .txt (single-node v2.1 version:
        │                                STALE vs v2.2), Flow.md, Flow Design.md
        ├── analysis/sbom/               older SBOM
        └── dns-portal/docs/             old engineering pack (Next.js/NestJS, SSO+MFA): NOT decisions
```

The SBOM template is `Downloads\SBI_SBOM.docx`. The old build scripts (`build_sbom_v22.py`, `build_lb.py`) were in a job tmp folder and are gone.

## 4. Source of truth

- **Proposal v2.2** (04-Nov-2026) is the agreed baseline for all updates since v2.0. Its points need no separate Bank confirmation (decision 05-Nov): one approval, direct Checker/Admin changes, versioning and rollback, and directory users checked at every sign-in.
- **Requirements Specification v1.2** (09-Nov-2026) records all detailed requirements (IDs AUTH, ONB, PAR, DNS, CHG, SCH, VER, RPT, AUD, NFR, UAT) and the open points (section 16).
- **Internal vs external numbers (decision 13-Nov):** the documents are issued to Starlight / F5 / SBI as new versions:
  - internal proposal **v2.2** = external **Solution Proposal v2.1** (13-Nov-2026);
  - internal requirements **v1.2** = external **Requirements Specification v1.0** (13-Nov-2026).
  - The older files in `docs/` with the same numbers (v2.1 of 03-Nov, v1.0 of 05-Nov) are different internal drafts. In anything sent out, cite the external numbers.
- **Stack** = Java 21 + Spring Boot, React (TypeScript), PostgreSQL 16, NGINX, Fluent Bit, on RHEL 9. Don't change the stack anywhere without asking.
  - NestJS/Next.js (in the old pack) is **not** a decision. (`requiments.md` said FastAPI; corrected 20-Nov.)

## 5. RFP requirements in one line each (J1–J5)

- **J1 Functional:** web tool for all DNS tasks; MFA; user/role management; logical grouping (department/app/location); fetch + sync all records from F5; Search/List/Select/Add/Modify/Delete privileges by group; validation (duplicate, CNAME loop, TTL, name/IP); maker-checker workflow with scheduling; workflow finalised with Bank; scalable; dashboards (records per department).
- **J2 Integration:** AD; API automation of DNS changes; ITSM for change + incident.
- **J3 Security:** audit trail to SIEM; patches; non-disruptive patching; backward compatibility; **TLS 1.3+** and encryption at rest; DoS resistance; annual VAPT.
- **J4 Availability:** HA locally and across DCs; failover; **RTO 1 min, RPO 15 min**; critical patches in 72 h.
- **J5 Support:** 24x7 with SLAs; docs/training/KT; 7 years support; all licences; Bank private-cloud VMs.

**Where we deviate or go beyond the RFP:**
- ~~MFA has been removed (J1.2 asks for it), so a deviation is needed.~~ **01-Dec: MFA is back in scope** for every user (Bank LDAP + MFA), so J1.2 will be met and deviation B1 is no longer needed. Until the Bank shares its MFA details (02-Dec), the build has no MFA.
- Versioning, compare and rollback are our own addition, justified under J1.8 / J1.9.
- Direct Checker/Admin changes without approval go beyond the J1.8 maker-checker wording.
- Records are counted per partition, not per department (J1.11; open as RPT-03).

## 6. Architecture (proposal v2.2, changed 01-Dec)

- **02-Dec-2026 (approved MoM item 2): the portal is deployed at both DC and DR, and it must be possible to move the
  traffic from DC to DR (or back) manually, not entirely dependent on the GSLB.** Same build at both sites; only one
  site serves at a time (`SITE_ROLE=Active`). **03-Dec: LB / GSLB is optional** (seniors); it may still be used in normal running; the requirement is
  that an operator can switch sites by hand (site role + DNS / GSLB entry) without relying on GSLB health checks.
- *01-Dec working note (superseded by the approved wording):* "equal sites, irrespective of the LB / no LB needed". The
  approved wording does not remove the GSLB/LB; on 03-Dec it is stated as **optional**, so LB prerequisites apply only if the Bank uses one.
- *Before 01-Dec:* Active-passive: **DC active, DR hot standby**. One portal URL through the global VIP/GSLB.
- Per site: a **local VIP / load balancer, 2 Portal App/API nodes** (stateless, 16 vCPU / 16 GB / 180 GB) and **2 PostgreSQL nodes** (16 vCPU / 32 GB / 500 GB + WAL). DC has the primary and a standby; DR has a replica and a standby.
  - Production total: 4 app + 4 DB + 2 log forwarders, plus an optional Utility/Jump Host per site.
  - UAT: 1–2 app and 1–2 DB nodes.
  - *The 1-node-per-site variant (v2.1, 03-Nov) was **reverted** in v2.2 on 04-Nov.*
- Portal HA/DR Controller (site role, DB promotion, scheduler gating, readiness URL) and an Infrastructure Fencing Adapter (isolates the failed DC through the Bank cloud API before DR promotion). Both are co-deployed, with no extra VMs.
- PostgreSQL HA uses "Patroni or equivalent", with the DCS/witness to be decided in HLD.
- Secrets are kept in the Bank Vault/KMS (or a dedicated Vault). Logs go through Fluent Bit to the SIEM.
- DNS resolution stays on F5 and does not depend on the portal.

## 7. Users, sign-in and access (v2.2 §5.5 + Requirements v1.0)

**Sign-in (approved 02-Dec-2026): LDAP + MFA only; how to do it is still to decide**
- Seniors approved MoM item 1 on 02-Dec: no DB credentials; Bank LDAP + MFA. The Bank's LDAP response is needed (B3)
  and the MFA mechanism is undecided (B16). Docs (user guide 1.0, LLD 1.1) describe LDAP + MFA. Earlier on 02-Dec the
  user had asked to keep the old login; that is superseded for the docs. The code is not yet switched back (see below).

**Code state (02-Dec)**
- The user decided on 02-Dec to keep the **existing login** for now, because there is not enough information on the
  Bank's LDAP and MFA yet. The 01-Dec target (MoM item 1) is unchanged; only its build waits.
- **As built (branch `addn`, commit `4772bb9`):** one sign-in page, user ID + password.
  - Portal accounts are checked first: the Admin (`ADMIN_USERNAME` + `ADMIN_PASSWORD_HASH` bcrypt in `.env`), local
    users and known directory users.
  - The **Bank LDAP directory** is asked only for IDs the portal doesn't know; a first-time directory user gets a
    PENDING profile and the access-request page.
  - **Local users** get a one-time temporary password from the Admin and must change it at first sign-in; any local
    user can change their password from the user menu. Password policy: 12+ characters, upper, lower, digit, special.
  - Lockout: 5 failures → 15 minutes. If LDAP is down, only the Admin and local users can sign in.
- **Parked target (01-Dec, MoM item 1): Bank LDAP + MFA for everyone, no passwords in the portal DB.** Built and tested
  on 01-Dec (two-step `POST /api/auth/login` → `POST /api/auth/mfa`, `MfaProvider` adapter with a mock, migration
  `V5__ldap_mfa_signin.sql`, Admin as a directory ID), then **taken out of the working tree on 02-Dec** and saved as
  `parked/portal-ldap-mfa-signin.patch` (apply on `addn` with `git apply`; full diff incl. docs). Bring it back once the
  Bank confirms the LDAP details (B3) and how MFA works (B16).
- *Older history (03-Nov to 30-Nov):*
- ~~**MFA removed from scope (03-Nov), and no SSO.**~~
- Users sign in with their **numeric employee ID** (e.g. 140122). Still to confirm: that the LDAP uid is the employee ID.
- ~~**One Admin:** defined in protected config (`.env`, preferably from Vault/KMS), stored as a bcrypt hash, not in the DB, and not editable in the UI.~~
- **Sign-in order** (in force again since 02-Dec):
  - Portal accounts are checked first: the Admin, local users and known directory users.
  - The **Bank LDAP directory (LDAPS bind)** is asked only for IDs the portal doesn't know.
  - Directory users are re-checked against LDAP at every sign-in, because Bank passwords are never stored.
  - If LDAP is down, only the Admin and local users can sign in.
- **Local users** get a one-time temporary password from the Admin and must change it at first sign-in (in force again since 02-Dec).
- **Proposed lockout and session values** (to be replaced by the Bank IS policy):
  - Lockout: 5 failed sign-ins lock the account for 15 minutes.
  - Sessions: 30 minutes idle. Server-side session with an HttpOnly, SameSite=Strict, Secure cookie.
  - Permissions are re-read on every request.

**Onboarding**
- A first directory sign-in creates a profile with "Pending access".
- The user then raises an **access request**: department (from a dropdown), access needed, partitions and a reason.
- The Admin grants it as asked, adjusts it, or declines it with a reason. A declined user can ask again.
- The Admin can also look up an ID in the directory and grant access before the first sign-in.
- The directory gives only ID, name and email. **Department** is information only, entered by the user and kept by the portal; the list is set in `DEPARTMENTS` in `.env`.
- Notifications are **in-app only** (counts on the menu and dashboard), with no e-mail.

**Partitions**
- Groups are **F5 BIG-IP partitions**. Every record belongs to exactly one partition.
- The Admin creates, renames and deletes partitions. Names follow the F5 rule: start with a letter; letters, digits and `_ - .`; at most 64 characters.
- A partition that owns records or history can't be deleted.

**Access levels** (the Admin gives each user exactly one):

| | Read | Read + Write | Checker | Admin |
|---|---|---|---|---|
| See records | All partitions | Own partitions | All | All |
| Create / modify / delete | No | Own partitions, needs approval | All, direct | All, direct |
| Approve / reject Write requests | No | No | Yes, not own | Yes, not own |
| Compare versions, roll back | No | No | No | Yes |
| Users, access requests, partitions, audit | No | No | No | Yes |

- A Write request goes to **all Checkers and the Admin**. One approval applies it, and a rejection needs a comment.
- Checker and Admin changes, and Admin rollbacks, are validated and applied directly, and audited as direct changes.

## 8. DNS records, changes, scheduling, versions (Requirements v1.0)

**Scope this phase**
- Mapping types: **one-to-one, one-to-many (2–32 IPs) and PTR**.
- **IPv4 → A, IPv6 → AAAA.** The portal picks the type from the address, and PTR names are generated.
- **Later or undecided:**
  - CNAME, MX, TXT, NS, SRV, and CNAME loop checks.
  - Wide IPs, pools, monitors and topology.
  - Full sync from F5 (J1.5).
  - ITSM.

**Validation**
- FQDN rules; IPs not 0.0.0.0 or 255.255.255.255; no repeated IPs; TTL from 60 to 86,400 (default 3,600).
- Only one active record per name (or per IP for PTR), and one open request per record.
- A record's name can't be changed; delete it and create a new one.

**Execution**
- The portal re-checks that the record is still at the expected version; if not, the change fails safely.
- Each change is applied at DC, DR and AZ, and the **F5 result is stored per site**.
- On failure, the request shows the **F5 error code and message exactly as returned**, per site.
- A failed change creates no version, and a change can never be applied twice.

**Scheduling (decided 05-Nov)**
- **Only modify of existing records and Admin rollbacks can be scheduled.** Create and delete are never scheduled.
- The time must be 1 minute to 90 days ahead; it's shown in the user's time zone and stored in UTC.
- Only the **Active** site runs jobs.
- A stale scheduled change fails safely, and a stale scheduled rollback is **held** for the Admin.

**Versions**
- Records start at v1.0, and each successful change adds 0.1. Each version is a full snapshot that can't be changed.
- A delete creates a final "deleted" version.
- **Admin only:** compare any two versions and roll back, now or scheduled. A rollback creates a new version (1.3 → 1.1 gives 1.4) and can restore deleted records.

**Reports, audit and logs**
- **Dashboard:** totals, queues, applied/failed/scheduled counts, pending users, records per partition, health.
- **Audit trail:** append-only, so the DB refuses changes and deletes. Kept **7 years** in the DB.
- **Log files:** audit, app and access logs as JSON lines with a requestId, rotated. Kept 365 days for audit and 180 days for app and access (CERT-In).
- **Fluent Bit** forwards the logs to the SIEM; the SIEM output is still to be configured.

## 8a. DNS record types and F5 (GTM / load-balancing) configuration (01-Dec-2026)

Full detail with every API call and JSON body: `docs/SBI-DNS_FMS_F5-API-Reference_1.0.pdf`. The code is on portal branch
**`all`** (commit `0469114`, real F5 adapter `BigIpProvisioner`); **merged into `addn` on 08-Dec** (fast-forward); `F5_MODE=mock` stays the default.
**Scope (MoM 01-Dec-2026, item 4): the portal covers all DNS record types and configuration**: A, AAAA, PTR, CNAME,
MX, TXT, NS, SRV. This replaces the earlier "A / AAAA / PTR only, others reserved" (LLD 1.0/1.1 §8.5 still says
"reserved": update in the next LLD). **Merged into `addn` on 08-Dec.** The parked LDAP + MFA patch must renumber its migration to **V6** when applied.

**Record types: what the user enters and the rules**

| Type | Value entered in the portal | Main rules (server-side, `DnsValidator`) |
|---|---|---|
| A | 1 IPv4 (one-to-one) or 2–32 (one-to-many) | No 0.0.0.0 / 255.255.255.255, no duplicates, sorted |
| AAAA | 1 or 2–32 IPv6 | Stored in RFC 5952 canonical form |
| PTR | 1 IPv4 or IPv6 → host name | Key is the address; reverse name `in-addr.arpa` / `ip6.arpa` |
| CNAME | exactly 1 target name | Not to itself; **not at a zone apex** (`DNS_ZONES`, added 08-Dec per F5 K00527862); **CNAME exclusivity** (no other record at that name, and no record added at a CNAME's name); **loop check** and max chain of 16 |
| MX | `preference mail-host`, e.g. `10 mail.bank.example` | Preference 0–65535; up to 32 values |
| TXT | one or more strings | Printable ASCII, ≤255 characters each (split longer text); owner may start with `_` (e.g. `_dmarc`) |
| NS | name servers | 1–13 values |
| SRV | `priority weight port target`, e.g. `10 5 5060 sip1.bank.example` | Each 0–65535; owner must be `_service._proto.domain`; target `.` = service not offered |

All types: lower-case FQDN, no trailing dot, ≤253 characters; TTL 60–86,400 s (default 3,600); one ACTIVE record per type
and key; duplicates refused; up to 32 values. Maker-checker, scheduling, versions and rollback work the same for every type.

**How each type is configured on F5 BIG-IP DNS (per site DC, DR, AZ; F5 partition = portal partition)**

| Types | F5 objects | How the portal writes them |
|---|---|---|
| **A, AAAA, CNAME** (`F5_WIDEIP_TYPES`) | **Wide IP** `/<partition>/<name>` of that type + **one GTM pool** `portal_<type>_<name>`, load-balancing mode **round-robin**, pool TTL = record TTL. A/AAAA pool members = GTM **virtual servers** `ip4_10_1_2_3` / `ip6_<32 hex>` (port 80) on one generic-host GTM **server** `portal_static` (data center `Portal_DC`, both created when missing, in `/Common`). CNAME pool member = a **static target** (the target name) | iControl REST in one **transaction** (`/mgmt/tm/transaction`): POST/PUT pool, POST/PATCH wide IP; delete = wide IP + pool. Then **read back and compare**, then `POST /mgmt/tm/sys/config` save |
| **PTR, MX, TXT, NS, SRV** | **ZoneRunner** (BIND) zone records. ZoneRunner has **no REST API** (F5 K14724629). The zone must already exist | With `F5_ZONERUNNER=true`: `nsupdate` script sent through `/mgmt/tm/util/bash` (base64) to the device's local BIND; read back with `dig`. Needs an **Administrator** account with advanced shell: **SBI IS must approve** |

- **One-to-many** A/AAAA = several pool members; F5 answers round-robin across them (GSLB by F5, not by the portal).
- Wide IPs created outside the portal (pools not named `portal_…`) are reported as "not managed by the portal", never
  overwritten.
- **Execution:** PER_SITE (DR-039/DR-050): every change is written to DC, DR and AZ in turn, each read back; F5 errors are
  shown as returned. A sync group (write one device, verify the others) is a setting for later.
- **Drift check** before a rollback reads every site (MATCH / DRIFT / NOT_CHECKED); DRIFT holds the rollback.
- **Health:** `GET /mgmt/tm/sys/version` at each site (UP / DOWN). Sign-in to F5 with a token (`/mgmt/shared/authn/login`).
- **Still to verify on the real F5** (lab 10.1.1.5, not reachable from this laptop): pool-member formats (static target,
  `server:vs` in `/Common`), the virtual-server port, nsupdate to 127.0.0.1, the three test zones, config save after
  ZoneRunner changes, and the least-privilege role. Run `scripts/test_record_types.py` (branch `all`) on the lab laptop.
- **Tested** 30-Nov against `f5-simulator/` (branch `all`, local only): 133/133 checks, every type at all three sites.
- **Not in scope:** creating/deleting zones (forward or reverse), delegation, auto-PTR for every A record, IPAM/DHCP,
  non-F5 DNS, the Bank's load balancers for the portal itself (LB team).

## 8b. F5 Technical Support answers on the 4 F5 questions (received 08-Dec-2026, engineer Pavani Alluri)

F5 Support says the case is **configuration guidance, not break-fix**, so it is answered on a "reasonable effort" basis
and they point us to **F5 Professional Services** for design review. Treat these as F5 input, **not a written design
approval** (ask Starlight/F5 account team whether PS or the F5 SE will review the design).

| # | Our question | F5 answer (summary) | Impact on the portal |
|---|---|---|---|
| 1 | A / AAAA / CNAME as one Wide IP + one pool per record | **One Wide IP per RR type is the documented approach**; pools cannot mix RR types (CNAME pools are the exception) — K55502976. A Wide IP with no pool member does not show its A record in ZoneRunner — K25650222. **CNAME not allowed at the zone apex** (RFC) — K00527862. **CNAME cannot coexist with other types at the same name; ZoneRunner fails silently**, so the portal must validate before submit — K88044435 | Our model (Wide IP + pool `portal_<type>_<name>`, per type) matches. Verification already reads Wide IPs over REST, not ZoneRunner (keep it so; tell the DNS team Wide IP answers are not visible in ZoneRunner). CNAME exclusivity is already checked on branch `all` (`ChangeRequestService.checkNameRules`) but only against records the portal knows: records made directly on F5 need the inventory import / live check. **Zone-apex check added 08-Dec** (`DNS_ZONES` setting; empty = skipped; real list from the Bank DNS team) |
| 2 | ZoneRunner zones at all three sites? | No need to configure duplicate zones per site **if** the devices are in one **GSLB sync group** with **"Synchronize DNS Zone Files"** on (DNS ›› Settings : GSLB : General): ZoneRunner zones and files sync via iQuery to all peers — K13751, K42021035 | Our execution is PER_SITE (write DC, DR, AZ separately). With sync group + zone-file sync on, writing every site is redundant and can race the sync. **Need from SBI: is there one sync group across DC/DR/AZ, and is zone-file sync on?** If yes → add a SYNC_GROUP mode (write one device, read back the others) — DR-039 / DR-050 |
| 3 | Service-account role, partition access | Administrator and Resource Administrator apply to **all partitions**; other roles can be partition-scoped, but there are **no custom roles for REST users**, and a partition-scoped Manager/Operator **cannot modify some objects in its own partition via REST**. A least-privilege partition-scoped account **may not be achievable**. F5 engineering is checking the **minimum role for ZoneRunner** (ref. User Roles, BIG-IP 21.1.0) | Plan for **Resource Administrator (all partitions)** for Wide IP work; least privilege by partition is not available. Bank IS must accept that. Waiting for F5's minimum role for ZoneRunner |
| 4 | util/bash for ZoneRunner records | **The supported method for ZoneRunner is the GUI**; ZoneRunner Shell (zrsh) is **not supported** — K52904120. Bash for remote-auth users needs the **Administrator** role (full access to everything) — K93916400. Manual zone-file edits need freezing zones and restarting ZoneRunner; a manual shell procedure, not a portal operation — K7032 | Our nsupdate-through-util/bash path (PTR, MX, TXT, NS, SRV) is **not an F5-supported method** and needs a full Administrator account. (We use dynamic update, not file edits or zrsh, but F5 did not endorse it.) **Scope risk for MoM item 4.** Options below |

**Options for the ZoneRunner record types (to decide with seniors / Starlight / SBI IS):**
1. **A / AAAA / CNAME only through the portal** (REST, supported). PTR, MX, TXT, NS, SRV stay with the DNS team in the
   ZoneRunner GUI; the portal could keep them as request + record-keeping only (no push). Simplest and supported.
2. **Move MX and SRV to Wide IPs** — BIG-IP DNS Wide IPs also exist for MX and SRV (and NAPTR) (`/mgmt/tm/gtm/wideip/mx`,
   `/srv`), so they could go over supported REST like A/AAAA/CNAME. **Confirm with F5**; needs adapter changes (today
   `WIDEIP_CAPABLE` = A, AAAA, CNAME). Leaves PTR, TXT, NS on ZoneRunner.
3. **Keep nsupdate via util/bash** only with written SBI IS approval of an Administrator account **and** an explicit
   acceptance that F5 does not support this path. Not recommended without that.
4. *(bigger change)* A separate authoritative master (hidden primary) for PTR/TXT/NS that F5 pulls by zone transfer
   (DNS Express). Supported F5 pattern but a new component; only if the Bank wants all types automated.

## 9. Build status (portal increment 1, as of 05/06-Nov-2026)

**`portal/`** (Docker Compose, http://localhost:8088; DB on localhost:5433)

The local dev versions below are **actual**, not just planned:

| Service | Image / version |
|---|---|
| frontend | NGINX **1.27.5** (`nginx:1.27-alpine`, Alpine 3.21); React 18.3.1, react-router-dom 6.28.0, TypeScript 5.6.3, Vite 5.4.11 (built on `node:22-alpine`) |
| backend | Spring Boot **3.4.1** (Spring 6.2.1, Security 6.4.2, Hibernate 6.6.4, Tomcat 10.1.34, Flyway 10.20.1) on **Temurin 21.0.13+9** (`eclipse-temurin:21-jre`, Ubuntu 26.04.1); built with `maven:3.9.9-eclipse-temurin-21`. App version **0.1.0** |
| db | PostgreSQL **16.15** (`postgres:16-alpine`, Alpine 3.24) |
| ldap | **Mock** Bank directory, `osixia/openldap:1.5.0` (dev only) |
| fluent-bit | `fluent/fluent-bit:3.1.9` (prints only for now) |

**Built:**
- Sign-in, onboarding and access requests, department dropdown, partitions, all 5 access levels (Auditor added 09-Nov, migration V4; not committed yet).
- Maker-checker and direct changes.
- A record (one-to-one / one-to-many) and PTR.
- Scheduling (modify only), versions, compare and rollback, held rollbacks, restoring deleted records.
- Per-site results with mock F5 errors (domains ending `.fail.test` fail at DR).
- Append-only audit, JSON log files, CSRF and security headers, and login rate limiting in NGINX.
- bcrypt with cost 12.

**`addn` after 01-Dec:**
- **02-Dec:** the LDAP + MFA sign-in (built and tested 01-Dec: 26/26 checks, lockout, V4 → V5 migration, browser flow)
  was removed from the working tree and saved as `parked/portal-ldap-mfa-signin.patch`. The working tree is back to the
  committed login; only the **DC/DR wording** (equal sites, no LB; README, `arch/`, `.env.example`, two code comments)
  and a 01/02-Dec decision-log entry in `arch/12` remain as changes. Migrations stay **V1–V4** on `addn`.
- Re-tested 02-Dec on `dnsportal-addn` (http://localhost:8090, fresh DB): Admin (CONFIG), 140122 / 140123 (LOCAL sample
  users), first-time LDAP user 140124 → PENDING, wrong password → 401.
- **08-Dec: branch `all` merged into `addn`** (fast-forward; migrations V1–V5, V5 = `V5__more_record_types.sql`). The
  parked LDAP + MFA patch must renumber its migration to **V6** when it is applied.

**Not built yet:**
- Real F5 integration (behind the `DnsProvisioner` interface; `MockF5Provisioner` today).
- **IPv6/AAAA**: the DB allows only A and PTR.
- Moving a record to another partition.
- Live drift check from F5.
- ITSM and F5 sync.
- Other record types (built on branch `all`, waiting for written scope confirmation).
- LDAP + MFA sign-in (parked patch; needs the Bank's LDAP and MFA details); SSO is still not planned.

**Test data** (`SAMPLE_DATA=true`, local only):
- Users: `admin` (the CONFIG Admin; password = whatever `ADMIN_PASSWORD_HASH` in the local `.env` was made from — the 02-Dec test reset it, so regenerate it with `hash-password`); 140122 Pravez and 140123 Abhash (LOCAL, R+W, password from `SAMPLE_DATA_PASSWORD`, `12345677` locally); mock LDAP users (password `12345677`): 140124 Anoop Tiwari and 140125 Rahul KP (to be granted Checker); 140126 Paras Mahajan (raises an access request).
- Partitions: Internet_Banking, Core_Banking, UPI_Payments.

**Tests and other code**
- **End-to-end test, 20-Nov-2026 (Linux laptop, Docker Desktop): 55 of 55 checks passed** through NGINX on http://localhost:8088,
  with Java 21.0.13, PostgreSQL 16.16, migrations V1–V4, sample data and the mock LDAP. Covered: front door (headers, CSRF,
  401), onboarding (directory grant, first LDAP sign-in → access request → grant), maker-checker, direct Checker change,
  mock F5 failure at DR, scheduling rules, reject with comment, Admin rollback (v1.1 → v1.0 gives v1.2), Auditor and Read
  limits, lockout and unlock, dashboard, audit events, append-only audit table, `audit.log`, logout. The UI was also checked
  in the browser. The local `portal/.env` (git-ignored) was created from `.env.example` for this run.
- Portal API tests are **not in the repo** yet; the 20-Nov end-to-end script was run from a scratch folder and could be added.
- `static-portal/` has the same rules ported to TypeScript in `src/mock/`. `npm test` runs 85 checks (all passing on 12-Nov, Auditor included). It's tracked in the workspace repo.
- **Code guide:** `portal/arch/` (10-Nov) documents the code; `arch/12-decisions-and-gaps.md` lists the gaps G1–G11 against the requirements. `portal/README.md` is behind the code (no Auditor).
- **Git (12-Nov):** on GitHub, PR #1 merged `addn` into `dev` only up to `f4f72d5`; the department-dropdown commit `f37c6ad` is not on `dev`, and `main` is still `b679329`.
- **Security review** (`analysis/07-portal-security-review.md`, 06-Nov, internal): no SQL injection / XSS / CSRF / IDOR found; 22 findings. SEC-01/02/03 (no MFA, Admin in `.env`, direct changes) were kept by decision on 09-Nov; SEC-14 is partly fixed by the Auditor level; the rest are open.
- **F5 integration design problems** (handover §5):
  - no F5 calls inside a DB transaction;
  - no double apply;
  - partial failure across sites;
  - mapping records to F5 objects;
  - drift and sync;
  - a least-privilege API account;
  - errors passed through unchanged.

## 10. Bank answers (04-Nov-2026)

- **Directory:** LDAP (LDAPS bind). The URL, base DN, filter, service account, attributes and test users are still to be received.
- **F5 UAT (BIG-IP VE):** access comes **after** F5 shares the API docs.
- **ITSM:** **on hold** at the Bank. Build behind a feature flag with a mock.
- **Sample DNS data:** the user will try to provide it.
- **Groups:** no Bank list is needed; the Admin creates partitions in the portal.
- **DNS form rules:** to be asked with the F5 API docs. **SIEM format:** to be asked.
- **F5 API documentation request:** mailed. Still missing from it: ZoneRunner/standard records including PTR, sync-group behaviour, transactions, save-config, BIG-IQ vs BIG-IP, VELOS F5OS health, API user role, TLS, limits and version.

## 10a. Lab BIG-IP (from `f5_api/SBI-api.txt`, 19-Nov-2026)

A separate laptop (address 10.1.1.1) reaches a lab F5 at **10.1.1.5**. What its API answered:
- **BIG-IP, not BIG-IQ:** BIG-IP Virtual Edition **21.1.0.1** (build 0.0.26), **trial** licence, standalone (no device
  group, no BIG-IQ). The checks guide was written for 16.1, so compare against 21.1.
- **The DNS (GTM) module is not provisioned** (`gtm=none`, only `ltm` on), although DNS is licensed. Until an admin
  switches it on, every `/mgmt/tm/gtm/...` call fails.
- Token login works (provider `tmos`, token lifetime **1200 s**). Basic auth is also on.
- Partitions: `Common`, `Client_01`, `External_User`, `Internal_User` (the lab is shared with others).
- ⚠ The file contains the lab **admin password** in plain text: never commit or mail it; change the password if the lab
  is shared.
- Lab questions (DNS module, shared partitions, API user, a second VE for sync, BIG-IQ, laptop tools) are in the
  "Q Questions" folder of both sequence collections.

## 11. Decision log

| Date | Decision |
|---|---|
| 27-Oct | F5 logo in the UI for now; deliverables kept as local files |
| 29-Oct | Outgoing docs as Starlight Data Solutions, no Azalio; LB docs address the "LB team" and have no Owner column |
| 03-Nov | Portal accounts first, then Bank LDAP; no SSO; **MFA removed** (deviation needed) |
| 03-Nov | One config-defined Admin, hash only, not editable in the UI |
| 04-Nov | v2.2 permission model; Admin changes and rollbacks direct; F5 errors shown raw per site |
| 04-Nov | Groups = F5 partitions, created by the Admin; directory is LDAP; ITSM on hold |
| 04-Nov | Sign-in with numeric employee ID; Admin can pre-grant by ID lookup; logs as JSON files |
| 04-Nov | v2.2 reverts to 2 app nodes per site + local VIP |
| 05-Nov | Department entered by the user in the access request (the directory doesn't provide it) |
| 05-Nov | Only modify and Admin rollback can be scheduled; IPv4 → A, IPv6 → AAAA; in-app notifications only |
| 05-Nov | v2.2 is the agreed baseline; stack Java/Spring Boot + React |
| 06-Nov | **SBI reply on the SBOM:** "The timeline mentioned as Draft. We understand that this is final SBOM, and there is no change at the initial deployment. We recommend an enterprise version for software to be deployed for the project." So the versions are frozen for the initial deployment, and enterprise editions are expected (open point B11) |
| 06-Nov | UAT requirements added as Requirements v1.1 §14 (environment, software versions/editions, integrations and test data, test scope, entry/exit criteria, roles/timeline) |
| 09-Nov | **No MFA** stays (the security review's "High" rating is noted; deviation B1 is for the Bank to accept) |
| 09-Nov | **Admin stays in `.env`** (bcrypt hash) in every environment, including UAT and production |
| 09-Nov | **Checker and Admin change records directly**, no second approval (as in v2.2) |
| 09-Nov | **New Auditor access level**: view only across all partitions (records, versions incl. compare, change requests), plus the audit trail, users and access requests (view only); cannot change, approve or administer anything. Built in `portal/` (DB migration V4) and `static-portal/` |
| 09-Nov | **Partitions and departments will be made from the F5 API result.** Until then the Admin creates the departments (written in Requirements v1.2; the code still uses the `DEPARTMENTS` list in `.env`) |
| 09-Nov | **Two portal app nodes each at DC and DR** (v2.2) |
| 09-Nov | **F5 API credentials in `.env` for now**; where DB/LDAP/F5 credentials live in UAT/production is open (NFR-SEC-03, B15) |
| 09-Nov | **IPv6/AAAA** stays a requirement; the build (IPv4 only today) adds it together with the F5 integration |
| 09-Nov | Requirements **v1.2** issued (`docs/old/F5-DNS-Portal-Requirements-v1.2.docx/.pdf`): the decisions above; v1.1 kept unchanged |
| 13-Nov | **Documents issued as new versions:** internal proposal v2.2 → external **Solution Proposal v2.1**, internal requirements v1.2 → external **Requirements v1.0**, both dated 13-Nov-2026 and cleaned of every Azalio trace. Kept in `mail 13 Nov 2026/`; the originals in `docs/` are unchanged |
| 13-Nov | **Status mail** drafted: progress, weekly plan, next steps; asks Starlight for the F5 API documentation, the record-management method and one unit-testing environment (test F5 GTM) to test the F5 API; asks SBI (once development is done) for a RHEL 9 test server and the prototype requirements. Attachments: requirements v1.0, proposal v2.1, SBOM (and optionally the timeline). Asks the recipient to approve the documents or say what to change |
| 13-Nov | **Development timeline v1.0** (tentative): DB design 16-Nov → back end → front end → unit tests (to 2-Dec) → **F5 API setup needed by 2-Dec** → F5 integration 3–15 Dec → SIT 16–21 Dec → test-server deployment 22–23 Dec → working prototype **31-Dec-2026**. A late F5 setup moves steps 7–13 by the same delay |
| 13-Nov | **SBOM rebuilt** with the real dev-build versions (see §13) |
| 19-Nov | **Two F5 paths prepared, only one will be used:** BIG-IP direct (iControl REST `/mgmt/tm/...`) or through BIG-IQ (`/mgmt/cm/dns/working-config` + deploy task). If a BIG-IQ manages SBI's devices, the portal must go through BIG-IQ only; otherwise BIG-IP direct. Check any address with `GET /mgmt/shared/identified-devices/config/device-info` (`product`) |
| 19-Nov | **Sync behaviour (user input, verbal, to confirm in writing):** a one-to-one record is changed on one device and syncs to the others; a one-to-many record must be configured at each site |
| 20-Nov | **F5 API simulator** built as a separate project (`f5-simulator/`), for developing and testing the F5 integration without a real BIG-IP |
| 20-Nov | `requiments.md`: backend corrected from "Python FastAPI" to **Java 21 + Spring Boot** |
| 30-Nov | LLD issued to Starlight as **`docs/old/SBI-DNS_FMS_LLD_1.0.pdf`** (v1.0, 30-11-2026, prepared by Paras Mahajan, reviewer Dravin Singh; condensed from internal LLD v1.1) |
| 01-Dec | **Target: no sign-in through the portal DB: every user (Admin included) signs in with Bank LDAP + MFA.** MFA mechanism unknown → adapter with a mock until the Bank shares it. Reverses 03-Nov / 09-Nov "no MFA" and "Admin hash in `.env`" (MoM 01-Dec item 1; **how the MFA logic works is still to decide**) |
| 02-Dec (earlier, superseded same day) | ~~Sign-in stays as built for now~~ (portal password + Bank LDAP, local users, Admin hash in `.env`) because the Bank's LDAP and MFA details are not known. The 01-Dec LDAP + MFA code is parked as `parked/portal-ldap-mfa-signin.patch`; the target is unchanged |
| 01-Dec | ~~DC and DR are equal and independent of the load balancer~~ (reworded 02-Dec) |
| 08-Dec | **F5 Support answered the 4 F5 questions** (§8b): Wide IP per RR type confirmed; CNAME apex + coexistence must be validated by the portal; ZoneRunner zones sync via GSLB sync group + "Synchronize DNS Zone Files"; no partition-scoped least-privilege REST role (Resource Admin / Admin); **ZoneRunner is supported only via GUI**, util/bash needs full Administrator. F5 Support redirects design review to F5 Professional Services. Not a written approval |
| 03-Dec | DC/DR wording for documents (from seniors): **LB / GSLB optional**; traffic movable DC↔DR manually. LLD 1.1 updated; mail to Starlight drafted (`mail 3 Dec 2026/`: LLD 1.1 + highlighted, F5 API reference for confirmation, user guide 1.0 without screenshots) |
| 02-Dec | **Approved MoM wording (seniors):** (1) LDAP + MFA sign-in, no DB credentials; LDAP response from the Bank needed; how MFA works still to decide. The user guide stays on LDAP + MFA (1.0); the as-built-login guide 1.1 is withdrawn to `docs/old/`. (2) App at DC and DR; traffic can be moved DC↔DR **manually, not entirely dependent on GSLB** (GSLB/LB still in the picture) |
| 01-Dec | **All DNS record types in scope** (TXT, CNAME and the rest: A, AAAA, PTR, CNAME, MX, TXT, NS, SRV) (MoM 01-Dec item 4). Built on branch `all`; to be merged into `addn` |
| 01-Dec | **Development phase:** the LLD principle "open items stay open in code… never invents a third behaviour" is dropped from the LLD |
| 01-Dec | **F5 API reference** written (`docs/SBI-DNS_FMS_F5-API-Reference_1.0`): every iControl REST call the portal makes (from the adapter on branch `all`); asked for in MoM 01-Dec item 3 |
| 01-Dec | "Reverse zone automation beyond record-level operations" (LLD scope, out of scope) = the portal manages **PTR records** inside existing reverse zones, but does not create/delete reverse zones, delegate them, or auto-create PTRs for every A record |

## 11a. Meeting of 01-Dec-2026 (MoM)

| # | Topic | Minute | Status in our work |
|---|---|---|---|
| 1 | User sign-in and authentication | Remove DB credentials; login by **LDAP and MFA**. **LDAP response from the Bank needed** | Approved 02-Dec. Work is on LDAP + MFA only; how MFA works is still to decide (B16), LDAP details awaited (B3). 01-Dec build (two-step sign-in, `MfaProvider` adapter with a mock) saved as `parked/portal-ldap-mfa-signin.patch`; the `addn` working tree still has the old login |
| 2 | DC / DR deployment | App deployed at **both DC and DR**; traffic can be moved **DC → DR (or back) manually**, **not entirely dependent on the GSLB** | Approved 02-Dec. Code: `SITE_ROLE=Active` decides the serving site; switch-over is an operator step. Portal docs and LLD 1.1 still say "no LB needed": reword |
| 3 | F5 API document | API document required | Done: `docs/SBI-DNS_FMS_F5-API-Reference_1.0.docx/.pdf` (01-Dec) |
| 4 | DNS records | Portal will cover **all DNS configs** (TXT, CNAME, etc.) | Built and simulator-tested on portal branch `all` (§8a). To do: merge `all` into `addn`; LLD §8.5 still says "reserved" |
| 5 | Portal guide | **Add one portal guide document** | Done: `docs/SBI-DNS_FMS_Portal-User-Guide_1.0.docx/.pdf` (24 pages, LDAP + MFA sign-in, MFA described generically). The 1.1 with the old login is withdrawn to `docs/old/` (02-Dec) |

## 12. Open points (Requirements v1.2 §16)

**For the Bank (via F5)**
- ~~**B1:** MFA deviation.~~ Closed 01-Dec (MFA in scope). New: **the Bank's MFA product, API and enrolment** (needed for the real adapter).
- **B2:** lockout, session and local password policy (password rules move to the Bank directory once LDAP + MFA is built).
- **B3:** LDAP details, and whether uid = employee ID.
- **B4:** ITSM product, API and depth. Does an ITSM approval also gate execution? Proposed: ticket and status only.
- **B5:** form fields and object scope. ~~Further record types~~: decided 01-Dec, all types in scope.
- **B16 (new 01-Dec):** how the MFA logic works (product, API, enrolment, fallback if MFA is down) — open per MoM item 1. Blocks the parked LDAP + MFA sign-in (02-Dec).
- **B17 (new 08-Dec):** Is there one GSLB sync group across DC/DR/AZ with "Synchronize DNS Zone Files" on? (decides PER_SITE vs SYNC_GROUP execution, §8b)
- **B18 (new 08-Dec):** How to handle PTR/MX/TXT/NS/SRV now that F5 says ZoneRunner is GUI-only (options §8b); SBI IS view on a Resource Administrator (all partitions) and/or Administrator service account. F5 still to give the minimum role for ZoneRunner.
- **B6:** volumes (compliance E1: up to 500 zones × 1 lakh records) and sample data.
- **B7:** SIEM product, format, transport and log retention.
- **B8:** RTO for one server vs the whole DC; TLS 1.3 deviation (the F5 management API is TLS 1.2 only; compliance J3.5 = N).
- **B9:** reports; records per department vs per partition.
- **B10:** branding (F5 logo for now).
- **B11:** enterprise editions: which components move to a paid edition and who provides the licences; then re-issue the SBOM as final.
- **B12:** UAT environment (site, VMs, network, URL, certificate, start date).
- **B13:** UAT integrations and data (LDAP test users, test SIEM, Vault/KMS, sample DNS data, HA rehearsal, VAPT on UAT).
- **B14:** UAT test cases, defect severity, acceptance criteria and sign-off.
- **B15:** where the DB, LDAP and F5 credentials are kept in UAT and production (Vault/KMS or `.env`).

**For F5**
- **F1:** REST API documentation.
  - ⚠ **13-Nov finding, F5 article K14724629:** iControl REST does **not** support managing ZoneRunner (BIND), on any BIG-IP DNS version. If SBI's A/AAAA/PTR records live in ZoneRunner zones, the portal can't change them through REST. F5 must confirm the supported method (Wide IPs through the GTM API, DNS Express + zone transfer, or DNS dynamic update with TSIG). Asked in the 13-Nov mail.
  - The 5 my.f5.com K-articles in `f5_api/api_links.txt` do open (they load with JavaScript): K16153652 REST components by product, K45508216 REST table of contents, K14724629 ZoneRunner not supported, K000152849 VELOS interface state via F5OS-C API, K000092968 F5OS REST parameters from the CLI. `F5-API-Checks.md` Appendix C saying they couldn't be read is outdated.
- **F2:** BIG-IQ CM or direct BIG-IP (iControl REST). Deciding question: does SBI already manage these BIG-IP DNS devices with BIG-IQ? If yes, go through BIG-IQ (direct changes would leave BIG-IQ out of date); if not, BIG-IP direct.
- **Sync behaviour (user input, 19-Nov, verbal, to confirm in writing):** a **one-to-one** record (one IP) is changed on **one** device and syncs to the others automatically; a **one-to-many** record (several IPs) must be configured on **each** site (DC, DR and AZ). Open: why multi-IP is per site (different IPs per site? site-local servers/pools?), which device takes single-IP changes, and how the portal confirms the sync reached DR and AZ.
- **F3:** how partitions apply to DNS objects.
- **F4:** reading live configuration (drift and sync).
- **F5:** UAT BIG-IP VE and a least-privilege API account.

**Design points to confirm**
- **D1:** can the approving Checker cancel a scheduled update? Proposed: only the maker.
- **D2:** should a schedule lock the record (proposed: no), and what happens to a late approval (proposed: refuse)?
- **D3:** suggest partitions from the department?
- **D4:** extra session controls.

All 12 SBI queries and 12 F5 internal confirmations in the 29-Jul-2026 workbook are still **Open**; no replies have been recorded.

## 13. Deliverables status

| Deliverable | Where | Status |
|---|---|---|
| SBOM (Bank format) | `mail 13 Nov 2026/SBI_SBOM_DNS_Portal.docx/.pdf` | **Rebuilt 13-Nov** (the 06-Nov real-version file was never saved; `analysis/sbom/` holds only the requirements-stage draft). 21 pages, 10 components with real dev-build versions: Portal 0.1.0, React 18.3.1, Spring Boot 3.4.1, Temurin 21.0.13+9, PostgreSQL 16.15, NGINX 1.27.5, Fluent Bit 3.1.9; Patroni, Vault/KMS, RHEL 9 planned. JAR SHA-256 `cc5b992a…b88`. Annex A = 76 back-end Java libraries with licences; Annex B = 10 front-end runtime packages. Release and EOL dates checked 13-Nov (Spring Boot 3.4 OSS support ended 31-Dec-2025, commercial ends 31-Dec-2026; NGINX 1.27 ended 24-Jun-2025; Fluent Bit 3.1 ended 12-Feb-2025; PostgreSQL 16.16 out 12-Nov-2026; Temurin 21 supported to 31-Dec-2029). Lists known CVEs (Spring Security CVE-2025-22228, Tomcat CVE-2025-24813, Logback CVE-2024-12798/12801, pgjdbc CVE-2025-49146, react-router-dom 6.28.0 advisories). **No full vulnerability scan yet; container image digests missing** (Docker didn't start) |
| High-Level Design | `docs/old/F5-DNS-Portal-HLD-v1.0.docx/.pdf` | 23-Nov, v1.0, 25 pages. Follows Proposal v2.1 Figures 1–4 (redrawn; section 17 lists matches and updates; Appendix B reproduces the proposal figures). Deployment, logical layers, lifecycle, integrations, security, HA/DR failover sequence, RACI, decision register D1–D10. The internal `docs/old/…-v2.1` and the external v2.1 have byte-identical figures |
| LLD as issued | `docs/old/SBI-DNS_FMS_LLD_1.0.pdf` (Word source with the user, not in the repo) | 30-Nov, v1.0, 33 pages, issued to Starlight. Kept unchanged |
| LLD v1.1 | `docs/SBI-DNS_FMS_LLD_1.1.pdf` | **01-Dec**, edited in the PDF (no Word source): LDAP + MFA sign-in (matches the approved 02-Dec MoM; **03-Dec: DC/DR reworded** in §5 para, version row and the highlighted summary to "manual DC/DR switch, not entirely dependent on GSLB; GSLB / LB optional"; sent to Starlight in `mail 3 Dec 2026/`), DC/DR equal without LB, §4.1 "open items stay open in code" removed, migrations renumbered (V5 = LDAP+MFA), Figures 1, 3, 6 redrawn, version row 1.1 added, "Mahajn" typo fixed. Not issued yet |
| LLD v1.1 highlighted | `docs/SBI-DNS_FMS_LLD_1.1-changes-highlighted.pdf` | 01-Dec, 34 pages: v1.1 with a change-summary page (p.2); yellow = changed, green = added, red struck-through = deleted, yellow frame = redrawn figure |
| F5 API reference | `docs/SBI-DNS_FMS_F5-API-Reference_1.0.docx/.pdf` | 01-Dec, v1.0: every F5 iControl REST call the portal makes (adapter on branch `all`) |
| Low-Level Design | `docs/old/F5-DNS-Portal-LLD-v1.0.docx/.pdf` | 23-Nov, v1.0, 33 pages, 9 diagrams. Describes the built portal (from the code, 0.1.0, V1–V4) and the planned F5 integration design; cites the external Proposal v2.1 / Requirements v1.0; no Azalio. Draft for review |
| Development timeline | `mail 13 Nov 2026/F5-DNS-Portal-Development-Timeline-v1.0` | 13-Nov, tentative, 16-Nov → 31-Dec-2026 (see decision log) |
| Status mail | `mail 13 Nov 2026/mail-13-Nov-2026.html` | 13-Nov draft; the user's final text is in chat, the HTML still has the timeline section |
| Security review | `analysis/07-portal-security-review.md` | 06-Nov, internal only; don't push it to a public repo |
| LB prerequisites + queries | snapshot `analysis/starlight/F5/analysis/starlight/` | ⚠ **Stale** (single-node v2.1). Optional since 03-Dec (LB / GSLB optional, manual DC↔DR switch). Update only if the Bank uses an LB |
| Requirements Specification | `docs/old/…-v1.2` (internal) = `mail 13 Nov 2026/…-v1.0` (external) | Current; v0.1/v0.2 are internal only |
| Proposal | `docs/old/…-v2.2` (internal) = `mail 13 Nov 2026/…-v2.1` (external, Azalio-free) | Baseline; see the document issues below |
| F5 API request | `requiments.md` | Mailed (per 04-Nov notes); local file corrected to Java/Spring Boot on 20-Nov |
| Client questionnaire, UI inventory, open questions | snapshot `analysis/starlight/F5/analysis/01–05` | From 27–29 Oct; partly superseded by Requirements v1.0 |

## 14. Known document issues

- The proposal still cites old **K1–K5** numbering (12 times); the RFP now uses **J1–J5**.
- The proposal says "TLS 1.3"; the compliance sheet says TLS 1.2 max for the F5 management API.
- The compliance sheet is missing **J4.3** (RTO/RPO) and **J4.4** (72-hour patching).
- The proposal recommends a quorum/witness but sizes none.
- **Internal v2.1/v2.2 in `docs/` still contain Azalio** (visible: the HA/DR "Azalio Portal HA/DR orchestration" sentence and the RACI column header; hidden: style names "Azalio Section/Subsection" and author "Azalio Technologies"). **Fixed in the external v2.1 of 13-Nov** (`mail 13 Nov 2026/`): "The portal HA/DR orchestration…", RACI header "Starlight Data Solutions", styles renamed "Portal Section/Subsection", author Starlight. Always send the external file.
- v2.2 Figure 4 shows only the maker → approval path, not the direct Checker/Admin path. The figures still say Requester/Approver/Admin.
- Requirements v1.0 says "Read + Write"; v2.2 says "Write (maker)". They mean the same.

## 15. Gantt (20 weeks, start date not fixed)

Planning W1–W4 · Design W3–W7 (sign-off end W6) · Build/Integration W6–W14 · Test/UAT W13–W19 · Cutover W19 · Go-live W20.

## 16. Next steps

- [ ] **02-Dec:** commit the DC/DR doc wording on portal `addn` and the workspace docs (user guide 1.1, context).
  Stop the test stack: `docker compose -p dnsportal-addn down -v`. Set your own Admin password in the local `.env`.
- [ ] **03-Dec:** nothing has been tested on a BIG-IP yet. Test the F5 calls on a **lab BIG-IP first**; lab access comes **from F5 via Starlight** (asked in the 03-Dec mail). Then the Bank's devices (21.1.0.4) at DC, DR, AZ.
- [ ] Ask the Bank (via Starlight) for the LDAP details (B3), the MFA product, its API and how users enrol (B16).
- [ ] Decide how LDAP + MFA works (B16); then re-apply `parked/portal-ldap-mfa-signin.patch` on `addn` as the base and build the real `MfaProvider`.
- [ ] LLD 1.1 and portal `arch/` docs: reword DC/DR from "no LB needed" to "manual switch-over, not entirely dependent on GSLB" (approved MoM item 2).
- [ ] Merge portal branch `all` (all record types + real F5 adapter) into `addn` (MoM item 4); renumber its V5 → V6; re-run the record-type test against the simulator, then the lab F5.
- [x] 08-Dec: merged branch `all` into `addn` (fast-forward, now V1–V5 with `V5__more_record_types`), added the CNAME zone-apex check (`DNS_ZONES`), restored the F5 simulator's CNAME pool + util/bash support (lost since 30-Nov, replayed from the transcript); record-type test 133/133 on the simulator.
- [ ] **08-Dec F5 answers (§8b):** get the Bank's zone list for `DNS_ZONES`; ask SBI for sync group + zone-file sync (B17); decide the ZoneRunner option (B18); ask F5 whether MX/SRV Wide IPs are acceptable; ask Starlight/F5 account team about F5 PS / SE design review; update the F5 API reference (v1.1) §6–7 with the answers and K-articles.
- [ ] Next LLD: §8.5 "reserved" types → all types in scope (MoM item 4).

- [ ] Send the 13-Nov status mail with the external Requirements v1.0, Proposal v2.1 and SBOM (and the timeline if wanted); follow up for approval of the documents.
- [ ] Get from F5 (via Starlight): the API docs, the supported method for A/AAAA/PTR records (ZoneRunner is not REST-managed), and a test F5 GTM with a least-privilege API account by **2-Dec** (timeline dependency).
- [x] Fixed "FastAPI" → Java/Spring Boot in `requiments.md` (20-Nov).
- [ ] Chase F5 for the API docs and UAT BIG-IP VE. `requiments.md` can now be sent.
- [ ] **Lab:** get the DNS (GTM) module switched on, then have the lab team run the "Q Questions" folder of the BIG-IP
  sequence collection and send back the Q.99 table. Change the lab admin password if `SBI-api.txt` was shared.
- [ ] Get answers to the 4 deciding questions (§12: which F5 objects hold SBI's records; BIG-IQ or not; per-site IPs for
  one-to-many; which device takes synced changes and how the sync is confirmed).
- [ ] Build the F5 integration against `f5-simulator/` first (sync on/off and failure at one site), then the lab BIG-IP.
- [ ] Add the 20-Nov end-to-end script to the portal repo as its first API test; give `f5-simulator/` a remote.
- [ ] Departments screen for the Admin (decision 09-Nov; gap G1), which needs no outside input.
- [x] Portal tested end to end on the Linux laptop, 55/55 (20-Nov).
- [x] F5 API simulator built and tested (20-Nov).
- [x] Postman collections and curl scripts for BIG-IP and BIG-IQ, with the lab questions (19–20 Nov).
- [ ] Commit the uncommitted work in the workspace (`context.md`, `requiments.md`, `analysis/06…`, `f5_api/` except
  `SBI-api.txt`, `docx/`, `mail 13 Nov 2026/`, portal pointer). The portal's Auditor/`arch/` work is committed
  (`4772bb9`). Keep `analysis/07-portal-security-review.md` out until the GitHub repo is known to be private.
- [ ] Update `portal/README.md` for the Auditor level and migrations V3–V4.
- [ ] SBOM: add container image digests and a full vulnerability scan (Trivy / OWASP Dependency-Check) once Docker is running; note that HashiCorp Vault is **not open source** (Business Source License since Aug-2023; OpenBao is the MPL-2.0 open-source fork) if a dedicated Vault is chosen (B15).
- [ ] F5 integration (handover §5–7): execution state machine, per-site idempotency, and `F5Provisioner` behind `F5_MODE`.
- [ ] Build IPv6 / AAAA (DNS-02) before the F5 mapping; add portal API tests to the repo.
- [ ] ~~Update the LB prerequisites and queries for v2.2 (local VIP + 2 nodes per site), then mail the LB team.~~ Optional (03-Dec: LB / GSLB optional); update only if the Bank puts the portal behind one.
- [x] SBOM filled with the real dev-build versions (06-Nov; file lost, rebuilt 13-Nov in `mail 13 Nov 2026/`).
- [x] Proposal and requirements de-branded and issued as external v2.1 / v1.0 (13-Nov).
- [x] Development timeline v1.0 written (13-Nov).
- [ ] Before UAT: upgrade Spring Boot to a supported line and NGINX to a maintained branch; review Fluent Bit; pin `postgres:16-alpine` to an exact version; run a vulnerability scan (Trivy / OWASP Dependency-Check) and add the results to the SBOM.
- [ ] Clean the remaining Azalio traces: the GitHub account name in the `portal` remote (the documents are clean in the external pack).
- [ ] Send the Bank open points B1–B14 (via F5) and the F5 points F1–F5. B11–B14 are new in v1.1: enterprise editions and licences, UAT environment, UAT integrations/data, UAT acceptance.
- [ ] ⚠ **Before SBI freezes the SBOM:** the SBOM SBI calls "final" was the dev-build draft, with Spring Boot 3.4.1 (OSS support ended) and NGINX 1.27.5 (unmaintained branch), no vulnerability scan, and Patroni/Vault/RHEL minor not fixed. Agree the final versions and editions (B11), then re-issue the SBOM as final.
- [ ] Remove the `5433` DB port and `SAMPLE_DATA` for UAT/production; set `COOKIE_SECURE=true`; secrets go in Vault/KMS.
