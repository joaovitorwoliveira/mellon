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
  TextContent,
  MarkdownContent,
  CanvasFileRef,
  CanvasFileRefWithUrl,
  CanvasContent,
  HydratedCanvasContent,
  NoteAssetRef,
  NoteAssetRefWithUrl,
  NoteContent,
  HydratedNoteContent,
  FileContent,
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

export type { FeedbackType, SubmitFeedbackRequest } from './feedback/types.js';
