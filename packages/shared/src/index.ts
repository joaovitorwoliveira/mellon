export type {
  Id,
  JsonValue,
  UserRole,
  UserPlan,
  InvitationStatus,
  OAuthProvider,
  VerificationTokenPurpose,
  WorkspaceRole,
} from './common/types.js';

export type { Locale } from './common/locale.js';
export { SUPPORTED_LOCALES, DEFAULT_LOCALE } from './common/locale.js';

export type {
  AuthUser,
  RegisterRequest,
  LoginRequest,
  AuthResponse,
  UpdateProfileRequest,
  RequestEmailChangeRequest,
  ConfirmEmailChangeRequest,
  VerifyEmailRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  SetPasswordRequest,
  PresignAvatarUploadRequest,
  PresignAvatarUploadResponse,
  ConfirmAvatarUploadRequest,
} from './auth/types.js';

export { FILE_TYPES, ALLOWED_FILE_EXTENSIONS, FILE_NAME_HINT } from './files/constants.js';

export type {
  FileType,
  CanvasFileRef,
  CanvasFileRefWithUrl,
  CanvasContent,
  NoteAssetRef,
  NoteAssetRefWithUrl,
  NoteContent,
  FileDto,
  FileWithContentDto,
  FileBacklinkDto,
  CreateFileRequest,
  UpdateFileRequest,
  MoveFileRequest,
  UpdateFileContentRequest,
  FileContentConflict,
  PresignAssetUploadRequest,
  PresignAssetUploadResponse,
  ConfirmAssetUploadRequest,
  ConfirmAssetUploadResponse,
} from './files/types.js';

export {
  fileTypeFromName,
  isAllowedFileName,
  splitFileName,
  fileNameStemEnd,
  defaultFileNameForType,
  defaultFileNameForKind,
} from './files/file-name.js';

export {
  SEARCH_HIGHLIGHT_START,
  SEARCH_HIGHLIGHT_STOP,
  computeSearchText,
} from './files/search.js';
export type { FileSearchResult } from './files/search.js';

export {
  MELLON_FILE_LINK_PATTERN,
  MELLON_FILE_LINK_SCHEME,
  NOTE_FILE_LINK_TYPE,
  UUID_REGEX,
  extractFileLinks,
  rewriteFileLinks,
} from './files/file-links.js';
export type { FileLinkRewriteMap, FileLinkRewriteOptions } from './files/file-links.js';

export type {
  FolderDto,
  FolderTreeNode,
  CreateFolderRequest,
  UpdateFolderRequest,
  MoveFolderRequest,
} from './folders/types.js';

export type {
  WorkspaceEvent,
  UserEvent,
  FilePresenceEntry,
  FilePresenceUpdate,
  FilePresenceMode,
  FilePresencePayload,
  CanvasElementLike,
  CanvasJoinRequest,
  CanvasLeaveRequest,
  CanvasCommitRequest,
  CanvasStatePayload,
  CanvasUpdatePayload,
  CanvasAwarenessRequest,
  CanvasAwarenessPayload,
  CanvasSessionErrorCode,
  CanvasSessionError,
} from './realtime/types.js';

export {
  isCanvasElementLike,
  shouldPreferLocalElement,
  orderCanvasElementsByIndex,
  mergeCanvasElements,
  pruneDeletedCanvasElements,
} from './realtime/types.js';

export type {
  WorkspaceDto,
  WorkspaceMemberDto,
  InvitationDto,
  CreateWorkspaceRequest,
  UpdateWorkspaceRequest,
  InviteMemberRequest,
  UpdateMemberRoleRequest,
} from './workspaces/types.js';

export type { PlanEntitlements } from './plans/entitlements.js';
export {
  PLAN_ENTITLEMENTS,
  PLAN_LIMIT_ERROR_CODE,
  entitlementsForPlan,
  maxOwnedWorkspacesMessage,
  maxMembersPerWorkspaceMessage,
  maxFilesPerWorkspaceMessage,
  maxLlmTokensPerMonthMessage,
} from './plans/entitlements.js';

