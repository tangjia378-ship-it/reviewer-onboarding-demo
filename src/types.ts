export type Role = 'applicant' | 'platform' | 'journal';
export type EvidenceStatus = 'missing' | 'declared' | 'pending' | 'verified' | 'conflict' | 'failed';
export type ApplicationStatus = 'draft' | 'pending' | 'reviewing' | 'supplement' | 'approved' | 'rejected';
export type QualificationType = 'none' | 'candidate' | 'formal';
export type Validity = 'active' | 'paused' | 'revoked';
export type ApplicationType = 'initial' | 'upgrade' | 'reapply' | 'fact';
export interface ExpertiseTag { id: string; name: string; category: 'discipline' | 'field' | 'method' }
export interface TagSelection { id: string; evidenceIds: string[]; rationale: string; confirmed: boolean }
export interface AcademicEvidence { id: string; source: string; fact: string; content: string; status: EvidenceStatus; time: string; reason: string; private?: boolean }
export interface AcademicWork { id: string; title: string; type: 'paper' | 'project' | 'practice'; publication: 'published' | 'preprint' | 'accepted' | 'submitted' | 'unknown'; publicationVerified: boolean; ownership: EvidenceStatus; doi: string; authors: string; year: number; source: string; contribution: string; tagIds: string[]; noDoiConfirmed: boolean }
export interface ReviewExperience { id: string; source: string; description: string; status: EvidenceStatus }
export interface AcademicData { name: string; email: string; institution: string; degree: 'doctor' | 'master' | 'student' | 'equivalent' | 'unknown' | 'na'; title: string; stage: string; orcid: string; paths: string[]; evidence: AcademicEvidence[]; works: AcademicWork[]; reviews: ReviewExperience[]; tags: TagSelection[]; freeTags: string; declarations: boolean[]; supplement: string }
export interface Check { value: string; evidenceIds: string[]; reason: string }
export interface Checklist { identity: Check; relevance: Check; contribution: Check; independence: Check; risk: Check }
export interface AuditRecord { id: string; time: string; role: Role; action: string; reason: string; before: string; after: string; evidenceIds: string[] }
export interface ApplicationRevision { id: string; time: string; data: AcademicData }
export interface Application { id: string; applicantId: string; type: ApplicationType; status: ApplicationStatus; data: AcademicData; revisions: ApplicationRevision[]; submittedAt: string; checklist: Checklist; reason: string; gaps: string; requestedFields: string[]; proofRequirement: string; history: AuditRecord[] }
export interface PlatformQualification { type: QualificationType; validity: Validity; reason: string }
export interface CertificationProfile { revision: number; data: AcademicData; confirmedAt: string; conclusion: string; gaps: string }
export interface Applicant { id: string; caseLabel: string; initials: string; headline: string; template: AcademicData; draft: AcademicData; qualification: PlatformQualification; profile?: CertificationProfile; restricted: boolean; restrictionReason: string; restrictionHistory: AuditRecord[]; reviewRisk?: {reason:string; journalId:string; time:string} }
export interface CustomReviewRequirement { id: string; name: string; description: string; proof: string; required: boolean }
export interface JournalRuleSet { acceptCandidate: boolean; degree: 'any' | 'doctor' | 'equivalent'; fields: string[]; minPapers: number; reviewRequired: boolean; custom: CustomReviewRequirement[] }
export interface JournalRuleVersion { version: number; effectiveAt: string; rules: JournalRuleSet }
export interface Journal { id: string; name: string; englishName: string; code: string; description: string; published: JournalRuleVersion[]; draft: JournalRuleSet }
export type RuleResult = 'pass' | 'na' | 'fail' | 'insufficient' | 'manual';
export interface RuleCheck { id: string; label: string; result: RuleResult; detail: string; required: boolean; proof?: string }
export interface SharedProfile { revision: number; name: string; institution: string; degree: AcademicData['degree']; title: string; stage: string; tags: TagSelection[]; evidence: AcademicEvidence[]; works: AcademicWork[]; reviews: ReviewExperience[]; qualificationType: QualificationType }
export interface ConsentRecord { active: boolean; time: string; scopes: string[]; allowUpdates: boolean; revokedAt?: string }
export interface JournalQualification { type: QualificationType; validity: Validity }
export interface JournalApplication { id: string; applicantId: string; journalId: string; type: 'admission' | 'promotion'; status: 'pending' | 'supplement' | 'approved' | 'rejected' | 'withdrawn'; submittedAt: string; ruleVersion: JournalRuleVersion; snapshot: SharedProfile; revisions: {time: string; snapshot: SharedProfile}[]; materials: Record<string,string>; judgments: Record<string, {value: string; reason: string}>; consent: ConsentRecord; qualification: JournalQualification; reason: string; requestedItems: string[]; history: AuditRecord[] }
export interface DemoState { schema: number; role: Role; applicantId: string; journalId: string; applicants: Applicant[]; applications: Application[]; journals: Journal[]; journalApplications: JournalApplication[]; audit: AuditRecord[] }
