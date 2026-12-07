/** v1 wire types for implemented backend modules. URLs are relative to the app origin. */
export type UUID = string;
export type ISODateTime = string;

export interface ApiError { error: string }
export interface Page<T> { count: number; limit: number; offset: number; results: T[] }

export type AccountStatus = 'pending_verification' | 'active' | 'suspended';
export type AccountRole = 'student' | 'moderator' | 'admin';
export interface Account { id: UUID; email: string; status: AccountStatus }
export interface CurrentAccount extends Account { roles: AccountRole[] }
export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  expires_in: number;
}
export interface CredentialsInput { email: string; password: string }
export interface RegistrationInput extends CredentialsInput { display_name: string }

export interface AcademicRef { id: UUID; code: string; name: string }
export interface University extends AcademicRef { is_active: boolean }
export interface Discipline extends AcademicRef { is_active: boolean }
export interface Subject { id: UUID; slug: string; name: string; is_active: boolean }
export interface Department extends AcademicRef {
  is_active: boolean;
  university: AcademicRef;
  discipline: AcademicRef;
}
export interface Course extends AcademicRef {
  is_active: boolean;
  department: AcademicRef;
  subject: Pick<Subject, 'id' | 'slug' | 'name'>;
  university: AcademicRef;
}

export interface ProfilePrivacy {
  show_avatar: boolean;
  show_bio: boolean;
  show_university: boolean;
  show_department: boolean;
  show_interests: boolean;
}
export interface PublicProfile {
  user_id: UUID;
  display_name: string;
  joined_at: ISODateTime;
  avatar_url: string | null;
  bio: string | null;
  university: AcademicRef | null;
  department: AcademicRef | null;
  interests: string[];
}
export interface OwnProfile extends Omit<PublicProfile, 'display_name'> {
  display_name: string | null;
  email: string;
  privacy: ProfilePrivacy;
  moderation_hidden: boolean;
  updated_at: ISODateTime;
}
export interface ProfileUpdate {
  display_name?: string | null;
  bio?: string | null;
  university_id?: UUID | null;
  department_id?: UUID | null;
  interests?: string[];
  show_avatar?: boolean;
  show_bio?: boolean;
  show_university?: boolean;
  show_department?: boolean;
  show_interests?: boolean;
}

export type NoteKind = 'lecture_notes' | 'exam_prep' | 'problem_set' | 'study_guide' | 'other';
export type NoteStatus = 'draft' | 'pending_review' | 'published' | 'archived';
export interface PublisherRef { id: UUID; display_name: string }
export interface NoteCard {
  id: UUID;
  title: string;
  short_description: string;
  kind: NoteKind | null;
  published_at: ISODateTime | null;
  subject: Pick<Subject, 'id' | 'name' | 'slug'>;
  department: AcademicRef;
  university: AcademicRef;
  publisher: PublisherRef;
  like_count: number;
  liked: boolean;
  saved: boolean;
}
export interface OwnNoteCard extends NoteCard { status: NoteStatus }
export interface NoteResource { id: UUID; position: number; label: string; url: string }
export interface NotePdf { url: string; filename: string; page_count: number | null }
export interface NoteDetail extends NoteCard {
  detail_description: string | null;
  course: Pick<Course, 'id' | 'code' | 'name'> | null;
  resources: NoteResource[];
  pdf: NotePdf | null;
  created_at: ISODateTime;
  updated_at: ISODateTime;
  owner?: { status: NoteStatus; moderation_hidden: boolean };
}
export interface NoteMetadataInput {
  department_id: UUID;
  subject_id: UUID;
  title: string;
  short_description: string;
  course_id?: UUID | null;
  kind?: NoteKind | null;
  detail_description?: string | null;
}
export type NoteMetadataPatch = Partial<NoteMetadataInput>;
export interface NoteResourceInput { label: string; url: string }
export interface AvailableSavedNote {
  note_id: UUID;
  saved_at: ISODateTime;
  available: true;
  note: NoteCard;
}
export interface UnavailableSavedNote {
  note_id: UUID;
  saved_at: ISODateTime;
  available: false;
  note: null;
}
export type SavedNoteEntry = AvailableSavedNote | UnavailableSavedNote;
export interface NoteComment {
  id: UUID;
  parent_comment_id: UUID | null;
  body: string | null;
  author: PublisherRef | null;
  state: 'visible' | 'deleted' | 'moderated';
  created_at: ISODateTime;
  updated_at: ISODateTime;
}
export interface LikeResult { liked: boolean; like_count: number }
export interface SaveResult { saved: boolean }
export interface CommentInput { body: string; parent_comment_id?: UUID | null }

export type DiscussionStatus = 'open' | 'closed';
export interface DiscussionTopic {
  id: UUID; title: string; description: string | null; status: DiscussionStatus;
  author: PublisherRef; reply_count: number; created_at: ISODateTime;
  updated_at: ISODateTime; closed_at: ISODateTime | null;
}
export interface DiscussionReply {
  id: UUID; parent_reply_id: UUID | null; body: string | null;
  author: PublisherRef | null; state: 'visible' | 'deleted' | 'moderated';
  created_at: ISODateTime; updated_at: ISODateTime;
}
export interface DiscussionTopicInput { title: string; description?: string | null }
export interface DiscussionReplyInput { body: string; parent_reply_id?: UUID | null }

export type ReportReason = 'inaccurate' | 'copyright' | 'spam' | 'off_topic' | 'harassment' | 'privacy' | 'other';
export type ModerationTargetType = 'note' | 'note_comment' | 'discussion_topic' | 'discussion_reply' | 'profile_user';
export type ModerationCaseStatus = 'open' | 'reviewing' | 'resolved';
export type ModerationActionKind = 'begin_review' | 'dismiss' | 'hide_content' | 'restore_content' | 'suspend_account' | 'reopen';
export interface ReportInput { target_type: ModerationTargetType; target_id: UUID; reason: ReportReason; details?: string | null }
export interface ReportReceipt { id: UUID; case_id: UUID; reason: ReportReason; created_at: ISODateTime }
export interface ModerationActionInput { kind: ModerationActionKind; explanation: string }
export interface ModerationCase {
  id: UUID; target_type: ModerationTargetType; target_id: UUID;
  target_label: string;
  status: ModerationCaseStatus; report_count: number; opened_at: ISODateTime;
  updated_at: ISODateTime; resolved_at: ISODateTime | null;
}
export interface ModerationCaseDetail extends ModerationCase {
  reports: { id: UUID; reporter_id: UUID; reason: ReportReason; details: string | null; created_at: ISODateTime }[];
  actions: { id: UUID; kind: ModerationActionKind; moderator_id: UUID; affected_user_id: UUID | null; explanation: string; created_at: ISODateTime }[];
}

export type NotificationKind = 'discussion_reply' | 'note_comment' | 'note_like' | 'new_note' | 'moderation_update';
export interface Notification {
  id: UUID; kind: NotificationKind; actor_id: UUID | null;
  target: { type: string; id: UUID };
  message: string; created_at: ISODateTime; read_at: ISODateTime | null;
  destination: string | null;
}
export interface NotificationPage extends Page<Notification> { unread_count: number }
