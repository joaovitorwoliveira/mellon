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
} from './plans/entitlements.js';

export type { FeedbackType, SubmitFeedbackRequest } from './feedback/types.js';

export type {
  RepoConnectionStatus,
  RepoConnectionDto,
  CreateRepoConnectionRequest,
  GithubAppInfoDto,
  GithubRepositoryOption,
  GithubBranchOption,
  DivergenceKind,
  SyncedFolderBindingDto,
  CreateSyncedFolderBindingRequest,
  SyncImportSummary,
  CreateSyncedFolderBindingResponse,
  SyncedFileStateDto,
  SyncRefreshSummary,
  PullSyncedFileResponse,
  WritebackPrRef,
  WritebackPrStatus,
  WritebackPrDto,
  WritebackBindingRequest,
} from './sync/types.js';

export type { DevDocTemplate, DevDocTemplateId } from './templates/dev-doc-templates.js';
export {
  DEV_DOC_TEMPLATES,
  getDevDocTemplate,
  contentForDevDocTemplate,
} from './templates/dev-doc-templates.js';

export { DUPLICATE_NAME_HINT } from './files/constants.js';
export { buildCopyName, nameCollides } from './files/duplicate-name.js';

export { EMAIL_PREVIEWS } from './mail/preview.js';
export { welcomeWithVerification, welcome } from './mail/templates/welcome.js';
export { passwordReset } from './mail/templates/password-reset.js';
export { oauthOnlyPasswordReset } from './mail/templates/oauth-only-password-reset.js';
export { emailChangeVerification } from './mail/templates/email-change-verification.js';
export { workspaceInvitation } from './mail/templates/workspace-invitation.js';
export { productFeedback } from './mail/templates/product-feedback.js';