export type { FeedbackType, SubmitFeedbackRequest } from './feedback/types.js';

export type { DevDocTemplate, DevDocTemplateId } from './templates/dev-doc-templates.js';
export {
  DEV_DOC_TEMPLATES,
  getDevDocTemplate,
  contentForDevDocTemplate,
} from './templates/dev-doc-templates.js';

export { DUPLICATE_NAME_HINT } from './files/constants.js';
export { buildCopyName, nameCollides } from './files/duplicate-name.js';

export type {
  AssistantMessageRole,
  AssistantMessageStatus,
  AssistantMessageDto,
  AssistantSessionDto,
  SendAssistantMessageRequest,
  MaterializeStageDocumentRequest,
  GenerateDiagramCanvasRequest,
  AssistantUsageDto,
  AssistantTextDeltaEvent,
  AssistantCompletionEvent,
  AssistantErrorEvent,
  AssistantTruncationNoticeEvent,
  AssistantStreamEvent,
} from './assistant/types.js';
export {
  MAX_ASSISTANT_MESSAGE_LENGTH,
  MAX_ASSISTANT_MENTIONED_FILES,
  ASSISTANT_USAGE_UNLIMITED_SENTINEL,
  DIAGRAM_GENERATION_INVALID_ERROR_CODE,
  ASSISTANT_STREAM_EVENT_TEXT_DELTA,
  ASSISTANT_STREAM_EVENT_COMPLETION,
  ASSISTANT_STREAM_EVENT_ERROR,
  ASSISTANT_STREAM_EVENT_TRUNCATION_NOTICE,
} from './assistant/types.js';

export type {
  SkillId,
  SkillStage,
  Skill,
  DocumentStageSkillId,
  KickoffStageSkillId,
} from './skills/index.js';
export {
  SKILLS,
  SKILL_IDS,
  DEFAULT_SKILL_ID,
  DOCUMENT_STAGE_SKILL_IDS,
  KICKOFF_STAGE_SKILL_IDS,
  getSkill,
  isDocumentStageSkillId,
  getNextKickoffSkillId,
} from './skills/index.js';

export type {
  LibraryComponentFamily,
  LibraryElement,
  LibraryManifestItem,
  CloneLibraryElementsOptions,
} from './canvas-library/index.js';
export {
  LIBRARY_PALETTE,
  LIBRARY_ITEM_ELEMENTS,
  LIBRARY_MANIFEST,
  cloneLibraryElements,
} from './canvas-library/index.js';

export type {
  SystemDesignComponentId,
  UserFlowComponentId,
  DiagramType,
  DiagramComponent,
  DiagramConnection,
  DiagramLayoutHint,
  SystemDesignDiagramIr,
  UserFlowDiagramIr,
  DiagramIr,
  DiagramValidationError,
  DiagramValidationResult,
  ConvertDiagramIrOptions,
} from './diagram/index.js';
export {
  SYSTEM_DESIGN_COMPONENT_IDS,
  USER_FLOW_COMPONENT_IDS,
  validateDiagramIr,
  convertDiagramIrToElements,
  DIAGRAM_COLUMN_WIDTH,
  DIAGRAM_ROW_HEIGHT,
  LIBRARY_DEFAULT_LABELS,
  parseDiagramIrJson,
  centerElementsInScene,
  canvasContentFromDiagramElements,
  DIAGRAM_IR_GENERATION_SYSTEM_PROMPT,
} from './diagram/index.js';
export { EMAIL_PREVIEWS } from './mail/preview.js';
export { welcomeWithVerification, welcome } from './mail/templates/welcome.js';
export { passwordReset } from './mail/templates/password-reset.js';
export { oauthOnlyPasswordReset } from './mail/templates/oauth-only-password-reset.js';
export { emailChangeVerification } from './mail/templates/email-change-verification.js';
export { workspaceInvitation } from './mail/templates/workspace-invitation.js';
export { productFeedback } from './mail/templates/product-feedback.js';
